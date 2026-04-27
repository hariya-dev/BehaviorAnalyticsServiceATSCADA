import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import { useToast } from '../components/toast-notification';
import { Pagination } from '../components/pagination';
import { TableSkeleton } from '../components/loading-skeleton';
import { CampaignStatusBadge } from '../components/campaigns/campaign-status-badge';
import { ConfirmDialog } from '../components/confirm-dialog';
import type { Campaign, CampaignStatus } from '../types/campaign-types';

export function CampaignListPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<CampaignStatus | ''>('');
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const limit = 20;

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.getCampaigns(page, limit);
      setCampaigns(res.data);
      setTotal(res.meta.total);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Lỗi tải chiến dịch', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.deleteCampaign(deleteTarget);
      addToast('Đã xóa chiến dịch', 'success');
      setDeleteTarget(null);
      load();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Lỗi xóa', 'error');
      setDeleteTarget(null);
    }
  };

  const filtered = statusFilter ? campaigns.filter((c) => c.status === statusFilter) : campaigns;

  const openRate = (c: Campaign) => {
    if (!c.sentCount || c.sentCount === 0) return '--';
    return `${Math.round(((c.openCount ?? 0) / c.sentCount) * 100)}%`;
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Chiến dịch Email</h1>
        <button onClick={() => navigate('/campaigns/new')} className="px-4 py-2.5 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors">
          + Tạo chiến dịch mới
        </button>
      </div>

      <div className="mb-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as CampaignStatus | '')}
          className="px-3 py-2 rounded-lg border border-border bg-surface text-text-primary text-sm"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="draft">Nháp</option>
          <option value="scheduled">Đã lên lịch</option>
          <option value="sending">Đang gửi</option>
          <option value="sent">Đã gửi</option>
          <option value="failed">Thất bại</option>
        </select>
      </div>

      {loading ? <TableSkeleton rows={5} /> : (
        <CampaignTable campaigns={filtered} onEdit={(id) => navigate(`/campaigns/${id}/edit`)} onDelete={(id) => setDeleteTarget(id)} openRate={openRate} />
      )}

      <Pagination page={page} total={total} limit={limit} onChange={setPage} />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xóa chiến dịch"
        message="Bạn chắc chắn muốn xóa chiến dịch này? Hành động này không thể hoàn tác."
        confirmLabel="Xóa"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function CampaignTable({ campaigns, onEdit, onDelete, openRate }: {
  campaigns: Campaign[]; onEdit: (id: number) => void; onDelete: (id: number) => void; openRate: (c: Campaign) => string;
}) {
  if (campaigns.length === 0) {
    return <div className="text-center py-12 text-text-secondary text-sm">Chưa có chiến dịch nào</div>;
  }

  return (
    <div className="bg-surface rounded-xl border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-secondary">
              <th className="text-left px-6 py-3 text-text-secondary font-medium">Tên</th>
              <th className="text-left px-4 py-3 text-text-secondary font-medium">Trạng thái</th>
              <th className="text-right px-4 py-3 text-text-secondary font-medium">Người nhận</th>
              <th className="text-right px-4 py-3 text-text-secondary font-medium">Tỷ lệ mở</th>
              <th className="text-left px-4 py-3 text-text-secondary font-medium">Ngày tạo</th>
              <th className="text-right px-6 py-3 text-text-secondary font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((c) => (
              <tr key={c.id} className="border-b border-border/50 hover:bg-surface-secondary/50 transition-colors">
                <td className="px-6 py-3.5 font-medium text-text-primary">
                  <Link to={`/campaigns/${c.id}`} className="hover:text-primary-600 hover:underline transition-colors">
                    {c.name}
                  </Link>
                </td>
                <td className="px-4 py-3.5"><CampaignStatusBadge status={c.status} /></td>
                <td className="px-4 py-3.5 text-right text-text-secondary">{c.totalRecipients}</td>
                <td className="px-4 py-3.5 text-right text-text-secondary">{openRate(c)}</td>
                <td className="px-4 py-3.5 text-text-secondary">{new Date(c.createdAt).toLocaleDateString('vi-VN')}</td>
                <td className="px-6 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {c.status === 'draft' && (
                      <>
                        <button onClick={() => onEdit(c.id)} className="text-primary-600 hover:underline text-xs">Sửa</button>
                        <button onClick={() => onDelete(c.id)} className="text-red-500 hover:underline text-xs">Xóa</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
