export interface CreateCampaignBody {
  name: string;
  subject: string;
  htmlContent: string;
  templateId?: number;
}

export interface UpdateCampaignBody {
  name?: string;
  subject?: string;
  htmlContent?: string;
  templateId?: number | null;
}

export interface AddRecipientsBody {
  mode: 'all' | 'filtered' | 'manual';
  customerIds?: number[];
  filters?: {
    email?: string;
    name?: string;
    dateFrom?: string;
    dateTo?: string;
  };
}

export interface ScheduleCampaignBody {
  scheduledAt: string;
}

export interface CreateTemplateBody {
  name: string;
  subject: string;
  htmlContent: string;
}

export interface UpdateTemplateBody {
  name?: string;
  subject?: string;
  htmlContent?: string;
}
