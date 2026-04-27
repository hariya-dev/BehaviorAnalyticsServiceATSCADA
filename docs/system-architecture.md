# System Architecture

## High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        SCADA Website                            │
│                    (Marketing Pages)                            │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                    tracker.js (injected)
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
   Page Load              Click Button         Form Submission
     Event               Detection              (Email Capture)
        │                      │                      │
        └──────────────────────┼──────────────────────┘
                               │
                    POST /api/events
                    (via sendBeacon/XHR)
                               │
        ┌──────────────────────▼──────────────────────┐
        │      Backend Express Server (Node.js)       │
        │  Port 3001, TypeScript + Prisma             │
        ├────────────────────────────────────────────┤
        │  Middleware:                                │
        │  - CORS Config (origin whitelist)          │
        │  - Request Validation (express-validator)   │
        │  - Error Handler (global exception catch)  │
        ├────────────────────────────────────────────┤
        │  Routes:                                    │
        │  POST   /api/events      (create event)     │
        │  GET    /api/events      (list events)      │
        │  GET    /api/reports/summary                │
        │  GET    /api/reports/customers              │
        │  GET    /tracker.js      (script delivery)  │
        ├────────────────────────────────────────────┤
        │  Services:                                  │
        │  - EventService (CRUD)                      │
        │  - SessionService (create/link)             │
        │  - ReportService (aggregation)              │
        └──────────────────────┬──────────────────────┘
                               │
                    Prisma ORM (Connection Pool)
                               │
        ┌──────────────────────▼──────────────────────┐
        │          MySQL Database (8.0+)              │
        │                                              │
        │  customers                                  │
        │  ├─ id (PK)                                │
        │  ├─ email (UNIQUE)                          │
        │  ├─ name, phone                             │
        │  └─ timestamps                              │
        │                                              │
        │  sessions                                   │
        │  ├─ id (PK)                                │
        │  ├─ session_id (UNIQUE, UUID v4)           │
        │  ├─ customer_id (FK)                        │
        │  ├─ ip_address, user_agent                  │
        │  └─ created_at                              │
        │                                              │
        │  events                                     │
        │  ├─ id (PK)                                │
        │  ├─ session_id (indexed, UUID)             │
        │  ├─ customer_id (FK, nullable)              │
        │  ├─ event_type (enum)                       │
        │  ├─ page, metadata (JSON)                   │
        │  ├─ ip_address, user_agent                  │
        │  ├─ created_at (indexed)                    │
        │  └─ indexes: session_id, event_type, created_at
        └──────────────────────┬──────────────────────┘
                               │
                    Database reads (analytics)
                               │
        ┌──────────────────────▼──────────────────────┐
        │    React Dashboard (Vite Dev + Build)       │
        │    Port 5173 (dev), static build (prod)     │
        ├────────────────────────────────────────────┤
        │  Pages:                                     │
        │  - DashboardPage (summary + top events)     │
        │  - EventsPage (full event log + filter)     │
        ├────────────────────────────────────────────┤
        │  Components:                                │
        │  - SummaryCards (total, unique, types)     │
        │  - EventTable (paginated event list)        │
        │  - Pagination (page navigation)             │
        │  - Layout (header, nav)                     │
        ├────────────────────────────────────────────┤
        │  Services:                                  │
        │  - api-client.ts (fetch wrapper)            │
        └──────────────────────────────────────────────┘
                               ▲
                               │
                        GET /api/events
                        GET /api/reports/*
```

## Data Flow: Event Ingestion

```
1. Website Visitor
   ↓
2. tracker.js injected via <script> tag
   - Check localStorage for existing sessionId
   - If not found: generate UUID v4
   - Save sessionId to localStorage (fallback: memory if private mode)
   ↓
3. Event trigger (page load, click, form submit)
   - Capture: eventType, page URL, optional metadata
   ↓
4. POST /api/events
   Payload:
   {
     "sessionId": "550e8400-e29b-41d4-a716-446655440000",
     "eventType": "view_page",
     "page": "/pricing",
     "metadata": null,
     "customer": { "email": "user@example.com" }  // Optional
   }
   ↓
5. Backend receives request
   - Validate sessionId, eventType
   - Capture IP + User-Agent from HTTP headers
   - Validate customer.email if provided
   ↓
6. Business logic (event-service.ts)
   - Create or link Session (if first event)
   - If customer.email provided:
     * Upsert Customer (create if not exists)
     * Backfill ALL past events in session with customer_id
   - Create Event record
   ↓
7. Database write
   INSERT INTO events (session_id, event_type, page, customer_id, ...)
   INSERT INTO customers (email, name, phone) [if new]
   UPDATE sessions SET customer_id = ? WHERE session_id = ?
   UPDATE events SET customer_id = ? WHERE session_id = ? [backfill]
   ↓
8. API Response 201 Created
   { "data": { "id": 42, "sessionId": "...", "eventType": "view_page", ... } }
```

## Data Flow: Analytics Query

```
1. User opens React Dashboard
   ↓
2. useEffect on mount calls api-client
   - GET /api/reports/summary
   - GET /api/reports/customers
   - GET /api/events?page=1&limit=20
   ↓
3. Backend aggregates
   report-service.ts:
   - getSummary(): COUNT(DISTINCT session_id), COUNT(*) events, event_type distribution
   - getCustomers(): SELECT * FROM customers ORDER BY created_at DESC
   
   event-service.ts:
   - listEvents(page=1, limit=20): Paginated with ORDER BY created_at DESC
   ↓
4. Database queries (optimized with indexes)
   SELECT COUNT(DISTINCT session_id) FROM events
   SELECT COUNT(*) FROM events
   SELECT event_type, COUNT(*) FROM events GROUP BY event_type
   SELECT * FROM customers ORDER BY created_at DESC LIMIT 20
   SELECT * FROM events ORDER BY created_at DESC LIMIT 20 OFFSET 0
   ↓
5. API Response (JSON)
   {
     "data": {
       "totalEvents": 15234,
       "uniqueSessions": 1200,
       "eventsByType": { "view_page": 10000, "click_button": 3000, ... },
       "customers": [{ "id": 1, "email": "...", "eventCount": 42 }, ...],
       "events": [{ "id": 1, "sessionId": "...", "eventType": "view_page", ... }, ...]
     },
     "meta": { "page": 1, "limit": 20, "total": 15234 }
   }
   ↓
6. React renders
   - SummaryCards display stats
   - EventTable renders paginated rows
   - User can filter by eventType, navigate pages
```

## Session-First Model

**Key principle:** Sessions are ephemeral until customer identified.

| State | Structure | Behavior |
|-------|-----------|----------|
| **New visitor** | Session created (UUID, no customer_id) | 1+ events recorded under session_id |
| **Email captured** | Customer created, session linked | Backfill: all session events now have customer_id |
| **Follow-up visit** | New session created (new UUID, new localStorage entry) | Later events in this session linked to same customer (if re-identified) |

**Rationale:**
- Visitors can browse anonymously (GDPR-friendly)
- Email optional at capture time
- Customer backfill allows tracking across sessions once identified
- No session expiry — all events queryable historically

## Database Indexing Strategy

| Table | Column | Type | Reason |
|-------|--------|------|--------|
| events | session_id | Index | GROUP BY, JOIN, fast session event lookup |
| events | event_type | Index | Filter dashboard, analytics by type |
| events | created_at | Index | ORDER BY, time-range queries |
| sessions | customer_id | FK + implicit index | Backfill query: find sessions by customer |
| customers | email | Unique | Fast lookup by email, prevent duplicates |

## Error Handling Flow

```
POST /api/events
     ↓
1. Validation middleware (express-validator)
   - sessionId missing? → 422 Unprocessable Entity
   - eventType invalid? → 422
   ↓
2. Route handler try/catch
   - Database error? → throw
   - Validation error? → throw
   ↓
3. Service function
   - Business logic error? → throw with descriptive message
   ↓
4. Global error middleware (error-handler.ts)
   - Log full error to console
   - Respond with { error: "User-friendly message", status: 500 }
   ↓
5. Client receives error
   - display toast/alert to user
   - logging service tracks error
```

## Scaling Considerations (Future)

- **Read replicas:** MySQL read pool for report queries
- **Caching:** Redis for summary stats (invalidate on new event)
- **Rate limiting:** Token bucket per IP or session_id
- **Async processing:** Message queue for backfill + heavy aggregations
- **Partitioning:** events table by date (monthly or quarterly) for retention
- **Archive:** Move old events to cold storage (S3)

---

## Email Campaign System Architecture (v0.2.0)

### Campaign Lifecycle Flow

```
Draft Campaign (UI)
     ↓
Select Recipients + Configure Send Time
     ↓
Schedule Campaign (stored in DB with status='scheduled')
     ↓
node-cron scheduler (runs every minute)
     ↓
Pick up scheduled campaigns ready to send
     ↓
EmailSenderService batch sends (Nodemailer + SMTP)
     ↓
Email with tracking pixel + click redirect links
     ↓
Recipient opens email
     ├─> GET /api/tracking/pixel/:recipientId (logs openedAt)
     │
Recipient clicks link
     └─> GET /api/tracking/click/:recipientId/:linkId?url=target
         ├─> Increment clickCount in DB
         └─> Redirect to target URL

Recipient unsubscribes
     └─> GET /api/unsubscribe/:token
         └─> Create Unsubscribe record, prevent future sends
```

### Analytics Query Flow

```
Campaign Detail Page (/campaigns/:id)
     ↓
GET /api/campaigns/:id
     ├─> Fetch campaign metadata (name, status, subject, etc.)
     │
GET /api/campaigns/:id/stats
     ├─> Prisma transaction: COUNT recipients by status
     ├─> Calculate: totalSent, totalOpened, totalClicked, totalFailed
     ├─> Calculate: openRate = (totalOpened / totalSent) * 100
     ├─> Calculate: clickRate = (totalClicked / totalSent) * 100
     ├─> Raw SQL: GROUP BY DATE(opened_at) → open timeline
     ↓
GET /api/campaigns/:id/recipients?page=1&limit=20&status=filter
     ├─> WHERE campaignId = X, apply status filter (if any)
     ├─> Paginated: LIMIT 20 OFFSET 0
     ├─> Include: customer.fullName for name display
     ↓
Frontend Renders
     ├─> CampaignStatsSummary (5 stat cards)
     ├─> CampaignFunnelChart (Recharts bar chart)
     ├─> CampaignOpenTimeline (Recharts line chart)
     └─> CampaignRecipientTable (paginated, filterable)
```

### Database Schema Extension (v0.2.0)

```
New Tables:

1. EmailCampaign
   ├─ id (PK)
   ├─ name, subject
   ├─ htmlContent (email body)
   ├─ status (enum: draft, scheduled, sent, paused)
   ├─ sendAt (datetime, nullable)
   ├─ sentAt (datetime, nullable)
   ├─ createdAt, updatedAt
   └─ indexes: status, sendAt, sentAt

2. EmailRecipient
   ├─ id (PK)
   ├─ campaignId (FK → EmailCampaign)
   ├─ customerId (FK → Customer)
   ├─ email
   ├─ status (enum: draft, sent, bounced, failed)
   ├─ sentAt (datetime, nullable)
   ├─ openedAt (datetime, nullable)
   ├─ clickCount (int, default 0)
   ├─ createdAt, updatedAt
   └─ indexes: campaignId, email, status, openedAt

3. EmailTemplate
   ├─ id (PK)
   ├─ name (reusable template name)
   ├─ htmlContent
   ├─ variables (JSON, list of placeholders)
   ├─ createdAt, updatedAt
   └─ indexes: name

4. Unsubscribe
   ├─ id (PK)
   ├─ email
   ├─ token (unique, for unsubscribe link)
   ├─ createdAt
   └─ indexes: email, token
```

### Service Architecture

```
Backend Services:

┌─ CampaignService (CRUD)
│  ├─ createCampaign(data) → Campaign
│  ├─ getCampaign(id) → Campaign
│  ├─ updateCampaign(id, data) → Campaign
│  └─ deleteCampaign(id) → void

├─ EmailSenderService (SMTP)
│  ├─ sendEmail(recipient, htmlContent, subject) → { sent: bool, error?: string }
│  ├─ sendBatch(recipients[], campaign) → { sent: int, failed: int }
│  └─ retryFailedSends(campaignId) → { retried: int }

├─ CampaignScheduler (Cron)
│  ├─ scheduleCheck() [runs every 1 min]
│  ├─ pickUpScheduledCampaigns() → Campaign[]
│  └─ sendCampaign(campaign) → void

├─ CampaignAnalyticsService (Stats)
│  ├─ getCampaignStats(campaignId) → { summary, openTimeline }
│  ├─ getCampaignRecipients(campaignId, page, limit, status?) → paginated[]
│  └─ getCustomerCampaignHistory(customerId) → Campaign[]

└─ TrackingService (Pixel + Click)
   ├─ recordOpen(recipientId) → void
   ├─ recordClick(recipientId, linkId) → { url, redirect }
   └─ processUnsubscribe(token) → void
```

### Component Architecture (Frontend)

```
CampaignDetailPage
├─ useEffect: fetch campaign + stats
├─ CampaignHeader (name, status, send button)
├─ CampaignStatsSummary
│  ├─ StatCard (Sent)
│  ├─ StatCard (Opened)
│  ├─ StatCard (Clicked)
│  ├─ StatCard (Failed)
│  └─ StatCard (Open Rate %)
├─ Layout: 2-col grid
│  ├─ Left: CampaignFunnelChart (Recharts BarChart)
│  └─ Right: CampaignOpenTimeline (Recharts LineChart)
└─ CampaignRecipientTable
   ├─ Columns: email, name, status, sentAt, openedAt, clickCount
   ├─ StatusFilter dropdown (all, sent, opened, clicked, failed)
   ├─ Pagination (page, limit)
   └─ onStatusChange: refetch with filter
```

### Email Content Structure

**Tracked Email HTML:**
```html
<html>
<body>
  <!-- Campaign content (user-edited) -->
  <h1>Welcome!</h1>
  <p>Here's what's new...</p>
  
  <!-- Auto-injected tracking -->
  <img src="/api/tracking/pixel/{{recipientId}}" 
       width="1" height="1" style="display:none;" alt="" />
  
  <!-- Auto-rewritten click links -->
  <a href="/api/tracking/click/{{recipientId}}/link1?url=https://example.com">
    Learn More
  </a>
  
  <!-- Unsubscribe link -->
  <a href="/api/unsubscribe/{{unsubscribeToken}}">
    Unsubscribe
  </a>
</body>
</html>
```

---
