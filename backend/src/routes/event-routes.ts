import { Router, Request, Response, NextFunction } from 'express';
import { body, query } from 'express-validator';
import { validateRequest } from '../middleware/validate-request';
import { createEvent, listEvents } from '../services/event-service';

// --- Public Router (no auth) ---
export const publicEventRouter = Router();

/** POST /api/events — ghi nhận sự kiện hành vi khách hàng (public). */
publicEventRouter.post(
  '/',
  [
    body('email').isEmail().withMessage('Email không hợp lệ'),
    body('action').isString().notEmpty().withMessage('Hành động không được bỏ trống'),
    body('full_name').optional().isString(),
    body('phone').optional().isString(),
    body('click_url').optional().isString(),
    body('page_title').optional().isString(),
    body('timestamp').optional().isISO8601(),
    body('ip').optional().isString(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Ưu tiên IP từ body (service trung gian truyền), fallback req.ip
      const ip = req.body.ip || req.ip || req.socket.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';
      const event = await createEvent(req.body, ip, userAgent);
      res.status(201).json({ data: event });
    } catch (err) {
      next(err);
    }
  },
);

// --- Protected Router (requires auth) ---
export const protectedEventRouter = Router();

/** GET /api/events — danh sách events có phân trang + lọc theo action, email, thời gian. */
protectedEventRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('action').optional().isString(),
    query('email').optional().isString(),
    query('dateFrom').optional().isString(),
    query('dateTo').optional().isString(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const action = req.query.action as string | undefined;
      const email = req.query.email as string | undefined;
      const dateFrom = req.query.dateFrom as string | undefined;
      const dateTo = req.query.dateTo as string | undefined;
      const result = await listEvents(page, limit, action, email, dateFrom, dateTo);
      res.json({ data: result.events, meta: { page, limit, total: result.total } });
    } catch (err) {
      next(err);
    }
  },
);

