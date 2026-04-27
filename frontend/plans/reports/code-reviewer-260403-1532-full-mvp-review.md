# Code Review: Behavior Analytics Service for SCADA (Full MVP)

## Scope
- **Files:** 23 (12 backend, 10 frontend, 1 tracking script)
- **LOC:** ~550 application code
- **Focus:** Full codebase review — security, error handling, type safety, business logic, code quality

## Overall Assessment

**Score: 5.5 / 10**

Clean, well-structured MVP code with good readability and sensible modularity. However, several security and operational gaps make it **not production-ready** without fixes. The critical issues center on missing authentication, CORS misconfiguration for the tracking use case, and no rate limiting on the public ingestion endpoint.

---

## Critical Issues (Must Fix)

### C1. CORS blocks the tracking script from third-party sites
**File:** `backend/src/middleware/cors-config.ts`

CORS allows only `FRONTEND_URL` (default `localhost:5173`). The tracking script is designed to be embedded on external sites, which will POST to `/api/events` from different origins. `sendBeacon` with `application/json` Blob is NOT a CORS-safelisted content type, so browsers will attempt a preflight that will be denied. The XHR fallback has the same problem. **The entire tracking use case is broken cross-origin.**

**Fix:** Split CORS policy. The `/api/events` POST endpoint (public ingestion) needs permissive origins (or `origin: '*'`). Dashboard/report endpoints should remain restricted.

### C2. No authentication on dashboard/report endpoints
**Files:** `backend/src/routes/report-routes.ts`, `backend/src/routes/event-routes.ts` (GET)

`/api/reports/summary`, `/api/reports/customers`, and `GET /api/events` expose customer PII (emails, names, phones, IP addresses, browsing behavior) with zero authentication. Anyone who discovers the URL has full read access to all analytics data.

**Fix:** Add authentication middleware (JWT, API key, or session-based) to all read endpoints. Ingestion endpoint can remain public.

### C3. No rate limiting on event ingestion
**File:** `backend/src/index.ts`

`POST /api/events` is a public endpoint (must accept tracking from any visitor). Without rate limiting, an attacker can flood the database with millions of events, causing storage exhaustion and degraded performance.

**Fix:** Add `express-rate-limit` (or similar) scoped to the ingestion endpoint. Suggested: 100 req/min per IP.

### C4. PII leakage in event creation response
**File:** `backend/src/services/event-service.ts:31-43`

`createEvent` returns the full Prisma event object, including `ipAddress` and `userAgent`. This response goes back to the tracking script caller (any website visitor), leaking the user's own IP and potentially other users' data in edge cases.

**Fix:** Return only `{ id, eventType, createdAt }` — the minimum the caller needs to confirm success.

---

## High Priority (Should Fix)

### H1. Unbounded `getCustomerList` query
**File:** `backend/src/services/report-service.ts:26-49`

Fetches ALL customers with no pagination. Each customer includes a sub-select for latest event. At 100K+ customers this will timeout or OOM the Node process.

**Fix:** Add pagination parameters matching the events endpoint pattern.

### H2. No `helmet` middleware for security headers
**File:** `backend/src/index.ts`

Missing standard HTTP security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `Content-Security-Policy`. These are low-effort, high-value mitigations.

**Fix:** `npm install helmet` and add `app.use(helmet())`.

### H3. No graceful Prisma shutdown
**File:** `backend/src/config/database.ts`

Prisma client is created but never disconnected on process exit. Under load this leaks database connections.

**Fix:**
```ts
process.on('SIGTERM', async () => { await prisma.$disconnect(); process.exit(0); });
process.on('SIGINT', async () => { await prisma.$disconnect(); process.exit(0); });
```

### H4. `sessionId` not length-validated
**File:** `backend/src/routes/event-routes.ts:14`

Validation is `isString().notEmpty()` with no max length. An attacker can send a 1MB session ID string. MySQL will truncate to `VarChar(255)`, but the full payload still transits the Express JSON parser and Prisma query builder.

**Fix:** Add `.isLength({ max: 255 })` to the `sessionId` validator. Also add `.trim()`.

### H5. Frontend fetch race condition on rapid pagination
**File:** `frontend/src/pages/events-page.tsx:16-24`

