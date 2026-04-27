import { useEffect, useState } from 'react';
import { apiClient } from '../../services/api-client';
import { Pagination } from '../pagination';
import { TableSkeleton } from '../loading-skeleton';
import type { RecipientWithStats } from '../../types/campaign-types';

interface Props {
  campaignId: number;
}

const STATUS_CONFIG: Record<string, { label: string; classes: string; icon: string }> = {
  pending: { label: 'Chờ gửi', classes: 'bg-slate-100 text-slate-600', icon: '⏳' },
  sent: { label: 'Đã gửi', classes: 'bg-emerald-100 text-emerald-700', icon: '✅' },
  failed: { label: 'Thất bại', classes: 'bg-red-100 text-red-700', icon: '❌' },
  skipped: { label: 'Bỏ qua', classes: 'bg-amber-100 text-amber-700', icon: '⏭️' },
};

export function CampaignRecipientTable({ campaignId }: Props) {
  const [recipients, setRecipients] = useState<RecipientWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const limit = 20;

  useEffect(() => {
    setLoading(true);
    apiClient.getCampaignRecipients(campaignId, page, limit, statusFilter || undefined)
      .then((res) => { setRecipients(res.data); setTotal(res.meta.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [campaignId, page, statusFilter]);

  return (
    <div className="bg-surface rounded-xl border border-border shadow-sm">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Danh sách người nhận</h3>
          <p className="text-xs text-text-secondary mt-0.5">{total} người nhận</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-text-primary text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="sent">✅ Đã gửi</option>
          <option value="failed">❌ Thất bại</option>
          <option value="skipped">⏭️ Bỏ qua</option>
          <option value="pending">⏳ Chờ gửi</option>
        </select>
      </div>

      {loading ? <TableSkeleton rows={5} /> : recipients.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-text-secondary">Không có người nhận nào</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-secondary/50">
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-text-secondary uppercase w-8">#</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-text-secondary uppercase">Email</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-text-secondary uppercase">Tên</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-text-secondary uppercase">Trạng thái</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-text-secondary uppercase">Thời gian gửi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {recipients.map((r, idx) => {
                const sc = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
                return (
                  <tr key={r.id} className="hover:bg-surface-secondary/50 transition-colors">
                    <td className="px-5 py-3 text-text-secondary text-xs">{(page - 1) * limit + idx + 1}</td>
                    <td className="px-4 py-3">
                      <span className="text-text-primary font-medium">{r.email}</span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{r.customer?.fullName || '--'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${sc.classes}`}>
                        <span>{sc.icon}</span>
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary text-xs">
                      {r.sentAt ? new Date(r.sentAt).toLocaleString('vi-VN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '--'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="px-5 pb-4">
        <Pagination page={page} total={total} limit={limit} onChange={setPage} />
      </div>
    </div>
  );
}
