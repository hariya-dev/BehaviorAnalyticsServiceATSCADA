# Development Roadmap

## Project Status Overview

**Current:** UI Overhaul + Email Marketing Campaign System (7 Phases) — COMPLETE
**Next:** Production Hardening + Advanced Analytics (Backlog)

---

## Completed Releases

### v0.1.0: Behavior Analytics MVP (Complete)
Core event tracking, session management, basic dashboard.

| Phase | Name | Status | Completion |
|-------|------|--------|------------|
| 1 | Environment & Database | ✓ Complete | 100% |
| 2 | Backend API | ✓ Complete | 100% |
| 3 | Frontend Dashboard | ✓ Complete | 100% |
| 4 | Tracking Script | ✓ Complete | 100% |

### v0.2.0: UI Overhaul + Email Marketing (Complete)
Dark mode, dashboard redesign, customer detail page, full email campaign system with analytics.

| Phase | Name | Status | Completion |
|-------|------|--------|------------|
| 1 | Database Schema Extension | ✓ Complete | 100% |
| 2 | Email Service Backend | ✓ Complete | 100% |
| 3 | UI Foundation Overhaul | ✓ Complete | 100% |
| 4 | Dashboard Redesign | ✓ Complete | 100% |
| 5 | Customer Detail Page | ✓ Complete | 100% |
| 6 | Email Campaign Frontend | ✓ Complete | 100% |
| 7 | Campaign Analytics | ✓ Complete | 100% |

---

## v0.1.0: Behavior Analytics MVP Features

### Phase 1: Environment & Database (Complete)

**Status:** ✓ Done  
**Deliverables:**
- Docker MySQL setup (or managed DB)
- Prisma schema (Customers, Sessions, Events)
- Database migrations
- Environment template (.env.example)
- Connection pooling configured

### Phase 2: Backend API (Complete)

**Status:** ✓ Done  
**Deliverables:**
- Express app with TypeScript
- Event ingestion endpoint (POST /api/events)
- Event listing with pagination (GET /api/events)
- Report endpoints (summary, customers)
- Session management (create/link)
- Customer backfill on email capture
- CORS config
- Request validation (express-validator)
- Global error handling
- Health check endpoint

**Key Metrics:**
- Event POST latency: <100ms p99
- List query: <500ms for 10K+ events
- Backfill on email: <200ms

### Phase 3: Frontend Dashboard (Complete)

**Status:** ✓ Done  
**Deliverables:**
- React + Vite + TypeScript project
- Dashboard page (summary stats + recent events)
- Events page (full log with filters)
- Components: SummaryCards, EventTable, Pagination
- API client wrapper (api-client.ts)
- Responsive UI (mobile-friendly)
- Error toast notifications
- Real-time event display

**Key Metrics:**
- Dashboard load: <500ms
- Event table interaction smooth on 100+ rows

### Phase 4: Tracking Script (Complete)

**Status:** ✓ Done  
**Deliverables:**
- Vanilla JS tracker.js (no dependencies)
- Session ID generation (UUID v4)
- localStorage persistence + private mode fallback
- Page load event capture
- Click button detection
- Form submission detection
- Beacon API (with XHR fallback)
- CORS-safe POST to backend

**Key Metrics:**
- Script load size: <10KB
- Execution time on page: <50ms
- No console errors on target site

---

## v0.2.0: UI Overhaul + Email Marketing Campaign System

### Phase 1: Database Schema Extension (Complete)

**Status:** ✓ Done

**Deliverables:**
- New tables: EmailCampaign, EmailRecipient, EmailTemplate, Unsubscribe
- Prisma schema updates with relationships
- Migrations for email system schema
- Fields: campaign status, recipient status, tracking data

### Phase 2: Email Service Backend (Complete)

**Status:** ✓ Done

