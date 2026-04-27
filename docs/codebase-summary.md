# Codebase Summary

## Project Structure

```
behavior-analytics-service/
├── backend/                           # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts            # Prisma client singleton
│   │   ├── middleware/
│   │   │   ├── cors-config.ts         # CORS setup (origin whitelist)
│   │   │   ├── error-handler.ts       # Global error middleware
│   │   │   ├── auth-middleware.ts     # JWT auth (v0.2.0+)
│   │   │   └── validate-request.ts    # express-validator hook
│   │   ├── routes/
│   │   │   ├── event-routes.ts        # POST/GET /api/events
│   │   │   ├── report-routes.ts       # GET /api/reports/*
│   │   │   ├── campaign-routes.ts     # Campaign CRUD + tracking (v0.2.0+)
│   │   │   └── tracking-routes.ts     # Pixel + click tracking (v0.2.0+)
│   │   ├── services/
│   │   │   ├── event-service.ts       # createEvent, listEvents logic
│   │   │   ├── session-service.ts     # Session creation + lookup
│   │   │   ├── report-service.ts      # Aggregate queries (summary, customers)
│   │   │   ├── campaign-service.ts    # Campaign CRUD (v0.2.0+)
│   │   │   ├── campaign-analytics-service.ts # Stats aggregation (v0.2.0 Phase 7)
│   │   │   ├── email-sender-service.ts # Nodemailer + SMTP (v0.2.0+)
│   │   │   └── campaign-scheduler.ts  # node-cron scheduler (v0.2.0+)
│   │   ├── types/
│   │   │   ├── api-types.ts           # TypeScript request/response types
│   │   │   └── campaign-types.ts      # Campaign, EmailRecipient types (v0.2.0+)
│   │   └── index.ts                   # Express app setup, route registration
│   ├── prisma/
│   │   └── schema.prisma              # Data models (all tables + enums)
│   ├── package.json                   # Dependencies, scripts
│   └── tsconfig.json                  # TypeScript strict mode config
│
├── frontend/                          # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── event-table.tsx
│   │   │   ├── layout.tsx
│   │   │   ├── pagination.tsx
│   │   │   ├── summary-cards.tsx
│   │   │   ├── theme-context.tsx      # Dark mode provider (v0.2.0+)
│   │   │   ├── charts/
│   │   │   │   ├── event-trend-chart.tsx # Line chart (v0.2.0+)
│   │   │   │   ├── action-comparison-chart.tsx # Bar chart (v0.2.0+)
│   │   │   │   ├── traffic-pattern-chart.tsx # Area chart (v0.2.0+)
│   │   │   │   └── realtime-event-feed.tsx # Scrolling feed (v0.2.0+)
│   │   │   ├── campaigns/
│   │   │   │   ├── campaign-form.tsx
│   │   │   │   ├── campaign-stats-summary.tsx # Phase 7
│   │   │   │   ├── campaign-funnel-chart.tsx # Phase 7
│   │   │   │   ├── campaign-open-timeline.tsx # Phase 7
│   │   │   │   ├── campaign-recipient-table.tsx # Phase 7
│   │   │   │   ├── email-html-editor.tsx
│   │   │   │   ├── recipient-selection-modal.tsx
│   │   │   │   └── schedule-campaign-modal.tsx
│   │   │   ├── customer-detail.tsx    (refactored from v0.1.0)
│   │   │   ├── customer-campaign-history.tsx # Phase 7
│   │   │   ├── customer-event-timeline.tsx # Phase 5
│   │   │   ├── customer-profile-card.tsx # Phase 5
│   │   │   └── [other shared components]
│   │   ├── pages/
│   │   │   ├── dashboard-page.tsx     (redesigned v0.2.0 Phase 4)
│   │   │   ├── events-page.tsx
│   │   │   ├── customers-page.tsx     # Phase 5
│   │   │   ├── customer-detail-page.tsx # Phase 5 + campaign history Phase 7
│   │   │   ├── campaign-list-page.tsx # Phase 6 + links to detail Phase 7
│   │   │   ├── campaign-editor-page.tsx # Phase 6
│   │   │   └── campaign-detail-page.tsx # Phase 7
│   │   ├── services/
│   │   │   ├── api-client.ts          # Fetch wrapper + new campaign methods Phase 7
│   │   │   ├── auth-context.tsx       # Auth state (v0.2.0+)
│   │   │   └── theme-context.tsx      # Dark mode state (v0.2.0 Phase 3)
│   │   ├── types/
│   │   │   ├── api-types.ts           # Shared types (Event, Customer, etc)
│   │   │   └── campaign-types.ts      # Campaign, CampaignStats, RecipientWithStats (Phase 7)
│   │   ├── App.tsx                    # Route definitions + new campaign routes Phase 7
│   │   └── main.tsx                   # Vite entry point
│   ├── vite.config.ts
│   └── package.json
│
├── tracking/
│   └── tracker.js                     # Vanilla JS event capture + beacon send
│
├── .env.example
└── README.md
```

