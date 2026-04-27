# Behavior Analytics Service MVP — Project Overview & PDR

## Project Name
**Behavior Analytics Service for SCADA**

## Description
Customer behavior tracking system for SCADA marketing website. Captures visitor interactions (page views, clicks, downloads, form submissions) and displays aggregate analytics + event logs in admin dashboard.

## Tech Stack
- **Backend:** Node.js 18+ | Express | TypeScript (strict mode)
- **Database:** MySQL 8.0+ | Prisma ORM
- **Frontend:** React 18+ | Vite | TypeScript
- **Tracking:** Vanilla JS embeddable snippet (no dependencies)
- **Environment:** Docker-ready (MySQL in container)

## Key Features

### 1. Event Tracking API
- RESTful `/api/events` POST endpoint records behavior events
- Supports 5 event types: `view_page`, `click_button`, `download_demo`, `view_demo`, `submit_contact`
- Auto-captures IP, user agent, timestamp
- Customer email optional (backfill from subsequent events)

### 2. Session Management
- Auto-generate UUID v4 session ID on first tracker.js load
- Persist in localStorage (fallback: ephemeral in memory)
- Maps session → events → optional customer
- Survives page refreshes within same browser

### 3. Customer Identification
- Capture email, name, phone on form submission
- Backfill past session events when customer email provided
- Unique email constraint

### 4. Analytics Dashboard
- Summary cards: total events, unique sessions, customer count, event type distribution
- Event log table with pagination (20 rows/page)
- Filter by event type
- Real-time read of latest events

## MVP Scope ✓ Complete

| Feature | Status | Notes |
|---------|--------|-------|
| Event tracking API | ✓ Done | 5 event types, request validation |
| Session management | ✓ Done | UUID + localStorage persistence |
| Customer backfill | ✓ Done | Email-based customer linkage |
| Dashboard UI | ✓ Done | Summary cards + event table |
| Tracking script | ✓ Done | Vanilla JS, no deps |
| Error handling | ✓ Done | Global error middleware + validation |
| CORS config | ✓ Done | Configurable origins |
| Database schema | ✓ Done | Customers, Sessions, Events tables |

## Deferred (Post-MVP)
- Authentication / user accounts
- Charts + visualizations (trends, funnels)
- Lead scoring engine
- Rate limiting / DDoS protection
- CSV export
- Real-time WebSocket updates
- Advanced filtering (date range, IP range)
- Session replay
- Heatmaps

## Success Metrics
- Event ingestion latency: <100ms p99
- Dashboard response time: <500ms
- Tracking script load: <50ms, <10KB
- Uptime: 99.5%
- Zero data loss on graceful shutdown

## Acceptance Criteria
- [ ] Tracking script posts events to API without errors
- [ ] Events appear in dashboard within 2 seconds
- [ ] Customer email backfill works (past events linkable)
- [ ] Pagination works (all 100+ events retrievable)
- [ ] Concurrent requests handled (10+ simultaneous POST /api/events)
- [ ] Browser private mode handled (fallback without localStorage)
