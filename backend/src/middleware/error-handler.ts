import { Request, Response, NextFunction } from 'express';

/** Global error handler — catches unhandled errors from async route handlers. */
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: { message: 'Internal server error', code: 'INTERNAL_ERROR' },
  });
}
