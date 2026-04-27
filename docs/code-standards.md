# Code Standards

## TypeScript Configuration

- **Strict Mode:** `"strict": true` in tsconfig.json enforced
- **Target:** ES2020
- **Module:** CommonJS
- **No implicit any:** Disallowed
- **No unused locals/parameters:** Flagged as errors
- **ESLint:** Not required but recommended for linting on save

## File Naming

- **Files:** kebab-case (e.g., `event-routes.ts`, `session-service.ts`)
- **Directories:** kebab-case lowercase
- **Exports:** Named exports preferred; default export only for routers or middleware
- **Meaningful names:** Reflect file purpose (no `helpers.ts`, use `session-helpers.ts`)

## Backend (Express + Prisma)

### Route Pattern
```typescript
// routes/event-routes.ts
import { Router } from 'express';
import { validateRequest } from '../middleware/validate-request';
import { eventService } from '../services/event-service';

const router = Router();

router.post(
  '/',
  [body('sessionId').notEmpty()],
  validateRequest,
  async (req, res, next) => {
    try {
      const result = await eventService.createEvent(req.body);
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
```

**Rules:**
- Each route file exports a `Router` instance
- Validation with express-validator before handler
- Error handling via `next(err)` for global middleware
- Async/await for database calls
- Destructure request fields explicitly

### Service Pattern
```typescript
// services/event-service.ts
import prisma from '../config/database';

export async function createEvent(payload: CreateEventDTO, ip: string, userAgent: string) {
  // Business logic isolated from HTTP layer
  const session = await getOrCreateSession(payload.sessionId, ip, userAgent);
  const event = await prisma.event.create({ data: { ...payload, ipAddress: ip } });
  return event;
}

export async function listEvents(page: number, limit: number, eventType?: string) {
  const where = eventType ? { eventType } : {};
  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
    prisma.event.count({ where }),
  ]);
  return { events, total };
}
```

**Rules:**
- Pure functions, no HTTP context (Request/Response)
- Reusable across controllers/routes
- Return domain types (Prisma models or DTOs)
- Throw errors (caught by global error handler)
- No console.log; use structured logging if needed

### Middleware Pattern
```typescript
// middleware/error-handler.ts
import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  console.error(err);
  const status = err instanceof ValidationError ? 400 : 500;
  res.status(status).json({ error: err.message, status });
}

app.use(errorHandler); // Register LAST
```

**Rules:**
- Error middleware signature: 4 params (error handler detected by arity)
- Register error handlers after all routes
- Log errors server-side; include user-safe message in response

### Prisma Conventions
```prisma
model Customer {
  id        Int       @id @default(autoincrement())
  email     String    @unique @db.VarChar(255)
  name      String?   @db.VarChar(255)
  createdAt DateTime  @default(now()) @map("created_at")
  
  @@map("customers")  // @@ prefix: model-level directives
}

model Event {
  sessionId String @map("session_id")  // @ prefix: field-level directives
  eventType EventType @map("event_type")
  
  @@index([sessionId], map: "idx_session_id")
}

enum EventType {
  view_page
  click_button
  download_demo
}
```

**Rules:**
- Use `@map` to map TypeScript names to snake_case DB columns
- Use `@@map` to map model names to lowercase table names
- Create indexes for frequently queried fields (sessionId, eventType, createdAt)
- Use `DateTime` with `@default(now())` + `@updatedAt` for timestamps
- Optional fields marked with `?`

### Error Handling
```typescript
try {
  const result = await prisma.customer.create({ data: { email } });
} catch (err) {
  if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
    throw new Error('Email already exists'); // Unique violation
  }
  throw err;
}
```

**Rules:**
- Catch and re-throw with user-friendly messages
- Prisma error codes (P2002 = unique violation, P2025 = not found)
- Never expose DB error details in HTTP responses

## Frontend (React + Vite)

### Component Pattern
```typescript
// components/event-table.tsx
import { FC } from 'react';
import { Event } from '../types/api-types';

interface EventTableProps {
  events: Event[];
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export const EventTable: FC<EventTableProps> = ({ events, isLoading, onPageChange }) => {
  return (
    <table>
      {/* JSX */}
    </table>
  );
};
```

**Rules:**
- Functional components with TypeScript interfaces for props
- Export with `export const ComponentName`
- Props destructured in function signature
- One component per file (unless small subcomponent)
- Use React hooks (useState, useEffect, useContext)

### API Client Pattern
```typescript
// services/api-client.ts
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export async function fetchEvents(page: number, limit: number) {
  const response = await fetch(`${BASE_URL}/api/events?page=${page}&limit=${limit}`);
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  return response.json();
}
```

**Rules:**
- Use `import.meta.env.VITE_*` for Vite env vars
- Centralize API calls; don't fetch directly from components
- Error handling: check `response.ok`
- Type response with interfaces from `api-types.ts`

### Hooks Usage
```typescript
const [events, setEvents] = useState<Event[]>([]);
const [page, setPage] = useState(1);

useEffect(() => {
  fetchEvents(page).then(setEvents);
}, [page]);
```

**Rules:**
- Initialize state with explicit types
- Dependencies array in useEffect to prevent infinite loops
- Cleanup functions if needed (timers, subscriptions)

## Request/Response DTOs

### Shared Types (backend/src/types/api-types.ts)
```typescript
export interface CreateEventRequest {
  sessionId: string;
  eventType: 'view_page' | 'click_button' | 'download_demo' | 'view_demo' | 'submit_contact';
  page?: string;
  metadata?: Record<string, any>;
  customer?: { email?: string; name?: string; phone?: string };
}

export interface EventResponse {
  id: number;
  sessionId: string;
  eventType: string;
  page?: string;
  createdAt: string; // ISO 8601
}
```

**Rules:**
- Shared types in both backend/src/types + frontend/src/types
- Use union types for enums, not TypeScript enum (easier to maintain)
- ISO 8601 for timestamps in API responses
- Optional fields with `?`

## Validation

```typescript
import { body, query, validationResult } from 'express-validator';

const rules = [
  body('sessionId').isString().notEmpty().isLength({ max: 255 }),
  body('eventType').isIn(['view_page', 'click_button']),
  body('metadata').optional().isObject(),
  query('page').optional().isInt({ min: 1 }),
];

app.post('/api/events', rules, validateRequest, handler);
```

**Rules:**
- Use express-validator for all input validation (POST body, query params)
- Chain validators for readability
- Reuse validation rules across endpoints when possible
- validateRequest middleware returns 422 with errors on failure

## Error Codes

- `400` Bad Request (validation failure)
- `401` Unauthorized (missing auth token, if applicable)
- `404` Not Found (resource doesn't exist)
- `409` Conflict (unique constraint violation)
- `422` Unprocessable Entity (validation error detail)
- `500` Internal Server Error (unhandled exception)

## Testing Guidelines

- Write unit tests for services (no HTTP/DB mocks initially)
- Integration tests for routes (test against real schema)
- Test error paths (invalid input, missing fields)
- Aim for 80%+ coverage on business logic
- Use Jest (already in package.json)

## Logging

- **Development:** `console.log` acceptable for development; consider pino/winston for production
- **Errors:** Always log full error to server console; send sanitized message to client
- **Sensitive data:** Never log passwords, API keys, PII in cleartext

## Performance

- Index high-cardinality fields (sessionId, eventType, createdAt)
- Paginate list endpoints (default limit: 20, max: 100)
- Use `.select()` to exclude large fields (e.g., userAgent, metadata) from summary queries
- Connection pooling: Prisma handles by default
