import { Router, Request, Response, NextFunction } from 'express';
import { param, query } from 'express-validator';
import { validateRequest } from '../middleware/validate-request';
import { recordOpen, recordClick, getTrackingPixelBuffer } from '../services/tracking-service';
import { processUnsubscribe } from '../services/unsubscribe-service';

export const trackingRouter = Router();
export const unsubscribeRouter = Router();

/** GET /api/tracking/pixel/:recipientId — tracking pixel (1x1 GIF) */
trackingRouter.get(
  '/pixel/:recipientId',
  [param('recipientId').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const recipientId = parseInt(req.params.recipientId as string);
      await recordOpen(recipientId);

      const gif = getTrackingPixelBuffer();
      res.set({
        'Content-Type': 'image/gif',
        'Content-Length': String(gif.length),
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      });
      res.send(gif);
    } catch (err) {
      next(err);
    }
  },
);

/** GET /api/tracking/click/:recipientId?url=<encoded_url> — click redirect */
trackingRouter.get(
  '/click/:recipientId',
  [
    param('recipientId').isInt(),
    query('url').isString().notEmpty().withMessage('url query parameter is required'),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const recipientId = parseInt(req.params.recipientId as string);
      const url = req.query.url as string;

      await recordClick(recipientId);

      // Validate URL to prevent open redirect
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          res.status(400).json({ error: { message: 'Invalid URL protocol', code: 'BAD_REQUEST' } });
          return;
        }
      } catch {
        res.status(400).json({ error: { message: 'Invalid URL', code: 'BAD_REQUEST' } });
        return;
      }

      res.redirect(302, url);
    } catch (err) {
      next(err);
    }
  },
);

/** GET /api/unsubscribe/:token — unsubscribe page */
unsubscribeRouter.get(
  '/:token',
  [param('token').isString().notEmpty()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await processUnsubscribe(req.params.token as string);

      if (!result.success) {
        res.status(404).send(buildHtmlPage('Not Found', '<p>Invalid unsubscribe link.</p>'));
        return;
      }

      res.send(
        buildHtmlPage(
          'Unsubscribed',
          `<p>You have been successfully unsubscribed.</p><p>${result.email} will no longer receive campaign emails.</p>`,
        ),
      );
    } catch (err) {
      next(err);
    }
  },
);

function buildHtmlPage(title: string, body: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:sans-serif;max-width:480px;margin:80px auto;text-align:center;color:#333;}h1{color:#555;}</style>
</head><body><h1>${title}</h1>${body}</body></html>`;
}
