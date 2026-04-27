import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: Array<{ date: string; opens: number }>;
}

function formatDate(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' });
}

export function CampaignOpenTimeline({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-5">
        <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
          Lượt mở theo thời gian
        </h3>
        <div className="h-[220px] flex items-center justify-center text-sm text-text-secondary">
          Chưa có dữ liệu
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
        Lượt mở theo thời gian
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
          <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
          <Tooltip
            labelFormatter={(label) => formatDate(String(label))}
            formatter={(value) => [Number(value).toLocaleString(), 'Lượt mở']}
            contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
            labelStyle={{ color: 'var(--color-text-primary)' }}
          />
          <Line type="monotone" dataKey="opens" stroke="#10b981" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
