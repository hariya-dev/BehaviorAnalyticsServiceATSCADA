import { Router, Request, Response, NextFunction } from 'express';
import { generateEventsExcel, generateCustomersExcel } from '../services/export-service';

const router = Router();

/** GET /api/export/events — download events as .xlsx file (supports filters). */
router.get('/events', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      action: req.query.action as string | undefined,
      email: req.query.email as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    };
    const workbook = await generateEventsExcel(filters);
    const filename = `events-${formatDate(new Date())}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

/** GET /api/export/customers — download customer list as .xlsx file (supports filters). */
router.get('/customers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      email: req.query.email as string | undefined,
      name: req.query.name as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    };
    const workbook = await generateCustomersExcel(filters);
    const filename = `customers-${formatDate(new Date())}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

/** Format date as YYYY-MM-DD for filenames. */
function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default router;
