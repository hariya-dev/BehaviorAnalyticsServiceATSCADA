import prisma from '../config/database';

class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export async function getCustomerDetail(email: string, page = 1, limit = 20) {
  const customer = await prisma.customer.findUnique({
    where: { email },
    select: { email: true, fullName: true, phone: true, status: true, note: true, createdAt: true },
  });

  if (!customer) throw new NotFoundError('Customer not found');

  const [events, total, stats] = await prisma.$transaction([
    prisma.event.findMany({
      where: { customer: { email } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        action: true,
        clickUrl: true,
        pageTitle: true,
        ipAddress: true,
        createdAt: true,
      },
    }),
    prisma.event.count({ where: { customer: { email } } }),
    prisma.event.aggregate({
      where: { customer: { email } },
      _min: { createdAt: true },
      _max: { createdAt: true },
    }),
  ]);

  const topActionRaw = await prisma.event.groupBy({
    by: ['action'],
    where: { customer: { email } },
    _count: true,
    orderBy: { _count: { action: 'desc' } },
    take: 1,
  });

  return {
    customer,
    stats: {
      totalEvents: total,
      firstActivity: stats._min.createdAt,
      lastActivity: stats._max.createdAt,
      topAction: topActionRaw[0]?.action ?? null,
    },
    events: { data: events, meta: { page, limit, total } },
  };
}

export { NotFoundError };
