import { useEffect, useState } from 'react';
import { apiClient } from '../services/api-client';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { StatusDistribution, TopPage, TrendData, Summary } from '../types/api-types';

const PERIODS = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '90 ngày' },
] as const;

export function ReportsPage() {
  const [statusDist, setStatusDist] = useState<StatusDistribution[]>([]);
  const [topPages, setTopPages] = useState<TopPage[]>([]);
  const [trends, setTrends] = useState<TrendData | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiClient.getStatusDistribution(),
      apiClient.getTopPages(10),
      apiClient.getTrends(period),
      apiClient.getSummary(),
    ])
      .then(([statusRes, pagesRes, trendsRes, summaryRes]) => {
        setStatusDist(statusRes.data);
        setTopPages(pagesRes.data);
        setTrends(trendsRes.data);
        setSummary(summaryRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [period]);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-medium text-red-800">Không thể tải báo cáo</p>
        <p className="text-sm text-red-600 mt-0.5">{error}</p>
      </div>
    );
  }

  const totalCustomers = statusDist.reduce((acc, s) => acc + s.count, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Báo cáo</h1>
          <p className="text-sm text-text-secondary mt-1">Phân tích chi tiết hiệu suất hệ thống</p>
        </div>
        <div className="flex items-center gap-1 bg-surface rounded-lg border border-border p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                period === p.value
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-surface rounded-xl border border-border p-5">
              <div className="skeleton h-3 w-24 mb-3" />
              <div className="skeleton h-8 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="Sự kiện trong kỳ"
            value={trends?.comparison?.events?.current ?? 0}
            change={trends?.comparison?.events?.changePercent ?? null}
            color="indigo"
          />
          <KPICard
            label="KH mới trong kỳ"
            value={trends?.comparison?.customers?.current ?? 0}
            change={trends?.comparison?.customers?.changePercent ?? null}
            color="emerald"
          />
          <KPICard
            label="KH hoạt động"
            value={trends?.comparison?.activeCustomers?.current ?? 0}
            change={trends?.comparison?.activeCustomers?.changePercent ?? null}
            color="sky"
          />
          <KPICard
            label="Tổng loại hành động"
            value={Object.keys(summary?.actionsByType ?? {}).length}
            change={null}
            color="amber"
          />
        </div>
      )}

      {/* Row 1: Status Distribution + Top Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Status Distribution */}
        <div className="bg-surface rounded-xl border border-border p-5">
          <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
            Trạng thái khách hàng
          </h3>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center"><div className="skeleton w-full h-full rounded-lg" /></div>
          ) : totalCustomers === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-sm text-text-secondary">Chưa có dữ liệu</div>
          ) : (
            <div>
              {/* Status bars — more useful than donut for manual statuses */}
              <div className="space-y-3">
                {statusDist.map((s) => {
                  const pct = totalCustomers > 0 ? Math.round((s.count / totalCustomers) * 100) : 0;
                  return (
                    <div key={s.status}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{s.icon}</span>
                          <span className="text-sm text-text-primary font-medium">{s.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-text-primary tabular-nums">{s.count}</span>
                          <span className="text-xs text-text-secondary w-10 text-right">{pct}%</span>
                        </div>
                      </div>
                      <div className="h-2.5 bg-surface-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{ width: `${pct}%`, backgroundColor: s.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Total */}
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-sm text-text-secondary font-medium">Tổng khách hàng</span>
                <span className="text-lg font-bold text-text-primary">{totalCustomers.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>

        {/* Top Pages */}
        <div className="bg-surface rounded-xl border border-border p-5">
          <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
            Top trang được truy cập
          </h3>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center"><div className="skeleton w-full h-full rounded-lg" /></div>
          ) : topPages.length === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-sm text-text-secondary">Chưa có dữ liệu</div>
          ) : (
            <div className="space-y-3">
              {topPages.map((p, i) => {
                const maxCount = topPages[0]?.count ?? 1;
                const pct = Math.round((p.count / maxCount) * 100);
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-text-primary truncate max-w-[280px]" title={p.pageTitle}>
                        {p.pageTitle}
                      </span>
                      <span className="text-sm font-semibold text-text-primary tabular-nums shrink-0 ml-3">
                        {p.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 bg-surface-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Action Distribution + Events Over Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Action Distribution */}
        <div className="bg-surface rounded-xl border border-border p-5">
          <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
            Phân bổ hành động
          </h3>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center"><div className="skeleton w-full h-full rounded-lg" /></div>
          ) : !summary || Object.keys(summary.actionsByType).length === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-sm text-text-secondary">Chưa có dữ liệu</div>
          ) : (
            <ActionDistribution data={summary.actionsByType} />
          )}
        </div>

        {/* Growth Trend */}
        <div className="bg-surface rounded-xl border border-border p-5">
          <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-4">
            Xu hướng sự kiện
          </h3>
          {loading ? (
            <div className="h-[300px] flex items-center justify-center"><div className="skeleton w-full h-full rounded-lg" /></div>
          ) : !trends || trends.daily.length === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-sm text-text-secondary">Chưa có dữ liệu</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trends.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => new Date(d).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' })}
                  tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }}
                />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
                <Tooltip
                  labelFormatter={(label: any) => new Date(String(label)).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}
                  formatter={(value: any) => [Number(value).toLocaleString(), 'Sự kiện']}
                  contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
                  labelStyle={{ color: 'var(--color-text-primary)' }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

/** KPI card with change indicator. */
function KPICard({ label, value, change, color }: { label: string; value: number; change: number | null; color: string }) {
  const colorMap: Record<string, string> = {
    indigo: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    sky: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="bg-surface rounded-xl border border-border p-5 hover:shadow-md transition-all duration-200">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">{label}</span>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorMap[color] || colorMap.indigo}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
        </div>
      </div>
      <p className="text-3xl font-bold text-text-primary tracking-tight">
        {value.toLocaleString()}
      </p>
      {change !== null && (
        <div className={`inline-flex items-center gap-0.5 mt-1.5 px-1.5 py-0.5 rounded-md text-xs font-semibold ${
          change >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
        }`}>
          <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none">
            {change >= 0 ? (
              <path d="M6 2L10 7H2L6 2Z" fill="currentColor" />
            ) : (
              <path d="M6 10L2 5H10L6 10Z" fill="currentColor" />
            )}
          </svg>
          {change >= 0 ? '+' : ''}{change}% vs kỳ trước
        </div>
      )}
    </div>
  );
}

/** Donut chart for action distribution. */
function ActionDistribution({ data }: { data: Record<string, number> }) {
  const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899', '#14b8a6'];
  const chartData = Object.entries(data)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const total = chartData.reduce((acc, d) => acc + d.value, 0);

  return (
    <div>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            dataKey="value"
            nameKey="name"
            paddingAngle={2}
            stroke="none"
          >
            {chartData.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: any, name: any) => [
              `${Number(value).toLocaleString()} (${Math.round((Number(value) / total) * 100)}%)`,
              name,
            ]}
            contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)', background: 'var(--color-surface)' }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-2 space-y-1.5">
        {chartData.slice(0, 6).map((item, i) => (
          <div key={item.name} className="flex items-center justify-between px-2 py-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <span className="text-sm text-text-primary truncate max-w-[200px]">{item.name}</span>
            </div>
            <span className="text-xs text-text-secondary">{Math.round((item.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
