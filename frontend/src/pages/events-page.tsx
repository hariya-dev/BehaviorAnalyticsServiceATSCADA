import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../services/api-client';
import { EventTable } from '../components/event-table';
import { Pagination } from '../components/pagination';
import { TableSkeleton } from '../components/loading-skeleton';
import { useToast } from '../components/toast-notification';
import type { EventItem } from '../types/api-types';

interface Filters {
  action: string;
  email: string;
  dateFrom: string;
  dateTo: string;
}

const EMPTY_FILTERS: Filters = { action: '', email: '', dateFrom: '', dateTo: '' };

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Draft filters (edited in the panel, not applied yet)
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  // Applied filters (actually used in API calls)
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);

  const limit = 20;

  // Export state
  const [exporting, setExporting] = useState(false);
  const { addToast } = useToast();

  // Auto-apply when typing (debounced) for text fields
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleDraftChange = (key: keyof Filters, value: string) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    // For date fields, apply immediately; for text, debounce
    if (key === 'dateFrom' || key === 'dateTo') {
      setApplied(next);
      setPage(1);
    } else {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setApplied(next);
        setPage(1);
      }, 450);
    }
  };

  const handleReset = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  };

  const activeFilterCount = Object.values(applied).filter(Boolean).length;

  useEffect(() => {
    setLoading(true);
    apiClient
      .getEvents(
        page,
        limit,
        applied.action || undefined,
        applied.email || undefined,
        applied.dateFrom || undefined,
        applied.dateTo || undefined,
      )
      .then((res) => {
        setEvents(res.data);
        setTotal(res.meta.total);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page, applied]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await apiClient.exportEvents({
        action: applied.action || undefined,
        email: applied.email || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      addToast('Đã tải xuống báo cáo sự kiện', 'success');
    } catch (err: any) {
      addToast(err.message || 'Không thể xuất báo cáo', 'error');
    } finally {
      setExporting(false);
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
            <p className="text-sm font-medium text-red-800">Không thể tải danh sách sự kiện</p>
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
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Sự kiện</h1>
          <p className="text-sm text-text-secondary mt-1">
            {total > 0 ? `${total.toLocaleString()} sự kiện được tìm thấy` : 'Tất cả hành động của khách hàng'}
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
              <button
                onClick={handleReset}
                className="text-xs text-text-secondary hover:text-red-500 transition-colors font-medium"
              >
                Xoá tất cả
              </button>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Action filter */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Hành động</label>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                value={draft.action}
                onChange={(e) => handleDraftChange('action', e.target.value)}
                placeholder="Vd: Xem trang, Liên hệ..."
                className="w-full pl-8 pr-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
              />
              {draft.action && (
                <button onClick={() => handleDraftChange('action', '')} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary/50 hover:text-text-secondary">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>
          </div>

          {/* Email filter */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Email khách hàng</label>
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
              <input
                type="text"
                value={draft.email}
                onChange={(e) => handleDraftChange('email', e.target.value)}
                placeholder="Vd: user@example.com"
                className="w-full pl-8 pr-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
              />
              {draft.email && (
                <button onClick={() => handleDraftChange('email', '')} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary/50 hover:text-text-secondary">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Từ ngày</label>
            <input
              type="date"
              value={draft.dateFrom}
              onChange={(e) => handleDraftChange('dateFrom', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Đến ngày</label>
            <input
              type="date"
              value={draft.dateTo}
              onChange={(e) => handleDraftChange('dateTo', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg text-text-secondary bg-surface focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={8} />
      ) : (
        <>
          <EventTable events={events} loading={false} />
          <Pagination page={page} total={total} limit={limit} onChange={setPage} />
        </>
      )}
    </div>
  );
}

