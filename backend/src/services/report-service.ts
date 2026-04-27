import prisma from '../config/database';

/** Thống kê tổng quan: events, customers, hành động theo loại. */
export async function getSummary() {
  const [totalEvents, totalCustomers] = await prisma.$transaction([
    prisma.event.count(),
    prisma.customer.count(),
  ]);

  const actionsByTypeRaw = await prisma.event.groupBy({
    by: ['action'],
    _count: true,
    orderBy: { action: 'asc' },
  });

  const actionsByType: Record<string, number> = {};
  for (const group of actionsByTypeRaw) {
    actionsByType[group.action] = group._count;
  }

  return { totalEvents, totalCustomers, actionsByType };
}

/** Danh sách khách hàng với bộ lọc và phân trang. */
export async function getCustomerList(
  page = 1,
  limit = 20,
  email?: string,
  name?: string,
  dateFrom?: string,
  dateTo?: string,
  status?: string,
) {
  const where: Record<string, any> = {};

  if (email) where.email = { contains: email };
  if (name) where.fullName = { contains: name };
  if (status) where.status = status;

  const createdAtFilter: Record<string, Date> = {};
  if (dateFrom) createdAtFilter.gte = new Date(dateFrom);
  if (dateTo) {
    const d = new Date(dateTo);
    d.setHours(23, 59, 59, 999);
    createdAtFilter.lte = d;
  }
  if (Object.keys(createdAtFilter).length > 0) {
    where.createdAt = createdAtFilter;
  }

  const skip = (page - 1) * limit;

  const [customers, total] = await prisma.$transaction([
    prisma.customer.findMany({
      where,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        status: true,
        note: true,
        createdAt: true,
        _count: { select: { events: true } },
        events: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true, action: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.customer.count({ where }),
  ]);

  return {
    customers: customers.map((c) => ({
      id: c.id,
      email: c.email,
      fullName: c.fullName,
      phone: c.phone,
      createdAt: c.createdAt.toISOString(),
      status: c.status,
      note: c.note,
      eventCount: c._count.events,
      lastAction: c.events[0]?.action ?? null,
      lastActivity: c.events[0]?.createdAt.toISOString() ?? null,
    })),
    total,
  };
}