## API Endpoints Overview

### v0.1.0: Core Analytics MVP
- POST /api/events — Create event
- GET /api/events — List events (paginated)
- GET /api/reports/summary — Aggregated stats
- GET /api/reports/customers — Customer list
- GET /api/health — Health check

### v0.2.0 Phase 2: Email Service
- POST /api/campaigns — Create campaign
- GET /api/campaigns/:id — Get campaign
- PATCH /api/campaigns/:id — Update campaign
- DELETE /api/campaigns/:id — Delete campaign
- GET /api/tracking/pixel/:recipientId — Record open
- GET /api/tracking/click/:recipientId/:linkId — Record click
- GET /api/unsubscribe/:token — Unsubscribe

### v0.2.0 Phase 7: Campaign Analytics
- GET /api/campaigns/:id/stats — Campaign aggregated stats (summary + openTimeline)
- GET /api/campaigns/:id/recipients — Paginated recipient list with filter

## Core Data Flows

### Event Ingestion (v0.1.0)
```
Tracked website → tracker.js → POST /api/events → 
Backend validates → Database insert → Response 201
```

### Analytics Query (v0.1.0)
```
React Dashboard → GET /api/reports/* → 
Backend aggregation → Response with summary + charts
```

### Campaign Lifecycle (v0.2.0)
```
Draft Campaign → Select Recipients → Schedule → 
node-cron scheduler → Nodemailer send → Email with tracking → 
Recipient opens/clicks → GET /api/tracking/* → DB update
```

### Campaign Analytics (v0.2.0 Phase 7)
```
Campaign Detail Page → GET /api/campaigns/:id/stats → 
Backend aggregation (Prisma transaction + raw SQL) → 
Render stats summary, funnel chart, open timeline, recipient table
```

## Key Files & Responsibilities

