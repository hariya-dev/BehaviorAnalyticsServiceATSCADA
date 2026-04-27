import ExcelJS from 'exceljs';
import prisma from '../config/database';

interface ExportFilters {
  email?: string;
  name?: string;
  action?: string;
  dateFrom?: string;
  dateTo?: string;
}

/** Build Prisma date filter. */
function buildDateFilter(dateFrom?: string, dateTo?: string): Record<string, Date> | undefined {
  const filter: Record<string, Date> = {};
  if (dateFrom) filter.gte = new Date(dateFrom);
  if (dateTo) {
    const d = new Date(dateTo);
    d.setHours(23, 59, 59, 999);
    filter.lte = d;
  }
  return Object.keys(filter).length > 0 ? filter : undefined;
}

/** Xuất Excel danh sách sự kiện với filter. */
export async function generateEventsExcel(filters: ExportFilters = {}): Promise<ExcelJS.Workbook> {
  const where: Record<string, any> = {};
  if (filters.action) where.action = { contains: filters.action };
  if (filters.email) where.customer = { email: { contains: filters.email } };
  const dateFilter = buildDateFilter(filters.dateFrom, filters.dateTo);
  if (dateFilter) where.createdAt = dateFilter;

  const events = await prisma.event.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { customer: { select: { email: true, fullName: true, phone: true } } },
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BAS Analytics';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Sự kiện');

  sheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Thời gian', key: 'createdAt', width: 22 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Tên khách hàng', key: 'fullName', width: 25 },
    { header: 'SĐT', key: 'phone', width: 15 },
    { header: 'Hành động', key: 'action', width: 30 },
    { header: 'URL Click', key: 'clickUrl', width: 40 },
    { header: 'Tiêu đề trang', key: 'pageTitle', width: 40 },
    { header: 'IP', key: 'ipAddress', width: 18 },
  ];

  styleHeaderRow(sheet);

  for (const event of events) {
    sheet.addRow({
      id: event.id,
      createdAt: event.createdAt.toISOString(),
      email: event.customer?.email ?? '',
      fullName: event.customer?.fullName ?? '',
      phone: event.customer?.phone ?? '',
      action: event.action,
      clickUrl: event.clickUrl ?? '',
      pageTitle: event.pageTitle ?? '',
      ipAddress: event.ipAddress ?? '',
    });
  }

  return workbook;
}

/** Xuất Excel danh sách khách hàng với filter. */
export async function generateCustomersExcel(filters: ExportFilters = {}): Promise<ExcelJS.Workbook> {
  const where: Record<string, any> = {};
  if (filters.email) where.email = { contains: filters.email };
  if (filters.name) where.fullName = { contains: filters.name };
  const dateFilter = buildDateFilter(filters.dateFrom, filters.dateTo);
  if (dateFilter) where.createdAt = dateFilter;

  const customers = await prisma.customer.findMany({
    where,
    select: {
      email: true,
      fullName: true,
      phone: true,
      _count: { select: { events: true } },
      events: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { createdAt: true, action: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BAS Analytics';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Khách hàng');

  sheet.columns = [
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Tên', key: 'fullName', width: 25 },
    { header: 'SĐT', key: 'phone', width: 18 },
    { header: 'Số sự kiện', key: 'eventCount', width: 14 },
    { header: 'Hành động cuối', key: 'lastAction', width: 25 },
    { header: 'Hoạt động cuối', key: 'lastActivity', width: 22 },
  ];

  styleHeaderRow(sheet);

  for (const c of customers) {
    sheet.addRow({
      email: c.email,
      fullName: c.fullName ?? '',
      phone: c.phone ?? '',
      eventCount: c._count.events,
      lastAction: c.events[0]?.action ?? '',
      lastActivity: c.events[0]?.createdAt.toISOString() ?? '',
    });
  }

  return workbook;
}

/** Style header row. */
function styleHeaderRow(sheet: ExcelJS.Worksheet): void {
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' },
  };
  headerRow.commit();
}
