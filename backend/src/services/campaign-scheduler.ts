import * as cron from 'node-cron';
import prisma from '../config/database';
import { sendCampaign } from './campaign-service';

let scheduledTask: ReturnType<typeof cron.schedule> | null = null;

async function checkScheduledCampaigns(): Promise<void> {
  const now = new Date();
  const campaigns = await prisma.emailCampaign.findMany({
    where: {
      status: 'scheduled',
      scheduledAt: { lte: now },
    },
  });

  for (const campaign of campaigns) {
    try {
      console.log(`Sending scheduled campaign #${campaign.id}: ${campaign.name}`);
      await sendCampaign(campaign.id);
    } catch (err) {
      console.error(`Failed to send scheduled campaign #${campaign.id}:`, err);
    }
  }
}

export function startScheduler(): void {
  if (scheduledTask) return;
  scheduledTask = cron.schedule('* * * * *', () => {
    checkScheduledCampaigns().catch((err) => {
      console.error('Campaign scheduler error:', err);
    });
  });
  console.log('Campaign scheduler started (checking every 60s)');
}

export function stopScheduler(): void {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('Campaign scheduler stopped');
  }
}
