import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/database';

export async function processUnsubscribe(
  token: string,
): Promise<{ success: boolean; email?: string }> {
  const recipient = await prisma.emailRecipient.findUnique({
    where: { unsubscribeToken: token },
  });
  if (!recipient) {
    return { success: false };
  }

  // Check if already unsubscribed
  const existing = await prisma.unsubscribe.findUnique({
    where: { email: recipient.email },
  });
  if (existing) {
    return { success: true, email: recipient.email };
  }

  await prisma.unsubscribe.create({
    data: {
      customerId: recipient.customerId,
      email: recipient.email,
      token: uuidv4(),
    },
  });

  return { success: true, email: recipient.email };
}
