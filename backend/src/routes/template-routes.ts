import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import { validateRequest } from '../middleware/validate-request';
import prisma from '../config/database';

const router = Router();

/** GET /api/templates — list templates with pagination */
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
      const skip = (page - 1) * limit;

      const [templates, total] = await prisma.$transaction([
        prisma.emailTemplate.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.emailTemplate.count(),
      ]);

      res.json({ data: templates, meta: { page, limit, total } });
    } catch (err) {
      next(err);
    }
  },
);

/** POST /api/templates — create a template */
router.post(
  '/',
  [
    body('name').isString().notEmpty().withMessage('Name is required'),
    body('subject').isString().notEmpty().withMessage('Subject is required'),
    body('htmlContent').isString().notEmpty().withMessage('HTML content is required'),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const template = await prisma.emailTemplate.create({
        data: {
          name: req.body.name,
          subject: req.body.subject,
          htmlContent: req.body.htmlContent,
        },
      });
      res.status(201).json({ data: template });
    } catch (err) {
      next(err);
    }
  },
);

/** PUT /api/templates/:id — update a template */
router.put(
  '/:id',
  [
    param('id').isInt(),
    body('name').optional().isString().notEmpty(),
    body('subject').optional().isString().notEmpty(),
    body('htmlContent').optional().isString().notEmpty(),
  ],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseInt(req.params.id as string);
      const existing = await prisma.emailTemplate.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: { message: 'Template not found', code: 'NOT_FOUND' } });
        return;
      }

      const template = await prisma.emailTemplate.update({
        where: { id },
        data: {
          name: req.body.name,
          subject: req.body.subject,
          htmlContent: req.body.htmlContent,
        },
      });
      res.json({ data: template });
    } catch (err) {
      next(err);
    }
  },
);

/** DELETE /api/templates/:id — delete a template */
router.delete(
  '/:id',
  [param('id').isInt()],
  validateRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseInt(req.params.id as string);
      const existing = await prisma.emailTemplate.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: { message: 'Template not found', code: 'NOT_FOUND' } });
        return;
      }

      await prisma.emailTemplate.delete({ where: { id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

export default router;
