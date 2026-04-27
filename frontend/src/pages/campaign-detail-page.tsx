import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import { CampaignRecipientTable } from '../components/campaigns/campaign-recipient-table';
import { CampaignStatusBadge } from '../components/campaigns/campaign-status-badge';
import { ConfirmDialog } from '../components/confirm-dialog';
import { CardSkeleton } from '../components/loading-skeleton';
import { useToast } from '../components/toast-notification';
import type { Campaign } from '../types/campaign-types';

export function CampaignDetailPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = parseInt(rawId || '0');
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showResendConfirm, setShowResendConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [resending, setResending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [recipientCounts, setRecipientCounts] = useState<Record<string, number>>({});

  const fetchCampaign = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiClient.getCampaign(id);
      setCampaign(res.data);
      // Build counts from recipientStats
      const counts: Record<string, number> = {};
      (res.data as any).recipientStats?.forEach((s: any) => {
        counts[s.status] = s._count.id;
      });
      setRecipientCounts(counts);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCampaign(); }, [id]);

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await apiClient.resendCampaign(id);
      addToast(`Đang gửi lại cho ${res.data.resent} người nhận`, 'success');
      setShowResendConfirm(false);
      fetchCampaign();
    } catch (err: any) {
      addToast(err.message || 'Gửi lại thất bại', 'error');
    } finally {
      setResending(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await apiClient.deleteCampaign(id);
      addToast('Đã xoá chiến dịch', 'success');
      navigate('/campaigns');
    } catch (err: any) {
      addToast(err.message || 'Xoá thất bại', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="text-sm font-medium text-red-800 mb-2">Không thể tải chiến dịch</p>
        <p className="text-sm text-red-600 mb-4">{error}</p>
        <Link to="/campaigns" className="text-sm text-primary-600 hover:underline">
          ← Quay lại danh sách chiến dịch
        </Link>
      </div>
    );
  }

  if (loading || !campaign) {
    return (
      <div>
        <div className="mb-6"><CardSkeleton /></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const fmt = (d: string | null) => d ? new Date(d).toLocaleString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '--';
  const sent = recipientCounts['sent'] || 0;
  const failed = recipientCounts['failed'] || 0;
  const skipped = recipientCounts['skipped'] || 0;
  const pending = recipientCounts['pending'] || 0;
  const totalRecipients = campaign.totalRecipients || (sent + failed + skipped + pending);
  const canResend = (campaign.status === 'sent' || campaign.status === 'failed') && (failed > 0 || skipped > 0);
  const canDelete = campaign.status !== 'sending';
  const canEdit = campaign.status === 'draft';

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-4">
        <Link to="/campaigns" className="text-sm text-text-secondary hover:text-primary-600 transition-colors flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          Chiến dịch
        </Link>
      </div>

      {/* Header Card */}
      <div className="bg-surface rounded-xl border border-border shadow-sm p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-xl font-bold text-text-primary">{campaign.name}</h1>
              <CampaignStatusBadge status={campaign.status} />
            </div>
            <p className="text-sm text-text-secondary mb-3 flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
              <span className="font-medium">Tiêu đề:</span> {campaign.subject}
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-text-secondary">
              <span className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Tạo: {fmt(campaign.createdAt)}
              </span>
              {campaign.sentAt && (
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>
                  Gửi: {fmt(campaign.sentAt)}
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {/* View Email */}
            <button
              onClick={() => setShowPreview(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-border text-sm font-medium text-text-secondary hover:bg-surface-secondary hover:text-primary-600 hover:border-primary-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Xem mẫu email
            </button>

            {/* Resend */}
            {canResend && (
              <button
                onClick={() => setShowResendConfirm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-sm font-medium text-amber-700 hover:bg-amber-100 hover:border-amber-300 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" /></svg>
                Gửi lại ({failed + skipped})
              </button>
            )}

            {/* Edit */}
            {canEdit && (
              <Link
                to={`/campaigns/${id}/edit`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-border text-sm font-medium text-text-secondary hover:bg-surface-secondary hover:text-primary-600 hover:border-primary-300 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                Sửa
              </Link>
            )}

            {/* Delete */}
            {canDelete && (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                Xoá
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Send Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <SummaryCard label="Tổng người nhận" value={totalRecipients} icon="👥" color="text-primary-600" bgColor="bg-primary-50" />
        <SummaryCard label="Đã gửi thành công" value={sent} icon="✅" color="text-emerald-600" bgColor="bg-emerald-50" />
        <SummaryCard label="Thất bại" value={failed} icon="❌" color="text-red-600" bgColor="bg-red-50" />
        <SummaryCard label="Bỏ qua (Unsubscribe)" value={skipped} icon="⏭️" color="text-amber-600" bgColor="bg-amber-50" />
      </div>

      {/* Send Progress Bar */}
      {totalRecipients > 0 && (
        <div className="bg-surface rounded-xl border border-border shadow-sm p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-text-primary">Tiến trình gửi</h3>
            <span className="text-xs text-text-secondary">
              {sent}/{totalRecipients} đã gửi ({totalRecipients > 0 ? Math.round(sent / totalRecipients * 100) : 0}%)
            </span>
          </div>
          <div className="h-3 bg-surface-secondary rounded-full overflow-hidden flex">
            {sent > 0 && (
              <div className="bg-emerald-500 h-full transition-all" style={{ width: `${sent / totalRecipients * 100}%` }} title={`Đã gửi: ${sent}`} />
            )}
            {failed > 0 && (
              <div className="bg-red-400 h-full transition-all" style={{ width: `${failed / totalRecipients * 100}%` }} title={`Thất bại: ${failed}`} />
            )}
            {skipped > 0 && (
              <div className="bg-amber-400 h-full transition-all" style={{ width: `${skipped / totalRecipients * 100}%` }} title={`Bỏ qua: ${skipped}`} />
            )}
            {pending > 0 && (
              <div className="bg-slate-300 h-full transition-all" style={{ width: `${pending / totalRecipients * 100}%` }} title={`Chờ gửi: ${pending}`} />
            )}
          </div>
          <div className="flex items-center gap-4 mt-2 text-[11px] text-text-secondary">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />Đã gửi</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" />Thất bại</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />Bỏ qua</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />Chờ gửi</span>
          </div>
        </div>
      )}

      {/* Recipient Table */}
      <CampaignRecipientTable campaignId={id} />

      {/* Email Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowPreview(false)}>
          <div className="bg-surface rounded-xl border border-border shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <div>
                <h3 className="text-base font-semibold text-text-primary">Xem mẫu email đã gửi</h3>
                <p className="text-xs text-text-secondary mt-0.5">Tiêu đề: {campaign.subject}</p>
              </div>
              <button onClick={() => setShowPreview(false)} className="p-1.5 rounded-lg hover:bg-surface-secondary text-text-secondary hover:text-text-primary transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-auto">
              <div className="bg-[#f4f4f4] p-4 min-h-[400px]">
                <iframe
                  srcDoc={campaign.htmlContent}
                  title="Email Preview"
                  className="w-full bg-white rounded-lg shadow-sm border-0"
                  style={{ minHeight: '500px', height: 'auto' }}
                  sandbox="allow-same-origin"
                />
              </div>
            </div>
            <div className="flex justify-end px-6 py-3 border-t border-border shrink-0">
              <button
                onClick={() => {
                  const w = window.open('', '_blank', 'width=650,height=800');
                  if (w) { w.document.write(campaign.htmlContent); w.document.close(); }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-sm text-text-secondary hover:bg-surface-secondary transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                Mở tab mới
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resend Confirm */}
      <ConfirmDialog
        open={showResendConfirm}
        title="Gửi lại chiến dịch"
        message={`Gửi lại email cho ${failed + skipped} người nhận bị thất bại/bỏ qua. Những người đã nhận thành công sẽ không bị gửi lại.`}
        confirmLabel="Gửi lại"
        variant="warning"
        loading={resending}
        onConfirm={handleResend}
        onCancel={() => setShowResendConfirm(false)}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={showDeleteConfirm}
        title="Xoá chiến dịch"
        message={`Bạn có chắc muốn xoá chiến dịch "${campaign.name}"? Hành động này không thể hoàn tác.`}
        confirmLabel="Xoá"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}

function SummaryCard({ label, value, icon, color, bgColor }: { label: string; value: number; icon: string; color: string; bgColor: string }) {
  return (
    <div className="bg-surface rounded-xl border border-border p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg ${bgColor} flex items-center justify-center text-lg shrink-0`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className={`text-xl font-bold ${color}`}>{value}</p>
          <p className="text-[11px] text-text-secondary truncate">{label}</p>
        </div>
      </div>
    </div>
  );
}
