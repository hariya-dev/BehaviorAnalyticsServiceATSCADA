import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import { CustomerProfileCard } from '../components/customer-profile-card';
import { CustomerEventTimeline } from '../components/customer-event-timeline';
import { CustomerCampaignHistory } from '../components/customer-campaign-history';
import { CardSkeleton, TableSkeleton } from '../components/loading-skeleton';
import { ConfirmDialog } from '../components/confirm-dialog';
import { useToast } from '../components/toast-notification';
import type { CustomerDetail, CustomerStatus } from '../types/api-types';

export function CustomerDetailPage() {
  const { email: rawEmail } = useParams<{ email: string }>();
  const email = decodeURIComponent(rawEmail || '');
  const navigate = useNavigate();

  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const limit = 20;

  // Delete state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit state
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStatus, setEditStatus] = useState('new');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [statuses, setStatuses] = useState<CustomerStatus[]>([]);

  const { addToast } = useToast();

  const fetchDetail = () => {
    if (!email) return;
    setLoading(true);
    apiClient.getCustomerDetail(email, page, limit)
      .then((res) => {
        setDetail(res.data);
        setError(null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchDetail(); }, [email, page]);
  useEffect(() => { apiClient.getStatuses().then((r) => setStatuses(r.data)).catch(() => {}); }, []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await apiClient.deleteCustomer(email);
      addToast(`Đã xoá khách hàng ${email}`, 'success');
      setShowDeleteDialog(false);
      navigate('/customers');
    } catch (err: any) {
      addToast(err.message || 'Không thể xoá khách hàng', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openEditDialog = () => {
    setEditName(detail?.customer.fullName || '');
    setEditPhone(detail?.customer.phone || '');
    setEditStatus(detail?.customer.status || 'new');
    setEditNote(detail?.customer.note || '');
    setShowEditDialog(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.updateCustomer(email, {
        fullName: editName || undefined,
        phone: editPhone || undefined,
        status: editStatus,
        note: editNote || undefined,
      });
      addToast('Đã cập nhật thông tin khách hàng', 'success');
      setShowEditDialog(false);
      fetchDetail(); // reload
    } catch (err: any) {
      addToast(err.message || 'Không thể cập nhật', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-sm font-medium text-red-800 mb-2">
          {error.includes('404') ? 'Không tìm thấy khách hàng' : 'Không thể tải thông tin khách hàng'}
        </p>
        <p className="text-sm text-red-600 mb-4">{email}</p>
        <Link to="/customers" className="text-sm text-primary-600 hover:underline">
          Quay lại danh sách khách hàng
        </Link>
      </div>
    );
  }

  if (loading && !detail) {
    return (
      <div>
        <div className="mb-6"><CardSkeleton /></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (!detail) return null;

  const { customer, stats, events } = detail;

  return (
    <div>
      {/* Profile Card + Action buttons */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CustomerProfileCard
              email={customer.email}
              fullName={customer.fullName}
              phone={customer.phone}
              createdAt={customer.createdAt}
            />
            {/* Status badge */}
            {(() => {
              const st = statuses.find((s) => s.value === customer.status);
              return st ? (
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium" style={{ backgroundColor: st.color + '18', color: st.color }}>
                  <span>{st.icon}</span>
                  <span>{st.label}</span>
                </div>
              ) : null;
            })()}
            {customer.note && (
              <p className="mt-2 text-sm text-text-secondary italic">📝 {customer.note}</p>
            )}
          </div>
          <div className="shrink-0 flex flex-col gap-2">
            <button
              onClick={openEditDialog}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border text-text-secondary text-sm font-medium hover:bg-surface-secondary hover:border-primary-300 hover:text-primary-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
              </svg>
              Sửa
            </button>
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 hover:border-red-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
              Xoá
            </button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard label="Tổng sự kiện" value={String(stats.totalEvents)} />
        <StatCard
          label="Hoạt động đầu"
          value={stats.firstActivity
            ? new Date(stats.firstActivity).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' })
            : '--'}
        />
        <StatCard
          label="Hoạt động cuối"
          value={stats.lastActivity
            ? new Date(stats.lastActivity).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' })
            : '--'}
        />
        <StatCard label="Hành động phổ biến" value={stats.topAction || '--'} />
      </div>

      {/* Campaign History */}
      <div className="mb-6">
        <CustomerCampaignHistory email={customer.email} />
      </div>

      {/* Event Timeline */}
      <CustomerEventTimeline
        events={events.data}
        page={page}
        total={events.meta.total}
        limit={limit}
        onPageChange={setPage}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={showDeleteDialog}
        title="Xoá khách hàng"
        message={`Bạn có chắc muốn xoá khách hàng "${email}"? Tất cả sự kiện, lịch sử email và dữ liệu liên quan sẽ bị xoá vĩnh viễn.`}
        confirmLabel="Xoá"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
      />

      {/* Edit Customer Dialog */}
      {showEditDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowEditDialog(false)}>
          <div className="bg-surface rounded-xl border border-border shadow-xl w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-border">
              <h3 className="text-lg font-semibold text-text-primary">Chỉnh sửa khách hàng</h3>
              <p className="text-sm text-text-secondary mt-0.5">{email}</p>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">Họ tên</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nhập họ tên..."
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">Số điện thoại</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Nhập số điện thoại..."
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">Trạng thái</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
                >
                  {statuses.map((s) => (
                    <option key={s.value} value={s.value}>{s.icon} {s.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">Ghi chú</label>
                <textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Ghi chú về khách hàng..."
                  rows={3}
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-border">
              <button onClick={() => setShowEditDialog(false)} disabled={saving} className="px-4 py-2 rounded-lg border border-border text-sm text-text-secondary hover:bg-surface-secondary transition-colors">
                Hủy
              </button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors">
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
      <p className="text-xs font-medium text-text-secondary mb-1">{label}</p>
      <p className="text-lg font-semibold text-text-primary truncate">{value}</p>
    </div>
  );
}
