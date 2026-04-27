import { Router, Request, Response, NextFunction } from 'express';
import { query } from 'express-validator';
import { validateRequest } from '../middleware/validate-request';
import { lookupEmailByIp } from '../services/event-service';

export const lookupRouter = Router();

/**
 * GET /api/lookup/ip?ip=x.x.x.x
 *
 * Tra cứu email khách hàng từ IP address.
 * Tìm trong bảng events sự kiện gần nhất có ipAddress khớp.
 *
 * Response:
 *   200 { found: true,  email: "user@example.com" }
 *   200 { found: false, email: null }
 *
 * Không cần auth — client (desktop app, tracker script) gọi trực tiếp.
 */
lookupRouter.get(
  '/ip',
  [
    query('ip')
      .isString()
      .notEmpty()
      .withMessage('Tham số ip là bắt buộc')
      .isIP()
      .withMessage('Địa chỉ IP không hợp lệ'),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = req.query.ip as string;
      const email = await lookupEmailByIp(ip);

      res.json({
        found: email !== null,
        email: email ?? null,
      });
    } catch (err) {
      next(err);
    }
  },
);
