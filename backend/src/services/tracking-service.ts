import prisma from '../config/database';

// 1x1 transparent GIF (43 bytes)
const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
);

export function getTrackingPixelBuffer(): Buffer {
  return TRANSPARENT_GIF;
}

export async function recordOpen(recipientId: number): Promise<boolean> {
  const recipient = await prisma.emailRecipient.findUnique({
    where: { id: recipientId },
  });
  if (!recipient) return false;

  // Only record first open
  if (!recipient.openedAt) {
    await prisma.emailRecipient.update({
      where: { id: recipientId },
      data: { openedAt: new Date() },
    });
  }
  return true;
}

export async function recordClick(recipientId: number): Promise<boolean> {
  const recipient = await prisma.emailRecipient.findUnique({
    where: { id: recipientId },
  });
  if (!recipient) return false;

  await prisma.emailRecipient.update({
    where: { id: recipientId },
    data: { clickCount: { increment: 1 } },
  });
  return true;
}
