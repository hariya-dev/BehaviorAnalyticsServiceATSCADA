import prisma from '../config/database';
import { CreateEventBody } from '../types/api-types';

/**
 * Ghi nhận sự kiện:
 * 1. Upsert khách hàng theo email (tạo mới nếu chưa có, cập nhật nếu có)
 * 2. Tạo event liên kết với khách hàng
 */
export async function createEvent(body: CreateEventBody, ipAddress: string, userAgent: string) {
  // 1. Upsert customer by email
  const customer = await prisma.customer.upsert({
    where: { email: body.email },
    create: {
      email: body.email,
      fullName: body.full_name ?? null,
      phone: body.phone ?? null,
    },
    update: {
      fullName: body.full_name ?? undefined,
      phone: body.phone ?? undefined,
    },
  });

  // 2. Create event linked to customer
  const event = await prisma.event.create({
    data: {
      customerId: customer.id,
      action: body.action,
      clickUrl: body.click_url ?? null,
      pageTitle: body.page_title ?? null,
      ipAddress,
      userAgent,
      createdAt: body.timestamp ? new Date(body.timestamp) : new Date(),
    },
    select: {
      id: true,
      action: true,
      clickUrl: true,
      pageTitle: true,
      createdAt: true,
      customer: { select: { email: true, fullName: true } },
    },
  });

  return event;
}

/** Danh sách events với phân trang + lọc theo action, email, khoảng thời gian. */
export async function listEvents(
  page: number,
  limit: number,
  action?: string,
  email?: string,
  dateFrom?: string,
  dateTo?: string,
) {
  const where: Record<string, any> = {};

  if (action) {
    where.action = { contains: action };
  }

  if (email) {
    where.customer = { email: { contains: email } };
  }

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

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { customer: { select: { email: true, fullName: true, phone: true } } },
    }),
    prisma.event.count({ where }),
  ]);

  return { events, total };
}

/**
 * Tra cứu email khách hàng theo IP:
 * Tìm sự kiện mới nhất có IP trùng khớp → trả về email khách hàng.
 * Trả về null nếu không tìm thấy.
 */
export async function lookupEmailByIp(ip: string): Promise<string | null> {
  const event = await prisma.event.findFirst({
    where: { ipAddress: ip },
    orderBy: { createdAt: 'desc' },
    select: {
      customer: { select: { email: true } },
    },
  });

  return event?.customer?.email ?? null;
}
