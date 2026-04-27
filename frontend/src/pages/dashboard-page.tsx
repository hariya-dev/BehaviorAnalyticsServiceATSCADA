import { useEffect, useState } from 'react';
import { apiClient } from '../services/api-client';
import { SummaryCards } from '../components/summary-cards';
import { EventTrendChart } from '../components/charts/event-trend-chart';
import { ActionComparisonChart } from '../components/charts/action-comparison-chart';
import { TrafficPatternChart } from '../components/charts/traffic-pattern-chart';
import { RealtimeEventFeed } from '../components/realtime-event-feed';
import type { Summary, TrendData } from '../types/api-types';

const PERIODS = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '90 ngày' },
] as const;

export function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trends, setTrends] = useState<TrendData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30d');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiClient.getSummary(),
      apiClient.getTrends(period),
    ])
      .then(([summaryRes, trendsRes]) => {
        setSummary(summaryRes.data);
        setTrends(trendsRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [period]);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <div>
            <p className="text-sm font-medium text-red-800">Không thể tải dữ liệu tổng quan</p>
            <p className="text-sm text-red-600 mt-0.5">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Tổng quan</h1>
          <p className="text-sm text-text-secondary mt-1">Phân tích hành vi khách hàng</p>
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

      {/* Stat Cards */}
      <SummaryCards summary={summary} trends={trends} loading={loading} />

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EventTrendChart data={trends?.daily ?? []} loading={loading} />
        <ActionComparisonChart data={summary?.actionsByType ?? {}} loading={loading} />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TrafficPatternChart data={trends?.hourly ?? []} loading={loading} />
        <RealtimeEventFeed />
      </div>
    </div>
  );
}
