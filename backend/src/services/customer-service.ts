import prisma from '../config/database';

/** Allowed customer statuses — ordered for UI display. */
export const CUSTOMER_STATUSES = [
  { value: 'new', label: 'Mới', color: '#8b5cf6', icon: '🆕' },
  { value: 'contacted', label: 'Đã liên hệ', color: '#3b82f6', icon: '📞' },
  { value: 'contact_failed', label: 'Liên hệ không thành công', color: '#ef4444', icon: '❌' },
  { value: 'self_exploring', label: 'Tự tìm hiểu', color: '#f59e0b', icon: '🔍' },
  { value: 'interested', label: 'Quan tâm', color: '#f97316', icon: '⭐' },
  { value: 'purchased', label: 'Đã mua license', color: '#10b981', icon: '✅' },
  { value: 'not_interested', label: 'Không quan tâm', color: '#6b7280', icon: '🚫' },
] as const;

export type CustomerStatusValue = (typeof CUSTOMER_STATUSES)[number]['value'];

export class CustomerNotFoundError extends Error {
  constructor(email: string) {
    super(`Không tìm thấy khách hàng với email: ${email}`);
    this.name = 'CustomerNotFoundError';
  }
}

/**
 * Delete a customer by email.
 * Cascade-deletes all related events, email recipients, and unsubscribe records.
 */
export async function deleteCustomer(email: string): Promise<void> {
  const customer = await prisma.customer.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!customer) {
    throw new CustomerNotFoundError(email);
  }

  await prisma.$transaction([
    prisma.emailRecipient.deleteMany({ where: { customerId: customer.id } }),
    prisma.unsubscribe.deleteMany({ where: { customerId: customer.id } }),
    prisma.event.deleteMany({ where: { customerId: customer.id } }),
    prisma.customer.delete({ where: { id: customer.id } }),
  ]);
}

/**
 * Update customer info (fullName, phone, status, note).
 */
export async function updateCustomer(
  email: string,
  data: { fullName?: string; phone?: string; status?: string; note?: string },
): Promise<{ email: string; fullName: string | null; phone: string | null; status: string; note: string | null }> {
  const customer = await prisma.customer.findUnique({
    where: { email },
    select: { id: true },
  });

  if (!customer) {
    throw new CustomerNotFoundError(email);
  }

  // Validate status if provided
  if (data.status !== undefined) {
    const validStatuses = CUSTOMER_STATUSES.map((s) => s.value);
    if (!validStatuses.includes(data.status as CustomerStatusValue)) {
      throw new Error(`Trạng thái không hợp lệ: ${data.status}`);
    }
  }

  const updated = await prisma.customer.update({
    where: { id: customer.id },
    data: {
      fullName: data.fullName !== undefined ? data.fullName : undefined,
      phone: data.phone !== undefined ? data.phone : undefined,
      status: data.status !== undefined ? data.status : undefined,
      note: data.note !== undefined ? data.note : undefined,
    },
    select: { email: true, fullName: true, phone: true, status: true, note: true },
  });

  return updated;
}

/**
 * Get status distribution — count of customers per status.
 */
export async function getStatusDistribution(): Promise<Array<{ status: string; label: string; count: number; color: string; icon: string }>> {
  const rows = await prisma.$queryRaw<Array<{ status: string; cnt: bigint }>>`
    SELECT COALESCE(status, 'new') as status, COUNT(*) AS cnt
    FROM customers
    GROUP BY status
  `;

  return CUSTOMER_STATUSES.map((s) => {
    const row = rows.find((r) => r.status === s.value);
    return {
      status: s.value,
      label: s.label,
      count: Number(row?.cnt ?? 0),
      color: s.color,
      icon: s.icon,
    };
  });
}

/**
 * Top pages report — which pages are visited most.
 */
export async function getTopPages(limit = 10): Promise<Array<{ pageTitle: string; count: number }>> {
  const rows = await prisma.$queryRaw<Array<{ page_title: string; c: bigint }>>`
    SELECT page_title, COUNT(*) AS c
    FROM events
    WHERE page_title IS NOT NULL AND page_title != ''
    GROUP BY page_title
    ORDER BY c DESC
    LIMIT ${limit}
  `;
  return rows.map((r) => ({ pageTitle: r.page_title, count: Number(r.c) }));
}
