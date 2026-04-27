import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validate-request';
import { authMiddleware } from '../middleware/auth-middleware';
import { login, changePassword, AuthError } from '../services/auth-service';

const router = Router();

/** POST /api/auth/login — authenticate user and return JWT token. */
router.post(
  '/login',
  [
    body('username').isString().notEmpty().trim(),
    body('password').isString().notEmpty(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { username, password } = req.body;
      const result = await login(username, password);
      res.json({ data: { token: result.token } });
    } catch (err) {
      if (err instanceof AuthError) {
        res.status(401).json({
          error: { message: 'Invalid credentials', code: 'UNAUTHORIZED' },
        });
        return;
      }
      next(err);
    }
  },
);

/** PUT /api/auth/change-password — change current user's password. */
router.put(
  '/change-password',
  authMiddleware,
  [
    body('currentPassword').isString().notEmpty().withMessage('Vui lòng nhập mật khẩu hiện tại'),
    body('newPassword').isString().isLength({ min: 6 }).withMessage('Mật khẩu mới phải có ít nhất 6 ký tự'),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user as { userId: number; username: string };
      await changePassword(user.userId, req.body.currentPassword, req.body.newPassword);
      res.json({ data: { message: 'Đổi mật khẩu thành công' } });
    } catch (err) {
      if (err instanceof AuthError) {
        res.status(400).json({
          error: { message: err.message, code: 'AUTH_ERROR' },
        });
        return;
      }
      next(err);
    }
  },
);

export default router;

