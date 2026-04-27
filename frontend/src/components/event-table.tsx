import type { EventItem } from '../types/api-types';

interface Props {
  events: EventItem[];
  loading: boolean;
}

export function EventTable({ events, loading }: Props) {
  if (loading) return null;

  if (events.length === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-12 text-center">
        <svg className="w-12 h-12 mx-auto mb-3 text-text-secondary/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
        <p className="text-sm text-text-secondary">Chưa có sự kiện nào được ghi nhận</p>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              {['Thời gian', 'Khách hàng', 'Hành động', 'URL Click', 'Tiêu đề trang', 'IP'].map((h) => (
                <th
                  key={h}
                  className="text-left px-5 py-3.5 text-[11px] font-semibold text-text-secondary uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {events.map((e) => (
              <tr key={e.id} className="hover:bg-surface-secondary/60 transition-colors duration-100">
                <td className="px-5 py-3.5 text-sm text-text-secondary whitespace-nowrap">
                  {formatTime(e.createdAt)}
                </td>
                <td className="px-5 py-3.5">
                  <div>
                    <span className="text-sm font-medium text-primary-600">{e.customer?.email}</span>
                    {e.customer?.fullName && (
                      <p className="text-xs text-text-secondary mt-0.5">{e.customer.fullName}</p>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700">
                    {e.action}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-sm text-text-secondary max-w-[200px] truncate">
                  {e.clickUrl ? (
                    <a href={e.clickUrl} target="_blank" rel="noopener noreferrer"
                       className="text-primary-600 hover:underline truncate block">
                      {e.clickUrl}
                    </a>
                  ) : (
                    <span className="text-text-secondary/50">&mdash;</span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-sm text-text-secondary max-w-[200px] truncate">
                  {e.pageTitle || <span className="text-text-secondary/50">&mdash;</span>}
                </td>
                <td className="px-5 py-3.5 text-xs text-text-secondary font-mono whitespace-nowrap">
                  {e.ipAddress || <span className="text-text-secondary/50">&mdash;</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();

  if (diff < 60_000) return 'Vừa xong';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} phút trước`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} giờ trước`;

  return d.toLocaleDateString('vi-VN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
