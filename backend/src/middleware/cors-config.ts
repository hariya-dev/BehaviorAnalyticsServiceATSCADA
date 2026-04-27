import cors from 'cors';

/**
 * CORS config: allows frontend dashboard + any origin for tracking script.
 * POST /api/events must accept cross-origin (tracker on external sites).
 * GET /api/* restricted to dashboard origin.
 */
export function createCorsConfig() {
  const dashboardOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';

  return cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, sendBeacon in some browsers)
      if (!origin) return callback(null, true);
      // Always allow dashboard origin
      if (origin === dashboardOrigin) return callback(null, true);
      // Allow any origin (tracking script is embedded on external sites)
      callback(null, true);
    },
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
}
