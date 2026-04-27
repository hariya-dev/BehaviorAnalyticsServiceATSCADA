import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import type { CustomerCampaignHistoryItem } from '../types/campaign-types';

const RECIPIENT_STATUS: Record<string, { label: string; classes: string }> = {
  pending: { label: 'Chờ gửi', classes: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
  sent: { label: 'Đã gửi', classes: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  failed: { label: 'Thất bại', classes: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  skipped: { label: 'Bỏ qua', classes: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
};

/** Shows email campaigns received by a specific customer */
export function CustomerCampaignHistory({ email }: { email: string }) {
  const [history, setHistory] = useState<CustomerCampaignHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!email) return;
    setLoading(true);
    apiClient.getCustomerCampaignHistory(email)
      .then((res) => setHistory(res.data))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [email]);

  if (loading) {
    return (
      <div className="bg-surface rounded-xl border border-border p-6 shadow-sm animate-pulse">
        <div className="h-5 bg-surface-secondary rounded w-48 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-surface-secondary rounded" />)}
        </div>
      </div>
    );
  }

  if (history.length === 0) return null;

  return (
    <div className="bg-surface rounded-xl border border-border overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-border">
        <h3 className="text-base font-semibold text-text-primary">Chiến dịch Email đã nhận</h3>
        <p className="text-xs text-text-secondary mt-0.5">{history.length} chiến dịch</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-secondary">
              <th className="text-left px-6 py-2.5 text-text-secondary font-medium">Chiến dịch</th>
              <th className="text-left px-4 py-2.5 text-text-secondary font-medium">Trạng thái gửi</th>
              <th className="text-left px-4 py-2.5 text-text-secondary font-medium">Ngày gửi</th>
              <th className="text-left px-4 py-2.5 text-text-secondary font-medium">Đã mở</th>
              <th className="text-right px-6 py-2.5 text-text-secondary font-medium">Lượt click</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item) => (
              <tr key={item.campaignId} className="border-b border-border/50 hover:bg-surface-secondary/50 transition-colors">
                <td className="px-6 py-3">
                  <Link to={`/campaigns/${item.campaignId}`} className="font-medium text-text-primary hover:text-primary-600 hover:underline transition-colors">
                    {item.campaignName}
                  </Link>
                  <p className="text-xs text-text-secondary mt-0.5 truncate max-w-xs">{item.campaignSubject}</p>
                </td>
                <td className="px-4 py-3">
                  {(() => {
                    const cfg = RECIPIENT_STATUS[item.status] ?? RECIPIENT_STATUS.pending;
                    return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.classes}`}>{cfg.label}</span>;
                  })()}
                </td>
                <td className="px-4 py-3 text-text-secondary">
                  {item.sentAt ? new Date(item.sentAt).toLocaleDateString('vi-VN') : '--'}
                </td>
                <td className="px-4 py-3">
                  {item.openedAt
                    ? <span className="text-emerald-600 font-medium">{new Date(item.openedAt).toLocaleDateString('vi-VN')}</span>
                    : <span className="text-text-secondary">--</span>}
                </td>
                <td className="px-6 py-3 text-right">
                  {item.clickCount > 0
                    ? <span className="text-primary-600 font-medium">{item.clickCount}</span>
                    : <span className="text-text-secondary">0</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