Rapid page changes fire overlapping fetches. An earlier slow response can overwrite a later fast response, displaying stale data. No `AbortController` cleanup in the `useEffect`.

**Fix:** Add `AbortController` and return its cleanup from useEffect:
```ts
useEffect(() => {
  const controller = new AbortController();
  setLoading(true);
  apiClient.getEvents(page, limit, { signal: controller.signal })
    .then(res => { setEvents(res.data); setTotal(res.meta.total); })
    .catch(err => { if (err.name !== 'AbortError') setError(err.message); })
    .finally(() => setLoading(false));
  return () => controller.abort();
}, [page]);
```

---

## Medium Priority (Suggestions)

### M1. No Event-to-Session foreign key
**File:** `backend/prisma/schema.prisma`

`Event.sessionId` is a plain string, not a relation field pointing to `Session`. No referential integrity — sessions can be deleted while orphaned events remain. Also prevents efficient Prisma relation queries.

### M2. Unnecessary metadata deep-clone
**File:** `backend/src/services/event-service.ts:37`

`JSON.parse(JSON.stringify(body.metadata))` is redundant. The body already arrived as parsed JSON from Express. Prisma serializes JSON fields automatically.

### M3. `as EventType` type cast bypasses type safety
**Files:** `backend/src/services/event-service.ts:35`, `event-service.ts:48`

Casting `body.eventType as EventType` and `eventType as EventType` tells the compiler to trust the value without verification. The express-validator checks do ensure correctness at runtime, but a type-safe mapping or a shared enum would be more robust.

### M4. Tracker `currentScript` detection is fragile
**File:** `tracking/tracker.js:74-76`

Using `scripts[scripts.length - 1]` assumes synchronous loading. If the script has `async` or `defer` attributes, this picks the wrong element. `document.currentScript` is supported in all modern browsers and is reliable.

### M5. `express.static` misused for single file
**File:** `backend/src/index.ts:18`

`express.static()` is designed for directories. Passing a file path is undefined behavior. Use `res.sendFile()` in a route handler instead:
```ts
app.get('/tracker.js', (_req, res) => {
  res.sendFile(path.join(__dirname, '../../tracking/tracker.js'));
});
```

### M6. Error handler won't catch unhandled rejections from new routes
Express 4 does not auto-catch async errors. All routes manually use try/catch, which is correct today, but fragile for future contributors. Consider an `asyncHandler` wrapper or upgrading to Express 5.

---

## Low Priority

- **L1.** Frontend uses inline styles everywhere; consider CSS modules or a utility framework for maintainability at scale.
- **L2.** Backend `console.error` in error handler; swap for a structured logger (pino/winston) before production.
- **L3.** Frontend `api-client.ts` throws generic `Error` on non-OK responses; parse the API error body for user-friendly messages.

---

## Positive Observations

- **Strict TypeScript** enabled on both frontend and backend; `noUnusedLocals`, `noUnusedParameters` on frontend.
- **Session-customer backfill** uses `$transaction` for atomicity — correct pattern.
- **Pagination** on events endpoint with proper count query in a transaction — efficient and correct.
- **Validation** via express-validator before route handlers — clean separation of concerns.
- **Tracking script** fails silently and guards against double-init — correct behavior for an embeddable script.
- **Schema indexes** on `sessionId`, `eventType`, `createdAt` — covers the primary query patterns.
- **Clean modularity** — services, routes, middleware, types are all well-separated. Files are short and focused.

---

## Summary Table

| Category | Score | Notes |
|----------|-------|-------|
| Security | 3/10 | No auth, no rate limit, CORS broken for tracking |
| Error Handling | 7/10 | Manual try/catch works but is fragile |
| TypeScript | 7/10 | Strict mode on, but `as` casts weaken guarantees |
| Business Logic | 7/10 | Backfill is atomic, but unbounded queries at scale |
| Code Quality | 8/10 | Clean, readable, DRY, well-modularized |
| **Overall** | **5.5/10** | **Good MVP skeleton; not production-ready without C1-C4 fixes** |

---

## Unresolved Questions

1. Is the dashboard intended to be publicly accessible, or is auth planned for a later phase?
2. What is the expected deployment topology — will the tracker be served from the same origin as the API, or cross-origin?
3. What scale of events/customers is expected at launch? Determines urgency of H1 (unbounded customer query).
