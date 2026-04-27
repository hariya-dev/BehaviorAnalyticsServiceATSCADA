import type { CampaignStatus } from '../../types/campaign-types';

const STATUS_CONFIG: Record<CampaignStatus, { label: string; classes: string }> = {
  draft: { label: 'Nháp', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
  scheduled: { label: 'Đã lên lịch', classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  sending: { label: 'Đang gửi', classes: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  sent: { label: 'Đã gửi', classes: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  failed: { label: 'Thất bại', classes: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
};

interface Props {
  status: CampaignStatus;
}

export function CampaignStatusBadge({ status }: Props) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.classes}`}>
      {config.label}
    </span>
  );
}
