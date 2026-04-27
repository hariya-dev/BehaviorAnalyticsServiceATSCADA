import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: Array<{ date: string; count: number }>;
  loading: boolean;
}

function formatDate(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' });
}

export function EventTrendChart({ data, loading }: Props) {
  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
        Sự kiện theo ngày
      </h3>
      {loading ? (
        <div className="h-[250px] flex items-center justify-center">
          <div className="skeleton w-full h-full rounded-lg" />
        </div>
      ) : data.length === 0 ? (
        <div className="h-[250px] flex items-center justify-center text-sm text-text-secondary">
          Chưa có dữ liệu
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
            <Tooltip
              labelFormatter={(label) => formatDate(String(label))}
              formatter={(value) => [Number(value).toLocaleString(), 'Sự kiện']}
              contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
              labelStyle={{ color: 'var(--color-text-primary)' }}
            />
            <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
