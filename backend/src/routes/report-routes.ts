import { Router, Request, Response, NextFunction } from 'express';
import { getSummary, getCustomerList } from '../services/report-service';
import { getCustomerDetail, NotFoundError } from '../services/customer-detail-service';
import { getTrends } from '../services/trend-service';
import { deleteCustomer, updateCustomer, CustomerNotFoundError, getStatusDistribution, getTopPages, CUSTOMER_STATUSES } from '../services/customer-service';

const router = Router();

/** GET /api/reports/summary — aggregate stats. */
router.get('/summary', async (_req, res, next) => {
  try {
    const summary = await getSummary();
    res.json({ data: summary });
  } catch (err) {
    next(err);
  }
});

/** GET /api/reports/trends — time-series event data. */
router.get('/trends', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const period = (req.query.period as string) || '30d';
    const data = await getTrends(period);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

/** GET /api/reports/statuses — list of available customer statuses. */
router.get('/statuses', (_req: Request, res: Response) => {
  res.json({ data: CUSTOMER_STATUSES });
});

/** GET /api/reports/status-distribution — count of customers per status. */
router.get('/status-distribution', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getStatusDistribution();
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

/** GET /api/reports/top-pages — most visited pages. */
router.get('/top-pages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const data = await getTopPages(limit);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

/** GET /api/reports/customers — customer list with filters & pagination. */
router.get('/customers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const email = req.query.email as string | undefined;
    const name = req.query.name as string | undefined;
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;
    const status = req.query.status as string | undefined;
    const result = await getCustomerList(page, limit, email, name, dateFrom, dateTo, status);
    res.json({ data: result.customers, meta: { page, limit, total: result.total } });
  } catch (err) {
    next(err);
  }
});

/** GET /api/reports/customers/:email — customer detail with events + stats. */
router.get('/customers/:email', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = decodeURIComponent(req.params.email as string);
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await getCustomerDetail(email, page, limit);
    res.json({ data: result });
  } catch (err) {
    if (err instanceof NotFoundError) {
      res.status(404).json({ error: { message: err.message, code: 'NOT_FOUND' } });
      return;
    }
    next(err);
  }
});

/** PUT /api/reports/customers/:email — update customer info. */
router.put('/customers/:email', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = decodeURIComponent(req.params.email as string);
    const { fullName, phone, status, note } = req.body;
    const updated = await updateCustomer(email, { fullName, phone, status, note });
    res.json({ data: updated });
  } catch (err) {
    if (err instanceof CustomerNotFoundError) {
      res.status(404).json({ error: { message: err.message, code: 'NOT_FOUND' } });
      return;
    }
    next(err);
  }
});

/** DELETE /api/reports/customers/:email — delete a customer and all related data. */
router.delete('/customers/:email', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = decodeURIComponent(req.params.email as string);
    await deleteCustomer(email);
    res.json({ data: { message: `Đã xoá khách hàng ${email} thành công` } });
  } catch (err) {
    if (err instanceof CustomerNotFoundError) {
      res.status(404).json({ error: { message: err.message, code: 'NOT_FOUND' } });
      return;
    }
    next(err);
  }
});

export default router;
