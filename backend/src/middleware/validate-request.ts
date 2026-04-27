import { validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/** Run express-validator checks and return 400 if any fail. */
export function validateRequest(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      error: { message: 'Validation failed', code: 'VALIDATION_ERROR', details: errors.array() },
    });
    return;
  }
  next();
}
