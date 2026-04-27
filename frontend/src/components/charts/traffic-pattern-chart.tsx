import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: Array<{ hour: number; count: number }>;
  loading: boolean;
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function TrafficPatternChart({ data, loading }: Props) {
  // Fill missing hours with 0
  const full = Array.from({ length: 24 }, (_, h) => {
    const found = data.find((d) => d.hour === h);
    return { hour: h, count: found?.count ?? 0 };
  });

  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
        Lưu lượng theo giờ (7 ngày)
      </h3>
      {loading ? (
        <div className="h-[250px] flex items-center justify-center">
          <div className="skeleton w-full h-full rounded-lg" />
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={full}>
            <defs>
              <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="hour" tickFormatter={formatHour} tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} interval={3} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
            <Tooltip
              labelFormatter={(h) => formatHour(Number(h))}
              formatter={(value) => [Number(value).toLocaleString(), 'Sự kiện']}
              contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
              labelStyle={{ color: 'var(--color-text-primary)' }}
            />
            <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} fill="url(#colorTraffic)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
