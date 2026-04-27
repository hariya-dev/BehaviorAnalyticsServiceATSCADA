import prisma from '../config/database';

interface DailyCount {
  date: string;
  count: number;
}

interface HourlyCount {
  hour: number;
  count: number;
}

interface PeriodComparison {
  current: number;
  previous: number;
  changePercent: number | null; // null if previous is 0
}

export interface TrendData {
  daily: DailyCount[];
  hourly: HourlyCount[];
  todayEvents: number;
  weekNewCustomers: number;
  comparison: {
    events: PeriodComparison;
    customers: PeriodComparison;
    activeCustomers: PeriodComparison;
  };
}

function getPeriodDays(period: string): number {
  if (period === '7d') return 7;
  if (period === '24h') return 1;
  if (period === '90d') return 90;
  return 30;
}

function calcChange(current: number, previous: number): PeriodComparison {
  const changePercent = previous === 0
    ? (current > 0 ? 100 : null)
    : Math.round(((current - previous) / previous) * 100);
  return { current, previous, changePercent };
}

export async function getTrends(period = '30d'): Promise<TrendData> {
  const days = getPeriodDays(period);
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  // Previous period for comparison
  const prevEnd = new Date(since);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - days);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  const [
    dailyRaw,
    hourlyRaw,
    todayEvents,
    weekNewCustomers,
    // Current period counts
    currentEvents,
    currentNewCustomers,
    currentActiveCustomers,
    // Previous period counts
    previousEvents,
    previousNewCustomers,
    previousActiveCustomers,
  ] = await Promise.all([
    prisma.$queryRaw<Array<{ d: string; c: bigint }>>`
      SELECT DATE(created_at) AS d, COUNT(*) AS c
      FROM events
      WHERE created_at >= ${since}
      GROUP BY DATE(created_at)
      ORDER BY d ASC
    `,
    prisma.$queryRaw<Array<{ h: number; c: bigint }>>`
      SELECT HOUR(created_at) AS h, COUNT(*) AS c
      FROM events
      WHERE created_at >= ${weekStart}
      GROUP BY HOUR(created_at)
      ORDER BY h ASC
    `,
    prisma.event.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.customer.count({ where: { createdAt: { gte: weekStart } } }),

    // Current period
    prisma.event.count({ where: { createdAt: { gte: since } } }),
    prisma.customer.count({ where: { createdAt: { gte: since } } }),
    prisma.$queryRaw<Array<{ c: bigint }>>`
      SELECT COUNT(DISTINCT customer_id) AS c
      FROM events
      WHERE created_at >= ${since}
    `,

    // Previous period
    prisma.event.count({ where: { createdAt: { gte: prevStart, lt: prevEnd } } }),
    prisma.customer.count({ where: { createdAt: { gte: prevStart, lt: prevEnd } } }),
    prisma.$queryRaw<Array<{ c: bigint }>>`
      SELECT COUNT(DISTINCT customer_id) AS c
      FROM events
      WHERE created_at >= ${prevStart} AND created_at < ${prevEnd}
    `,
  ]);

  const daily: DailyCount[] = dailyRaw.map((r) => ({
    date: typeof r.d === 'string' ? r.d : new Date(r.d).toISOString().slice(0, 10),
    count: Number(r.c),
  }));

  const hourly: HourlyCount[] = hourlyRaw.map((r) => ({
    hour: Number(r.h),
    count: Number(r.c),
  }));

  return {
    daily,
    hourly,
    todayEvents,
    weekNewCustomers,
    comparison: {
      events: calcChange(currentEvents, previousEvents),
      customers: calcChange(currentNewCustomers, previousNewCustomers),
      activeCustomers: calcChange(
        Number(currentActiveCustomers[0]?.c ?? 0),
        Number(previousActiveCustomers[0]?.c ?? 0),
      ),
    },
  };
}
