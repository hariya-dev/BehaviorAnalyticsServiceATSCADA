import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import prisma from './config/database';
import { createCorsConfig } from './middleware/cors-config';
import { errorHandler } from './middleware/error-handler';
import { authMiddleware } from './middleware/auth-middleware';
import authRoutes from './routes/auth-routes';
import { publicEventRouter, protectedEventRouter } from './routes/event-routes';
import reportRoutes from './routes/report-routes';
import exportRoutes from './routes/export-routes';
import campaignRoutes from './routes/campaign-routes';
import templateRoutes from './routes/template-routes';
import { trackingRouter, unsubscribeRouter } from './routes/tracking-routes';
import { lookupRouter } from './routes/lookup-routes';
import { startScheduler, stopScheduler } from './services/campaign-scheduler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Trust first proxy so req.ip returns real client IP behind nginx/cloudflare
app.set('trust proxy', 1);

app.use(createCorsConfig());
app.use(express.json({ limit: '1mb' }));

// Serve tracking script as static file
app.use('/tracker.js', express.static(path.join(__dirname, '../../tracking/tracker.js')));

// --- Public routes (no auth required) ---
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', publicEventRouter);      // POST /api/events — public
app.use('/api/tracking', trackingRouter);        // Pixel + click tracking — public
app.use('/api/unsubscribe', unsubscribeRouter);  // Unsubscribe — public
app.use('/api/lookup', lookupRouter);              // IP → email lookup — public

// --- Protected routes (JWT auth required) ---
app.use('/api/events', authMiddleware, protectedEventRouter);  // GET /api/events — protected
app.use('/api/reports', authMiddleware, reportRoutes);
app.use('/api/export', authMiddleware, exportRoutes);
app.use('/api/campaigns', authMiddleware, campaignRoutes);
app.use('/api/templates', authMiddleware, templateRoutes);

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startScheduler();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  stopScheduler();
  server.close(() => prisma.$disconnect());
});
process.on('SIGINT', () => {
  stopScheduler();
  server.close(() => prisma.$disconnect());
});

export default app;