| File | Purpose | Key Functions/Exports |
|------|---------|----------------------|
| **backend/src/index.ts** | Express app setup | Mounts routes, serves tracker.js |
| **backend/src/routes/campaign-routes.ts** | Campaign API | POST/PATCH/DELETE /api/campaigns/* |
| **backend/src/routes/tracking-routes.ts** | Pixel/click tracking | GET /api/tracking/pixel, /click (v0.2.0+) |
| **backend/src/services/campaign-analytics-service.ts** | Campaign stats | getCampaignStats(), getCampaignRecipients() (Phase 7) |
| **backend/src/services/email-sender-service.ts** | SMTP sender | sendEmail(), sendBatch() (v0.2.0+) |
| **backend/src/services/campaign-scheduler.ts** | Cron scheduler | scheduleCheck(), sendCampaign() (v0.2.0+) |
| **frontend/src/pages/campaign-detail-page.tsx** | Campaign analytics | Orchestrates all Phase 7 components |
| **frontend/src/components/campaigns/campaign-stats-summary.tsx** | Stats cards | Displays sent, opened, clicked, failed, rates (Phase 7) |
| **frontend/src/components/campaigns/campaign-funnel-chart.tsx** | Funnel viz | Recharts bar chart: sent → opened → clicked (Phase 7) |
| **frontend/src/components/campaigns/campaign-open-timeline.tsx** | Timeline chart | Line chart of opens over time (Phase 7) |
| **frontend/src/components/campaigns/campaign-recipient-table.tsx** | Recipient list | Paginated, filterable by status (Phase 7) |
| **frontend/src/components/customer-campaign-history.tsx** | Customer campaigns | Shows campaigns received + stats (Phase 7) |
| **frontend/src/services/api-client.ts** | HTTP client | fetch wrapper + getCampaignStats(), getCampaignRecipients() (Phase 7) |


## Database Schema

### v0.1.0: Core Tables

**Customers**
```sql
id INT PRIMARY KEY AUTO_INCREMENT
email VARCHAR(255) UNIQUE NOT NULL
name VARCHAR(255)
phone VARCHAR(50)
created_at TIMESTAMP DEFAULT NOW()
updated_at TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
```

**Sessions**
```sql
id INT PRIMARY KEY AUTO_INCREMENT
session_id VARCHAR(255) UNIQUE NOT NULL
customer_id INT FK → customers(id)
ip_address VARCHAR(45)
user_agent TEXT
created_at TIMESTAMP DEFAULT NOW()
```

**Events**
```sql
id INT PRIMARY KEY AUTO_INCREMENT
session_id VARCHAR(255) NOT NULL (indexed)
customer_id INT FK → customers(id)
event_type ENUM('view_page','click_button','download_demo','view_demo','submit_contact')
page VARCHAR(500)
metadata JSON
ip_address VARCHAR(45)
user_agent TEXT
created_at TIMESTAMP DEFAULT NOW() (indexed)
INDEX idx_session_id, idx_event_type, idx_created_at
```

### v0.2.0: Email Campaign Tables (Phases 1-7)

**EmailCampaign**
```sql
id INT PRIMARY KEY AUTO_INCREMENT
name VARCHAR(255)
subject VARCHAR(255)
htmlContent LONGTEXT
status ENUM('draft','scheduled','sent','paused')
sendAt TIMESTAMP NULL (indexed)
sentAt TIMESTAMP NULL
createdAt TIMESTAMP DEFAULT NOW()
updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
INDEX idx_status, idx_sendAt
```

**EmailRecipient** (Phase 7 uses this for analytics)
```sql
id INT PRIMARY KEY AUTO_INCREMENT
campaignId INT FK → EmailCampaign(id)
customerId INT FK → customers(id)
email VARCHAR(255)
status ENUM('draft','sent','bounced','failed')
sentAt TIMESTAMP NULL
openedAt TIMESTAMP NULL (indexed for Phase 7)
clickCount INT DEFAULT 0
createdAt TIMESTAMP DEFAULT NOW()
updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
INDEX idx_campaignId, idx_email, idx_status, idx_openedAt
```

**EmailTemplate** (v0.2.0+)
```sql
id INT PRIMARY KEY AUTO_INCREMENT
name VARCHAR(255)
htmlContent LONGTEXT
variables JSON
createdAt TIMESTAMP DEFAULT NOW()
updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
```

**Unsubscribe** (v0.2.0+)
```sql
id INT PRIMARY KEY AUTO_INCREMENT
email VARCHAR(255)
token VARCHAR(255) UNIQUE
createdAt TIMESTAMP DEFAULT NOW()
INDEX idx_email, idx_token
```

## Environment Variables

See `.env.example`:
```
# Database
DATABASE_URL=mysql://root:password@localhost:3306/behavior_analytics

# Server
PORT=3001
NODE_ENV=development

# SMTP (v0.2.0+)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@example.com

# Frontend
VITE_API_BASE_URL=http://localhost:3001
```

## Tech Dependencies

### Backend (v0.2.0)
| Dependency | Version | Purpose |
|-----------|---------|---------|
| express | 4.x | HTTP server |
| prisma | 5.x | ORM + migrations |
| @prisma/client | 5.x | Database client |
| express-validator | 7.x | Request validation |
| dotenv | 16.x | Environment config |
| nodemailer | 6.x | SMTP email (v0.2.0+) |
| node-cron | 3.x | Scheduled jobs (v0.2.0+) |
| jsonwebtoken | 9.x | JWT auth (v0.2.0+) |
| uuid | 9.x | Token generation (v0.2.0+) |
| typescript | 5.x | Type safety |

### Frontend (v0.2.0)
| Dependency | Version | Purpose |
|-----------|---------|---------|
| react | 19.x | UI framework |
| react-router-dom | 6.x | Routing |
| vite | 5.x | Build tool |
| typescript | 5.x | Type safety |
| tailwindcss | 4.2 | CSS framework (v0.2.0+) |
| recharts | 2.x | Charts (v0.2.0+) |
| react-quill | 2.x | Rich text editor (v0.2.0+) |

## Conventions

- **API Responses:** `{ data: T, meta?: { page, limit, total } }` or `{ error: string, status: number }`
- **Event Types:** Snake case in DB (`view_page`, `click_button`); PascalCase enum in TypeScript
- **Timestamps:** ISO 8601 UTC in API responses; MySQL TIMESTAMP in database
- **Error Handling:** Global middleware catches all exceptions, returns 500 + message
- **Validation:** express-validator on all POST/GET query params
- **Campaign Analytics:** Stats calculated at request time via Prisma transaction (no pre-caching yet)
- **Email Tracking:** Pixel for opens (1x1 img), redirect for clicks (GET ?url=target)
- **Component Files:** All <200 lines, split large components into smaller focused pieces
- **Dark Mode:** CSS variables via :root[data-theme="dark"], Tailwind dark: variant
