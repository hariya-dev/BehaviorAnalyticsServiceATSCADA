import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validateRequest } from '../middleware/validate-request';
import {
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getCampaign,
  listCampaigns,
  addRecipients,
  sendCampaign,
  resendCampaign,
  scheduleCampaign,
  NotFoundError,
  ConflictError,
  ValidationError,
} from '../services/campaign-service';
import { getCampaignStats, getCampaignRecipients, getCustomerCampaignHistory } from '../services/campaign-analytics-service';

const router = Router();

function handleServiceError(err: unknown, next: NextFunction, res: Response) {
  if (err instanceof NotFoundError) {
    res.status(404).json({ error: { message: err.message, code: 'NOT_FOUND' } });
    return;
  }
  if (err instanceof ConflictError) {
    res.status(409).json({ error: { message: err.message, code: 'CONFLICT' } });
    return;
  }
  if (err instanceof ValidationError) {
    res.status(400).json({ error: { message: err.message, code: 'VALIDATION_ERROR' } });
    return;
  }
  next(err);
}

/** GET /api/campaigns — list campaigns with pagination */
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const result = await listCampaigns(page, limit);
      res.json({ data: result.campaigns, meta: { page, limit, total: result.total } });
    } catch (err) {
      next(err);
    }
  },
);

/** GET /api/campaigns/customer-history/:email — campaigns received by a customer */
router.get(
  '/customer-history/:email',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = decodeURIComponent(req.params.email as string);
      const history = await getCustomerCampaignHistory(email);
      res.json({ data: history });
    } catch (err) {
      next(err);
    }
  },
);

/** GET /api/campaigns/:id — get campaign detail */
router.get(
  '/:id',
  [param('id').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await getCampaign(parseInt(req.params.id as string));
      res.json({ data: campaign });
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** POST /api/campaigns — create a draft campaign */
router.post(
  '/',
  [
    body('name').isString().notEmpty().withMessage('Name is required'),
    body('subject').isString().notEmpty().withMessage('Subject is required'),
    body('htmlContent').isString().notEmpty().withMessage('HTML content is required'),
    body('templateId').optional({ nullable: true }).isInt(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await createCampaign(req.body);
      res.status(201).json({ data: campaign });
    } catch (err) {
      next(err);
    }
  },
);

/** PUT /api/campaigns/:id — update a draft campaign */
router.put(
  '/:id',
  [
    param('id').isInt(),
    body('name').optional().isString().notEmpty(),
    body('subject').optional().isString().notEmpty(),
    body('htmlContent').optional().isString().notEmpty(),
    body('templateId').optional({ nullable: true }).isInt(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await updateCampaign(parseInt(req.params.id as string), req.body);
      res.json({ data: campaign });
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** DELETE /api/campaigns/:id — delete a draft campaign */
router.delete(
  '/:id',
  [param('id').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteCampaign(parseInt(req.params.id as string));
      res.status(204).send();
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** POST /api/campaigns/:id/recipients — add recipients to campaign */
router.post(
  '/:id/recipients',
  [
    param('id').isInt(),
    body('mode').isIn(['all', 'filtered', 'manual']).withMessage('Mode must be all, filtered, or manual'),
    body('customerIds').optional().isArray(),
    body('customerIds.*').optional().isInt(),
    body('filters').optional().isObject(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await addRecipients(parseInt(req.params.id as string), req.body);
      res.json({ data: result });
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** POST /api/campaigns/:id/send — send campaign immediately */
router.post(
  '/:id/send',
  [param('id').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await sendCampaign(parseInt(req.params.id as string));
      res.json({ data: { message: 'Campaign sending initiated' } });
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** POST /api/campaigns/:id/resend — resend to failed/skipped recipients */
router.post(
  '/:id/resend',
  [param('id').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await resendCampaign(parseInt(req.params.id as string));
      res.json({ data: result });
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** POST /api/campaigns/:id/schedule — schedule campaign for later */
router.post(
  '/:id/schedule',
  [
    param('id').isInt(),
    body('scheduledAt').isISO8601().withMessage('scheduledAt must be a valid ISO 8601 date'),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const campaign = await scheduleCampaign(parseInt(req.params.id as string), req.body.scheduledAt);
      res.json({ data: campaign });
    } catch (err) {
      handleServiceError(err, next, res);
    }
  },
);

/** GET /api/campaigns/:id/stats — campaign analytics stats */
router.get(
  '/:id/stats',
  [param('id').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await getCampaignStats(parseInt(req.params.id as string));
      res.json({ data: stats });
    } catch (err) {
      next(err);
    }
  },
);

/** GET /api/campaigns/:id/recipients — campaign recipient list with filtering */
router.get(
  '/:id/recipients',
  [
    param('id').isInt(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isString(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseInt(req.params.id as string);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const status = req.query.status as string | undefined;
      const result = await getCampaignRecipients(id, page, limit, status);
      res.json({ data: result.recipients, meta: { page, limit, total: result.total } });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
