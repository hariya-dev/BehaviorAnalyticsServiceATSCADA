import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const ACTION_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e'];

interface Props {
  data: Record<string, number>;
  loading: boolean;
}

export function ActionComparisonChart({ data, loading }: Props) {
  const chartData = Object.entries(data)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
        Top hành động
      </h3>
      {loading ? (
        <div className="h-[250px] flex items-center justify-center">
          <div className="skeleton w-full h-full rounded-lg" />
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[250px] flex items-center justify-center text-sm text-text-secondary">
          Chưa có dữ liệu
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} width={100} />
            <Tooltip
              formatter={(value) => [Number(value).toLocaleString(), 'Số lượt']}
              contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
              labelStyle={{ color: 'var(--color-text-primary)' }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
              {chartData.map((_, i) => (
                <Cell key={i} fill={ACTION_COLORS[i % ACTION_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