**Deliverables:**
- Nodemailer SMTP integration (configurable via env vars)
- Campaign CRUD routes: POST, GET, PATCH, DELETE /api/campaigns/*
- Email scheduler (node-cron) for scheduled sends
- Tracking endpoints: pixel (open tracking), redirect (click tracking)
- Unsubscribe endpoint (public, token-based)
- EmailSenderService: batch send with rate limiting
- CampaignScheduler: cron-based send orchestration

### Phase 3: UI Foundation Overhaul (Complete)

**Status:** ✓ Done

**Deliverables:**
- Dark mode implementation (ThemeProvider, CSS variables)
- Tailwind CSS 4.2 upgrade
- Theme toggle component in header
- Responsive layout updates for dark mode
- Color palette: light/dark variants

### Phase 4: Dashboard Redesign (Complete)

**Status:** ✓ Done

**Deliverables:**
- Event trend chart (line chart: events over time)
- Action comparison chart (bar chart: page views, clicks, downloads, etc.)
- Traffic pattern chart (area chart: hourly/daily distribution)
- Real-time event feed (scrolling notification)
- Recharts integration for all visualizations
- Dark mode colors for charts

### Phase 5: Customer Detail Page (Complete)

**Status:** ✓ Done

**Deliverables:**
- Customer profile card (name, email, phone, registration date)
- Full event timeline (all events per customer)
- Event filtering by type and date range
- Campaign history section (campaigns received, open/click status)
- Navigation from customer list to detail page

### Phase 6: Email Campaign Frontend (Complete)

**Status:** ✓ Done

**Deliverables:**
- Campaign list page (/campaigns)
- Campaign editor page (/campaigns/new, /campaigns/:id/edit)
- Rich HTML editor (email body WYSIWYG)
- Recipient selection modal (filter by segment, tags)
- Schedule campaign modal (date/time picker, timezone)
- Campaign status badges (draft, scheduled, sent, paused)
- Preview email before send
- Integration with backend campaign API

### Phase 7: Campaign Analytics (Complete)

**Status:** ✓ Done  
**Effort:** 3h

**Deliverables:**
- **Backend:** campaign-analytics-service.ts with getCampaignStats() and getCampaignRecipients()
- **Backend:** Stats routes:
  - GET /api/campaigns/:id/stats (summary + open timeline)
  - GET /api/campaigns/:id/recipients (paginated recipient list)
- **Frontend:** Campaign detail page (/campaigns/:id) with:
  - Summary stats: total sent, opened, clicked, failed, open rate %, click rate %
  - Funnel chart: sent → opened → clicked (horizontal bar visualization)
  - Open timeline chart: opens over time (line chart)
  - Recipient table: email, status, sent time, opened time, click count (paginated, filterable)
- **Frontend Components:**
  - `campaign-stats-summary.tsx` — 5 stat cards
  - `campaign-funnel-chart.tsx` — funnel visualization
  - `campaign-open-timeline.tsx` — open rate over time
  - `campaign-recipient-table.tsx` — recipient status table
- **Integration:** Customer detail page shows campaign history with stats

**Key Features:**
- Campaign stats calculated via Prisma transactions (fast aggregation)
- Open timeline grouped by date (raw SQL query)
- Recipient table filterable by status (sent, opened, clicked, failed)
- Dark mode support for all analytics components
- Pagination for large recipient sets

---

## Backlog & Future Phases

### Phase 8: Production Hardening (Backlog)

**Priority:** High  
**Estimated Effort:** 2-3 weeks

**Planned Features:**
- [ ] Admin authentication (JWT + refresh tokens)
- [ ] Role-based access control (admin, viewer, analyst)
- [ ] Rate limiting (per IP, per session_id)
- [ ] DDoS protection (WAF rules)
- [ ] API key management (for 3rd-party integrations)
- [ ] HTTPS enforcement
- [ ] CORS origin whitelisting (per customer)
- [ ] Input sanitization (XSS prevention)
- [ ] GDPR compliance (data retention policy, export/delete)

**Success Criteria:**
- [ ] Authentication required for /api/reports/*
- [ ] Rate limit: 100 req/sec per IP for /api/events
- [ ] API key endpoint protected by admin auth
- [ ] All OWASP Top 10 vulnerabilities mitigated

### Phase 9: Advanced Analytics (Backlog)

**Priority:** High  
**Estimated Effort:** 3-4 weeks

**Planned Features:**
- [ ] Predictive lead scoring (ML models)
- [ ] Event trend forecasting
- [ ] Anomaly detection (unusual patterns)
- [ ] CSV export (events, summary, trends)
- [ ] Scheduled reports (email daily/weekly)
- [ ] Dashboard customization (drag-drop widgets)

**Success Criteria:**
- [ ] Trend chart renders <1s for 100K events
- [ ] Predictive accuracy >80% on validation set
- [ ] CSV export <10s for 50K rows

### Phase 10: CRM Integration (Backlog)

**Priority:** Medium  
**Estimated Effort:** 2-3 weeks

**Planned Features:**
- [ ] Salesforce/HubSpot API integration
- [ ] Lead sync webhook (trigger on qualification)
- [ ] Campaign performance reporting to CRM
- [ ] Automated follow-up workflows
- [ ] Bi-directional sync (CRM → analytics, analytics → CRM)

**Success Criteria:**
- [ ] CRM sync <5min after qualification
- [ ] 99.9% data consistency between systems
- [ ] Webhook retry logic proven reliable

---

## Post-Product Roadmap (Q3-Q4)

**Long-term enhancements:**
- Machine Learning: Predictive lead scoring (regression model)
- Real-time WebSocket: Dashboard live updates (no polling)
- Session Replay: Video-like playback of user interactions
- A/B Testing: Multivariate testing framework
- Mobile App: Native iOS/Android dashboard
- Multi-tenant: Support multiple customer accounts
- White-label: Rebranding for agency use

---

## Known Limitations & TODOs

| Item | Impact | Target Phase |
|------|--------|--------------|
| No role-based access control | Risk: dashboard exposed to unauthorized users | Phase 8 |
| No rate limiting | Risk: DDoS, API abuse | Phase 8 |
| No data retention policy | Risk: DB growth unbounded | Phase 8 + archival |
| No predictive analytics | Feature: insight from historical data | Phase 9 |
| Single DB node | Risk: single point of failure | Phase 8 (replicas) |

---

## Success Metrics (Overall)

**MVP (v0.1.0):**
- [x] Event ingestion: 1000 events/sec peak, <100ms p99 latency
- [x] Dashboard: <500ms page load, <1s for all data
- [x] Uptime: 99.5% (4.38 hours downtime/month)
- [x] Data accuracy: 100% event capture, zero loss on graceful shutdown
- [x] Tracking script: <50ms execution, <10KB size, zero console errors

**UI Overhaul + Email Marketing (v0.2.0):**
- [x] Dark mode toggle works across all pages without flash
- [x] Dashboard shows line/bar/area charts
- [x] Customer detail page shows full event timeline
- [x] Campaign CRUD: create, edit, schedule, send, view stats
- [x] Emails sent via SMTP with tracking pixel and click redirect
- [x] Unsubscribe flow works end-to-end
- [x] Campaign analytics dashboard displays stats, funnel, recipient table
- [x] All files under 200 lines (modularized)
- [x] No TypeScript compilation errors
