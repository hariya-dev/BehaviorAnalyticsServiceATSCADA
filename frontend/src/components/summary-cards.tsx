import type { Summary, TrendData, PeriodComparison } from '../types/api-types';

interface Props {
  summary: Summary | null;
  trends: TrendData | null;
  loading: boolean;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  iconBg: string;
  comparison?: PeriodComparison;
}

function ChangeIndicator({ comparison }: { comparison?: PeriodComparison }) {
  if (!comparison || comparison.changePercent === null) return null;
  const isUp = comparison.changePercent >= 0;
  return (
    <div className={`inline-flex items-center gap-0.5 mt-1.5 px-1.5 py-0.5 rounded-md text-xs font-semibold ${
      isUp ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
    }`}>
      <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none">
        {isUp ? (
          <path d="M6 2L10 7H2L6 2Z" fill="currentColor" />
        ) : (
          <path d="M6 10L2 5H10L6 10Z" fill="currentColor" />
        )}
      </svg>
      {isUp ? '+' : ''}{comparison.changePercent}%
    </div>
  );
}

function StatCard({ label, value, icon, iconBg, comparison }: StatCardProps) {
  return (
    <div className="bg-surface rounded-xl border border-border p-5 hover:shadow-md transition-all duration-200">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">{label}</span>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${iconBg}`}>
          {icon}
        </div>
      </div>
      <p className="text-3xl font-bold text-text-primary tracking-tight">
        {value.toLocaleString()}
      </p>
      <ChangeIndicator comparison={comparison} />
    </div>
  );
}

export function SummaryCards({ summary, trends, loading }: Props) {
  if (loading || !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-surface rounded-xl border border-border p-5">
            <div className="skeleton h-3 w-24 mb-3" />
            <div className="skeleton h-8 w-20" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Tổng sự kiện" value={summary.totalEvents} iconBg="bg-primary-50 text-primary-600"
        comparison={trends?.comparison?.events}
        icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" /></svg>}
      />
      <StatCard label="Khách hàng" value={summary.totalCustomers} iconBg="bg-emerald-50 text-emerald-600"
        comparison={trends?.comparison?.customers}
        icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>}
      />
      <StatCard label="Hôm nay" value={trends?.todayEvents ?? 0} iconBg="bg-amber-50 text-amber-600"
        icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
      />
      <StatCard label="KH hoạt động" value={trends?.comparison?.activeCustomers?.current ?? 0} iconBg="bg-sky-50 text-sky-600"
        comparison={trends?.comparison?.activeCustomers}
        icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z" /></svg>}
      />
    </div>
  );
}
