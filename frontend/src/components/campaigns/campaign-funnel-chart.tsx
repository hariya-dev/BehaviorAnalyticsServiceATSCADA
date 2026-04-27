import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { CampaignStatsSummary } from '../../types/campaign-types';

interface Props {
  stats: CampaignStatsSummary;
}

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6'];

export function CampaignFunnelChart({ stats }: Props) {
  const data = [
    { name: 'Đã gửi', value: stats.totalSent },
    { name: 'Đã mở', value: stats.totalOpened },
    { name: 'Đã nhấp', value: stats.totalClicked },
  ];

  if (stats.totalSent === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-5">
        <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
          Phễu chuyển đổi
        </h3>
        <div className="h-[220px] flex items-center justify-center text-sm text-text-secondary">
          Chưa có dữ liệu gửi
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
        Phễu chuyển đổi
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
          <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} width={70} />
          <Tooltip
            formatter={(value) => [Number(value).toLocaleString(), 'Người nhận']}
            contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
            labelStyle={{ color: 'var(--color-text-primary)' }}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={32}>
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
