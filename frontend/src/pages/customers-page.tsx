import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import { Pagination } from '../components/pagination';
import { TableSkeleton } from '../components/loading-skeleton';
import { ConfirmDialog } from '../components/confirm-dialog';
import { useToast } from '../components/toast-notification';
import type { CustomerWithStats, CustomerStatus } from '../types/api-types';

/** Status color map for inline badges. */
const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  new: { bg: 'bg-violet-50', text: 'text-violet-700' },
  contacted: { bg: 'bg-blue-50', text: 'text-blue-700' },
  contact_failed: { bg: 'bg-red-50', text: 'text-red-700' },
  self_exploring: { bg: 'bg-amber-50', text: 'text-amber-700' },
  interested: { bg: 'bg-orange-50', text: 'text-orange-700' },
  purchased: { bg: 'bg-emerald-50', text: 'text-emerald-700' },
  not_interested: { bg: 'bg-gray-100', text: 'text-gray-600' },
};

interface Filters {
  email: string;
  name: string;
  dateFrom: string;
  dateTo: string;
  status: string;
}

const EMPTY: Filters = { email: '', name: '', dateFrom: '', dateTo: '', status: '' };

export function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [statuses, setStatuses] = useState<CustomerStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const limit = 20;

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Export state
  const [exporting, setExporting] = useState(false);

  // Quick status change state
  const [changingStatus, setChangingStatus] = useState<string | null>(null);

  const { addToast } = useToast();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load statuses on mount
  useEffect(() => {
    apiClient.getStatuses().then((res) => setStatuses(res.data)).catch(() => {});
  }, []);

  const handleChange = (key: keyof Filters, value: string) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (key === 'dateFrom' || key === 'dateTo' || key === 'status') {
      setApplied(next); setPage(1);
    } else {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => { setApplied(next); setPage(1); }, 450);
    }
  };

  const handleReset = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setDraft(EMPTY); setApplied(EMPTY); setPage(1);
  };

  const activeFilterCount = Object.values(applied).filter(Boolean).length;

  const fetchCustomers = () => {
    setLoading(true);
    apiClient.getCustomers(
      page, limit,
      applied.email || undefined,
      applied.name || undefined,
      applied.dateFrom || undefined,
      applied.dateTo || undefined,
      applied.status || undefined,
    )
      .then((res) => { setCustomers(res.data); setTotal(res.meta.total); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchCustomers(); }, [page, applied]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.deleteCustomer(deleteTarget);
      addToast(`Đã xoá khách hàng ${deleteTarget}`, 'success');
      setDeleteTarget(null);
      fetchCustomers();
    } catch (err: any) {
      addToast(err.message || 'Không thể xoá khách hàng', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await apiClient.exportCustomers({
        email: applied.email || undefined,
        name: applied.name || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      addToast('Đã tải xuống báo cáo khách hàng', 'success');
    } catch (err: any) {
      addToast(err.message || 'Không thể xuất báo cáo', 'error');
    } finally {
      setExporting(false);
    }
  };

  /** Quick status change from table row dropdown. */
  const handleStatusChange = async (email: string, newStatus: string) => {
    setChangingStatus(email);
    try {
      await apiClient.updateCustomer(email, { status: newStatus });
      const label = statuses.find((s) => s.value === newStatus)?.label ?? newStatus;
      addToast(`Đã cập nhật trạng thái → ${label}`, 'success');
      // Update local state without refetch for instant feedback
      setCustomers((prev) =>
        prev.map((c) => (c.email === email ? { ...c, status: newStatus } : c)),
      );
    } catch (err: any) {
      addToast(err.message || 'Không thể cập nhật trạng thái', 'error');
    } finally {
      setChangingStatus(null);
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <div>
            <p className="text-sm font-medium text-red-800">Không thể tải danh sách khách hàng</p>
            <p className="text-sm text-red-600 mt-0.5">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Khách hàng</h1>
          <p className="text-sm text-text-secondary mt-1">
            {total > 0 ? `${total.toLocaleString()} khách hàng được tìm thấy` : 'Danh sách khách hàng đã xác định qua email'}
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting || loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          {exporting ? 'Đang xuất...' : 'Xuất Excel'}
        </button>
      </div>

      {/* Filter Panel */}
      <div className="bg-surface rounded-xl border border-border p-4 mb-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <svg className="w-4 h-4 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
          </svg>
          <span className="text-sm font-semibold text-text-primary">Bộ lọc</span>
          {activeFilterCount > 0 && (
            <span className="ml-auto flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700">
                {activeFilterCount} bộ lọc đang dùng
              </span>
              <button onClick={handleReset} className="text-xs text-text-secondary hover:text-red-500 transition-colors font-medium">
                Xoá tất cả
              </button>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {/* Email */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Email</label>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
              <input type="text" value={draft.email} onChange={(e) => handleChange('email', e.target.value)}
                placeholder="Tìm theo email..."
                className="w-full pl-8 pr-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors" />
              {draft.email && <button onClick={() => handleChange('email', '')} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary/50 hover:text-text-secondary"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Tên khách hàng</label>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <input type="text" value={draft.name} onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Tìm theo tên..."
                className="w-full pl-8 pr-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors" />
              {draft.name && <button onClick={() => handleChange('name', '')} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary/50 hover:text-text-secondary"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>}
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Trạng thái</label>
            <select
              value={draft.status}
              onChange={(e) => handleChange('status', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
            >
              <option value="">Tất cả trạng thái</option>
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>{s.icon} {s.label}</option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Đăng ký từ ngày</label>
            <input type="date" value={draft.dateFrom} onChange={(e) => handleChange('dateFrom', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors" />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Đăng ký đến ngày</label>
            <input type="date" value={draft.dateTo} onChange={(e) => handleChange('dateTo', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors" />
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : customers.length === 0 ? (
        <div className="bg-surface rounded-xl border border-border p-12 text-center">
          <svg className="w-12 h-12 mx-auto mb-3 text-text-secondary/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
          </svg>
          <p className="text-sm text-text-secondary">Không tìm thấy khách hàng nào phù hợp</p>
        </div>
      ) : (
        <div className="bg-surface rounded-xl border border-border overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-surface-secondary/50">
                  {['Email', 'Tên', 'Trạng thái', 'Số sự kiện', 'Hoạt động cuối', ''].map((h, idx) => (
                    <th key={idx} className="text-left px-5 py-3.5 text-[11px] font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {customers.map((c) => {
                  const sc = STATUS_COLORS[c.status] || STATUS_COLORS.new;
                  return (
                    <tr key={c.email} className="hover:bg-surface-secondary/70 transition-colors duration-100">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/customers/${encodeURIComponent(c.email)}`}
                          className="text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline transition-colors"
                        >
                          {c.email}
                        </Link>
                        {c.fullName && (
                          <p className="text-xs text-text-secondary mt-0.5">{c.fullName}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-text-secondary whitespace-nowrap">
                        {c.fullName || <span className="text-text-secondary/50">&mdash;</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        {/* Status dropdown — click to change */}
                        <select
                          value={c.status}
                          disabled={changingStatus === c.email}
                          onChange={(e) => handleStatusChange(c.email, e.target.value)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border-0 cursor-pointer focus:ring-2 focus:ring-primary-500/20 ${sc.bg} ${sc.text} ${changingStatus === c.email ? 'opacity-50' : ''}`}
                          style={{ appearance: 'auto' }}
                        >
                          {statuses.map((s) => (
                            <option key={s.value} value={s.value}>{s.icon} {s.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700">
                          {c.eventCount}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-text-secondary whitespace-nowrap">
                        {c.lastActivity
                          ? new Date(c.lastActivity).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' })
                          : <span className="text-text-secondary/50">&mdash;</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => setDeleteTarget(c.email)}
                          title="Xoá khách hàng"
                          className="p-1.5 rounded-lg text-text-secondary/50 hover:text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4">
            <Pagination page={page} total={total} limit={limit} onChange={setPage} />
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Xoá khách hàng"
        message={`Bạn có chắc muốn xoá khách hàng "${deleteTarget}"? Tất cả sự kiện, lịch sử email và dữ liệu liên quan sẽ bị xoá vĩnh viễn.`}
        confirmLabel="Xoá"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
