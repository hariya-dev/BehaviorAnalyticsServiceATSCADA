import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/database';
import { sendBatch } from './email-sender-service';
import {
  CreateCampaignBody,
  UpdateCampaignBody,
  AddRecipientsBody,
} from '../types/campaign-types';

export async function createCampaign(body: CreateCampaignBody) {
  return prisma.emailCampaign.create({
    data: {
      name: body.name,
      subject: body.subject,
      htmlContent: body.htmlContent,
      templateId: body.templateId ?? null,
    },
  });
}

export async function updateCampaign(id: number, body: UpdateCampaignBody) {
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) throw new NotFoundError('Campaign not found');
  if (campaign.status !== 'draft') {
    throw new ConflictError('Only draft campaigns can be updated');
  }

  return prisma.emailCampaign.update({
    where: { id },
    data: {
      name: body.name,
      subject: body.subject,
      htmlContent: body.htmlContent,
      templateId: body.templateId !== undefined ? body.templateId : undefined,
    },
  });
}

export async function deleteCampaign(id: number) {
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) throw new NotFoundError('Campaign not found');
  if (campaign.status === 'sending') {
    throw new ConflictError('Cannot delete a campaign that is currently sending');
  }

  await prisma.emailRecipient.deleteMany({ where: { campaignId: id } });
  return prisma.emailCampaign.delete({ where: { id } });
}

export async function getCampaign(id: number) {
  const campaign = await prisma.emailCampaign.findUnique({
    where: { id },
    include: { template: true },
  });
  if (!campaign) throw new NotFoundError('Campaign not found');

  const stats = await prisma.emailRecipient.groupBy({
    by: ['status'],
    where: { campaignId: id },
    _count: { id: true },
  });

  return { ...campaign, recipientStats: stats };
}

export async function listCampaigns(page: number, limit: number) {
  const skip = (page - 1) * limit;
  const [campaigns, total] = await prisma.$transaction([
    prisma.emailCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        _count: { select: { recipients: true } },
      },
    }),
    prisma.emailCampaign.count(),
  ]);

  return { campaigns, total };
}

export async function addRecipients(campaignId: number, body: AddRecipientsBody) {
  const campaign = await prisma.emailCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new NotFoundError('Campaign not found');
  if (campaign.status !== 'draft') {
    throw new ConflictError('Cannot add recipients to a non-draft campaign');
  }

  let customers: Array<{ id: number; email: string }>;

  if (body.mode === 'all') {
    customers = await prisma.customer.findMany({
      select: { id: true, email: true },
    });
  } else if (body.mode === 'manual' && body.customerIds) {
    customers = await prisma.customer.findMany({
      where: { id: { in: body.customerIds } },
      select: { id: true, email: true },
    });
  } else if (body.mode === 'filtered' && body.filters) {
    const where: Record<string, any> = {};
    if (body.filters.email) where.email = { contains: body.filters.email };
    if (body.filters.name) where.fullName = { contains: body.filters.name };
    if (body.filters.dateFrom || body.filters.dateTo) {
      where.createdAt = {};
      if (body.filters.dateFrom) where.createdAt.gte = new Date(body.filters.dateFrom);
      if (body.filters.dateTo) where.createdAt.lte = new Date(body.filters.dateTo);
    }
    customers = await prisma.customer.findMany({
      where,
      select: { id: true, email: true },
    });
  } else {
    customers = [];
  }

  // Get existing recipients to avoid duplicates
  const existing = await prisma.emailRecipient.findMany({
    where: { campaignId },
    select: { customerId: true },
  });
  const existingIds = new Set(existing.map((r: { customerId: number }) => r.customerId));
  const newCustomers = customers.filter((c) => !existingIds.has(c.id));

  if (newCustomers.length === 0) {
    return { added: 0 };
  }

  await prisma.emailRecipient.createMany({
    data: newCustomers.map((c) => ({
      campaignId,
      customerId: c.id,
      email: c.email,
      unsubscribeToken: uuidv4(),
    })),
  });

  await prisma.emailCampaign.update({
    where: { id: campaignId },
    data: { totalRecipients: { increment: newCustomers.length } },
  });

  return { added: newCustomers.length };
}

export async function sendCampaign(id: number) {
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) throw new NotFoundError('Campaign not found');
  if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
    throw new ConflictError(`Cannot send campaign with status "${campaign.status}"`);
  }

  const recipientCount = await prisma.emailRecipient.count({
    where: { campaignId: id },
  });
  if (recipientCount === 0) {
    throw new ConflictError('Campaign has no recipients');
  }

  await prisma.emailCampaign.update({
    where: { id },
    data: { status: 'sending' },
  });

  try {
    await sendBatch(id, campaign.subject, campaign.htmlContent);
    await prisma.emailCampaign.update({
      where: { id },
      data: { status: 'sent', sentAt: new Date() },
    });
  } catch (err) {
    await prisma.emailCampaign.update({
      where: { id },
      data: { status: 'failed' },
    });
    throw err;
  }
}

export async function resendCampaign(id: number) {
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) throw new NotFoundError('Campaign not found');
  if (campaign.status !== 'sent' && campaign.status !== 'failed') {
    throw new ConflictError('Only sent or failed campaigns can be resent');
  }

  // Reset failed/skipped recipients to pending
  await prisma.emailRecipient.updateMany({
    where: {
      campaignId: id,
      status: { in: ['failed', 'skipped', 'pending'] },
    },
    data: { status: 'pending', sentAt: null },
  });

  const pendingCount = await prisma.emailRecipient.count({
    where: { campaignId: id, status: 'pending' },
  });

  if (pendingCount === 0) {
    throw new ConflictError('No recipients to resend to (all already sent)');
  }

  await prisma.emailCampaign.update({
    where: { id },
    data: { status: 'sending' },
  });

  try {
    await sendBatch(id, campaign.subject, campaign.htmlContent);
    await prisma.emailCampaign.update({
      where: { id },
      data: { status: 'sent', sentAt: new Date() },
    });
  } catch (err) {
    await prisma.emailCampaign.update({
      where: { id },
      data: { status: 'failed' },
    });
    throw err;
  }

  return { resent: pendingCount };
}

export async function scheduleCampaign(id: number, scheduledAt: string) {
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) throw new NotFoundError('Campaign not found');
  if (campaign.status !== 'draft') {
    throw new ConflictError('Only draft campaigns can be scheduled');
  }

  const date = new Date(scheduledAt);
  if (date <= new Date()) {
    throw new ValidationError('Scheduled time must be in the future');
  }

  return prisma.emailCampaign.update({
    where: { id },
    data: { status: 'scheduled', scheduledAt: date },
  });
}

// Custom error classes
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
