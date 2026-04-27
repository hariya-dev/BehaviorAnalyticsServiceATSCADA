import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api-client';
import { useToast } from '../toast-notification';
import type { CustomerWithStats } from '../../types/api-types';

interface Props {
  campaignId: number;
  open: boolean;
  onClose: () => void;
  onAdded: (count: number) => void;
}

const btnPrimary = 'px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors';
const inputClass = 'w-full px-3 py-2 rounded-lg border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary-600/30';
const PAGE_SIZE = 10;

export function RecipientSelectionModal({ campaignId, open, onClose, onAdded }: Props) {
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchEmail, setSearchEmail] = useState('');
  const [searchName, setSearchName] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useToast();

  // Auto-load customers when modal opens
  useEffect(() => {
    if (open) {
      loadCustomers(1, '', '');
      setSelectedIds(new Set());
      setSearchEmail('');
      setSearchName('');
    }
  }, [open]);

  const loadCustomers = async (p: number, email: string, name: string) => {
    setLoadingList(true);
    try {
      const res = await apiClient.getCustomers(p, PAGE_SIZE, email || undefined, name || undefined);
      setCustomers(res.data);
      setTotal(res.meta.total);
      setPage(p);
    } catch {
      addToast('Lỗi tải danh sách khách hàng', 'error');
    } finally {
      setLoadingList(false);
    }
  };

  if (!open) return null;

  const toggleCustomer = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    const pageIds = customers.map((c) => c.id);
    const allSelected = pageIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      pageIds.forEach((id) => allSelected ? next.delete(id) : next.add(id));
      return next;
    });
  };

  const handleSearch = () => loadCustomers(1, searchEmail, searchName);

  const handleConfirm = async () => {
    if (selectedIds.size === 0) {
      addToast('Vui lòng chọn ít nhất 1 khách hàng', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.addRecipients(campaignId, {
        mode: 'manual',
        customerIds: Array.from(selectedIds),
      });
      const count = res.data.added;
      addToast(`Đã thêm ${count} người nhận`, 'success');
      onAdded(count);
      onClose();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Lỗi thêm người nhận', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-surface rounded-xl border border-border shadow-xl w-full max-w-2xl mx-4 max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h3 className="text-lg font-semibold text-text-primary">Chọn người nhận</h3>
          {selectedIds.size > 0 && (
            <span className="text-sm text-primary-600 font-medium">Đã chọn: {selectedIds.size}</span>
          )}
        </div>

        <div className="px-6 py-4 overflow-y-auto flex-1 space-y-3">
          {/* Search */}
          <div className="flex gap-2">
            <input type="text" placeholder="Tìm email..." value={searchEmail} onChange={(e) => setSearchEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()} className={inputClass + ' flex-1'} />
            <input type="text" placeholder="Tìm tên..." value={searchName} onChange={(e) => setSearchName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()} className={inputClass + ' flex-1'} />
            <button onClick={handleSearch} className="px-3 py-2 rounded-lg bg-primary-600 text-white text-sm hover:bg-primary-700 transition-colors shrink-0">
              Tìm
            </button>
          </div>

          {/* Customer table */}
          {loadingList ? (
            <p className="text-sm text-text-secondary py-4 text-center">Đang tải...</p>
          ) : customers.length === 0 ? (
            <p className="text-sm text-text-secondary py-4 text-center">Không tìm thấy khách hàng</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-text-secondary">
                  <th className="pb-2 pr-2 w-8">
                    <input type="checkbox" onChange={toggleAll}
                      checked={customers.length > 0 && customers.every((c) => selectedIds.has(c.id))} />
                  </th>
                  <th className="pb-2 pr-2">Email</th>
                  <th className="pb-2 pr-2">Tên</th>
                  <th className="pb-2">Sự kiện</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-border/50 hover:bg-surface-secondary cursor-pointer" onClick={() => toggleCustomer(c.id)}>
                    <td className="py-2 pr-2">
                      <input type="checkbox" checked={selectedIds.has(c.id)} onChange={() => toggleCustomer(c.id)} />
                    </td>
                    <td className="py-2 pr-2 text-text-primary">{c.email}</td>
                    <td className="py-2 pr-2 text-text-secondary">{c.fullName || '—'}</td>
                    <td className="py-2 text-text-secondary">{c.eventCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-text-secondary">
                Trang {page}/{totalPages} ({total} khách hàng)
              </span>
              <div className="flex gap-1">
                <button onClick={() => loadCustomers(page - 1, searchEmail, searchName)}
                  disabled={page <= 1}
                  className="px-2 py-1 text-xs rounded border border-border disabled:opacity-30 hover:bg-surface-secondary transition-colors">
                  Trước
                </button>
                <button onClick={() => loadCustomers(page + 1, searchEmail, searchName)}
                  disabled={page >= totalPages}
                  className="px-2 py-1 text-xs rounded border border-border disabled:opacity-30 hover:bg-surface-secondary transition-colors">
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-border">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-sm text-text-secondary hover:bg-surface-secondary transition-colors">
            Hủy
          </button>
          <button onClick={handleConfirm} disabled={submitting || selectedIds.size === 0} className={btnPrimary}>
            {submitting ? 'Đang xử lý...' : `Thêm ${selectedIds.size > 0 ? selectedIds.size + ' người' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}
