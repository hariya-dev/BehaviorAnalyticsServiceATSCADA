# Documentation Index

Welcome! This directory contains all project documentation for **Behavior Analytics Service**.

## Quick Navigation

### 📋 Start Here
- **[project-overview-pdr.md](./project-overview-pdr.md)** — Project vision, MVP scope, success metrics. Read this first.

### 🏗️ Architecture & Design
- **[system-architecture.md](./system-architecture.md)** — System diagrams, data flows, database design, scaling notes.
- **[codebase-summary.md](./codebase-summary.md)** — Directory structure, key files, data flow walkthrough.

### 📖 Development Guidelines
- **[code-standards.md](./code-standards.md)** — TypeScript, Express patterns, React conventions, Prisma usage, error handling.

### 🛣️ Project Status
- **[development-roadmap.md](./development-roadmap.md)** — Phase status (phases 1-4 complete, 5-7 backlog), priorities, effort estimates.
- **[project-changelog.md](./project-changelog.md)** — v0.1.0 release notes, features, known issues, version history.

---

## For Different Roles

### New Developer
1. Read: [project-overview-pdr.md](./project-overview-pdr.md) (5 min)
2. Skim: [codebase-summary.md](./codebase-summary.md) (10 min)
3. Reference: [code-standards.md](./code-standards.md) while coding

### Architect / Tech Lead
1. Review: [system-architecture.md](./system-architecture.md) (15 min)
2. Check: [code-standards.md](./code-standards.md) (10 min)
3. Plan: [development-roadmap.md](./development-roadmap.md) for next phase

### Product Manager
1. Read: [project-overview-pdr.md](./project-overview-pdr.md) (5 min)
2. Review: [development-roadmap.md](./development-roadmap.md) for roadmap (10 min)
3. Check: [project-changelog.md](./project-changelog.md) for version history (10 min)

### QA / Tester
1. Read: [project-overview-pdr.md](./project-overview-pdr.md) — acceptance criteria (5 min)
2. Reference: [codebase-summary.md](./codebase-summary.md) — API endpoints (5 min)
3. Review: [project-changelog.md](./project-changelog.md) — known issues (5 min)

---

## Key Facts at a Glance

| Aspect | Details |
|--------|---------|
| **Tech Stack** | Node.js + Express + TypeScript \| React + Vite \| MySQL + Prisma |
| **Status** | MVP v0.1.0 complete (4 phases done) |
| **Core Features** | Event tracking API, session management, customer identification, analytics dashboard |
| **Event Types** | view_page, click_button, download_demo, view_demo, submit_contact |
| **Database Tables** | customers, sessions, events |
| **API Endpoints** | POST /api/events, GET /api/events, GET /api/reports/summary, GET /api/reports/customers, GET /health |
| **Next Phase** | Phase 5: Authentication, rate limiting, GDPR compliance |

---

## API Quick Reference

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/health` | Health check |
| POST | `/api/events` | Record behavior event |
| GET | `/api/events` | List events (paginated, filterable) |
| GET | `/api/reports/summary` | Aggregate stats |
| GET | `/api/reports/customers` | Customer list + event counts |
| GET | `/tracker.js` | Tracking script delivery |

---

## Database Schema Quick Reference

```
customers (id, email UNIQUE, name, phone, created_at, updated_at)
sessions (id, session_id UNIQUE, customer_id FK, ip_address, user_agent, created_at)
events (id, session_id, customer_id FK, event_type enum, page, metadata JSON, created_at)
```

---

## Next Steps

- **Implementing a feature?** → Read [code-standards.md](./code-standards.md)
- **Onboarding?** → Start with [project-overview-pdr.md](./project-overview-pdr.md)
- **Planning Phase 5?** → Check [development-roadmap.md](./development-roadmap.md)
- **Debugging?** → Review [system-architecture.md](./system-architecture.md) data flows

---

**Last Updated:** 2026-04-03  
**Version:** v0.1.0 MVP
