import { Request, Response, NextFunction } from 'express';
import { verifyToken, AuthError } from '../services/auth-service';

/** Express middleware that verifies JWT from Authorization header. */
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: { message: 'Missing or invalid authorization header', code: 'UNAUTHORIZED' },
    });
    return;
  }

  const token = authHeader.slice(7); // Remove "Bearer " prefix

  try {
    const payload = verifyToken(token);
    // Attach user info to request for downstream handlers
    (req as Request & { user?: { userId: number; username: string } }).user = payload;
    next();
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(401).json({
        error: { message: err.message, code: 'UNAUTHORIZED' },
      });
      return;
    }
    next(err);
  }
}
