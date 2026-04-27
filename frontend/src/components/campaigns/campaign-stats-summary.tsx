import type { CampaignStatsSummary } from '../../types/campaign-types';

interface Props {
  stats: CampaignStatsSummary;
}

export function CampaignStatsSummaryCards({ stats }: Props) {
  const cards = [
    { label: 'Đã gửi', value: String(stats.totalSent), color: 'text-blue-600' },
    { label: 'Đã mở', value: String(stats.totalOpened), color: 'text-emerald-600' },
    { label: 'Đã nhấp', value: String(stats.totalClicked), color: 'text-violet-600' },
    { label: 'Thất bại', value: String(stats.totalFailed), color: 'text-red-500' },
    { label: 'Tỷ lệ mở', value: `${stats.openRate}%`, color: 'text-emerald-600' },
    { label: 'Tỷ lệ nhấp', value: `${stats.clickRate}%`, color: 'text-violet-600' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-surface rounded-xl border border-border p-4 shadow-sm">
          <p className="text-xs font-medium text-text-secondary mb-1">{card.label}</p>
          <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
