export type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';

export interface Campaign {
  id: number;
  name: string;
  subject: string;
  htmlContent: string;
  templateId: number | null;
  status: CampaignStatus;
  scheduledAt: string | null;
  sentAt: string | null;
  totalRecipients: number;
  createdAt: string;
  sentCount?: number;
  openCount?: number;
  clickCount?: number;
}

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  htmlContent: string;
  createdAt: string;
}

export interface CampaignCreatePayload {
  name: string;
  subject: string;
  htmlContent: string;
  templateId?: number | null;
}

export interface RecipientPayload {
  mode: 'all' | 'filtered' | 'manual';
  customerIds?: number[];
  filters?: Record<string, string>;
}

export interface CampaignStatsSummary {
  totalSent: number;
  totalOpened: number;
  totalClicked: number;
  totalFailed: number;
  total: number;
  openRate: number;
  clickRate: number;
}

export interface CampaignStats {
  summary: CampaignStatsSummary;
  openTimeline: Array<{ date: string; opens: number }>;
}

export interface RecipientWithStats {
  id: number;
  email: string;
  status: string;
  sentAt: string | null;
  openedAt: string | null;
  clickCount: number;
  customer: { fullName: string | null };
}

export interface CustomerCampaignHistoryItem {
  campaignId: number;
  campaignName: string;
  campaignSubject: string;
  campaignStatus: string;
  sentAt: string | null;
  openedAt: string | null;
  clickCount: number;
  status: string;
}
