import prisma from '../config/database';
import { Prisma } from '@prisma/client';

export async function getCampaignStats(campaignId: number) {
  const [totalSent, totalOpened, totalClicked, totalFailed] = await prisma.$transaction([
    prisma.emailRecipient.count({ where: { campaignId, status: 'sent' } }),
    prisma.emailRecipient.count({ where: { campaignId, openedAt: { not: null } } }),
    prisma.emailRecipient.count({ where: { campaignId, clickCount: { gt: 0 } } }),
    prisma.emailRecipient.count({ where: { campaignId, status: 'failed' } }),
  ]);

  const total = totalSent + totalFailed;
  const openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 10000) / 100 : 0;
  const clickRate = totalSent > 0 ? Math.round((totalClicked / totalSent) * 10000) / 100 : 0;

  const openTimeline = await prisma.$queryRaw<Array<{ date: string; opens: number }>>(
    Prisma.sql`
      SELECT DATE(opened_at) as date, COUNT(*) as opens
      FROM email_recipients
      WHERE campaign_id = ${campaignId} AND opened_at IS NOT NULL
      GROUP BY DATE(opened_at)
      ORDER BY date
    `,
  );

  return {
    summary: { totalSent, totalOpened, totalClicked, totalFailed, total, openRate, clickRate },
    openTimeline: openTimeline.map((r) => ({
      date: String(r.date),
      opens: Number(r.opens),
    })),
  };
}

export async function getCampaignRecipients(
  campaignId: number,
  page = 1,
  limit = 20,
  status?: string,
) {
  const where: Record<string, unknown> = { campaignId };
  if (status === 'opened') where.openedAt = { not: null };
  else if (status === 'clicked') where.clickCount = { gt: 0 };
  else if (status) where.status = status;

  const [recipients, total] = await prisma.$transaction([
    prisma.emailRecipient.findMany({
      where,
      include: { customer: { select: { fullName: true } } },
      orderBy: { sentAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.emailRecipient.count({ where }),
  ]);

  return { recipients, total };
}

/** Get campaigns received by a specific customer (by email) */
export async function getCustomerCampaignHistory(email: string) {
  const recipients = await prisma.emailRecipient.findMany({
    where: { email },
    include: {
      campaign: {
        select: { id: true, name: true, subject: true, status: true, sentAt: true },
      },
    },
    orderBy: { sentAt: 'desc' },
  });

  return recipients.map((r) => ({
    campaignId: r.campaign.id,
    campaignName: r.campaign.name,
    campaignSubject: r.campaign.subject,
    campaignStatus: r.campaign.status,
    sentAt: r.sentAt,
    openedAt: r.openedAt,
    clickCount: r.clickCount,
    status: r.status,
  }));
}
