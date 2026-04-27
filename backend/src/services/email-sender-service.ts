import nodemailer from 'nodemailer';
import prisma from '../config/database';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const BATCH_SIZE = parseInt(process.env.EMAIL_BATCH_SIZE || '10');
const BATCH_DELAY_MS = 1000;
const APP_URL = () => process.env.APP_URL || 'http://localhost:3001';

function injectTrackingPixel(html: string, recipientId: number): string {
  const pixel = `<img src="${APP_URL()}/api/tracking/pixel/${recipientId}" width="1" height="1" style="display:none" alt="" />`;
  return html.includes('</body>')
    ? html.replace('</body>', `${pixel}</body>`)
    : html + pixel;
}

function rewriteLinks(html: string, recipientId: number): string {
  return html.replace(
    /href="(https?:\/\/[^"]+)"/g,
    (_match, url: string) => {
      const encoded = encodeURIComponent(url);
      return `href="${APP_URL()}/api/tracking/click/${recipientId}?url=${encoded}"`;
    },
  );
}

function injectUnsubscribeLink(html: string, token: string): string {
  const link = `<p style="text-align:center;font-size:12px;color:#999;margin-top:20px;"><a href="${APP_URL()}/api/unsubscribe/${token}">Unsubscribe</a></p>`;
  return html.includes('</body>')
    ? html.replace('</body>', `${link}</body>`)
    : html + link;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendBatch(
  campaignId: number,
  subject: string,
  htmlContent: string,
): Promise<void> {
  if (!process.env.SMTP_HOST) {
    throw new Error('SMTP not configured: SMTP_HOST environment variable is missing');
  }

  const recipients = await prisma.emailRecipient.findMany({
    where: { campaignId, status: 'pending' },
    include: { campaign: true },
  });

  // Filter out unsubscribed emails
  const unsubscribedEmails = await prisma.unsubscribe.findMany({
    select: { email: true },
  });
  const unsubscribedSet = new Set(unsubscribedEmails.map((u: { email: string }) => u.email));

  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@example.com';

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batch = recipients.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (recipient) => {
        if (unsubscribedSet.has(recipient.email)) {
          await prisma.emailRecipient.update({
            where: { id: recipient.id },
            data: { status: 'skipped' },
          });
          return;
        }

        try {
          let personalizedHtml = htmlContent;
          personalizedHtml = rewriteLinks(personalizedHtml, recipient.id);
          personalizedHtml = injectTrackingPixel(personalizedHtml, recipient.id);
          personalizedHtml = injectUnsubscribeLink(personalizedHtml, recipient.unsubscribeToken);

          await transporter.sendMail({
            from: fromAddress,
            to: recipient.email,
            subject,
            html: personalizedHtml,
          });

          await prisma.emailRecipient.update({
            where: { id: recipient.id },
            data: { status: 'sent', sentAt: new Date() },
          });
        } catch (err) {
          console.error(`Failed to send to ${recipient.email}:`, err);
          await prisma.emailRecipient.update({
            where: { id: recipient.id },
            data: { status: 'failed' },
          });
        }
      }),
    );

    // Rate limiting delay between batches
    if (i + BATCH_SIZE < recipients.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }
}
