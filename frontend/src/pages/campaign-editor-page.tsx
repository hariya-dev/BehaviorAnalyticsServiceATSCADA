import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import { useToast } from '../components/toast-notification';
import { CampaignForm } from '../components/campaigns/campaign-form';
import { EmailHtmlEditor } from '../components/campaigns/email-html-editor';
import { RecipientSelectionModal } from '../components/campaigns/recipient-selection-modal';
import { ScheduleCampaignModal } from '../components/campaigns/schedule-campaign-modal';
import { ConfirmDialog } from '../components/confirm-dialog';
import type { EmailTemplate } from '../types/campaign-types';

const btnPrimary = 'px-4 py-2.5 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors';
const btnOutline = 'px-4 py-2.5 rounded-lg border border-border text-sm font-medium text-text-primary hover:bg-surface-secondary transition-colors';
const btnDanger = 'px-4 py-2.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors';

export function CampaignEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({ name: '', subject: '', templateId: null as number | null });
  const [htmlContent, setHtmlContent] = useState('<p>Nội dung email...</p>');
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [savedId, setSavedId] = useState<number | null>(id ? parseInt(id) : null);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [showRecipients, setShowRecipients] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [recipientCount, setRecipientCount] = useState(0);

  useEffect(() => {
    apiClient.getTemplates().then((res) => setTemplates(res.data)).catch(() => {});
    if (isEdit && id) {
      apiClient.getCampaign(parseInt(id)).then((res) => {
        const c = res.data;
        setFormData({ name: c.name, subject: c.subject, templateId: c.templateId });
        setHtmlContent(c.htmlContent);
        setRecipientCount(c.totalRecipients);
      }).catch((err) => addToast(err instanceof Error ? err.message : 'Lỗi tải chiến dịch', 'error'));
    }
  }, [id]);

  const handleTemplateSelect = (tpl: EmailTemplate) => {
    setFormData((prev) => ({ ...prev, subject: tpl.subject }));
    setHtmlContent(tpl.htmlContent);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.subject || !htmlContent) {
      addToast('Vui lòng điền đầy đủ thông tin', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...formData, htmlContent };
      if (savedId) {
        await apiClient.updateCampaign(savedId, payload);
        addToast('Đã lưu chiến dịch', 'success');
      } else {
        const res = await apiClient.createCampaign(payload);
        setSavedId(res.data.id);
        addToast('Đã tạo chiến dịch nháp', 'success');
      }
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Lỗi lưu', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    if (!savedId) { addToast('Vui lòng lưu nháp trước', 'error'); return; }
    setShowSendConfirm(true);
  };

  const confirmSend = async () => {
    if (!savedId) return;
    setShowSendConfirm(false);
    setSending(true);
    try {
      await apiClient.sendCampaign(savedId);
      addToast('Chiến dịch đang được gửi', 'success');
      navigate('/campaigns');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Lỗi gửi', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">{isEdit ? 'Chỉnh sửa chiến dịch' : 'Tạo chiến dịch mới'}</h1>
        <button onClick={() => navigate('/campaigns')} className={btnOutline}>Quay lại</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-surface rounded-xl border border-border p-6">
            <h2 className="text-sm font-semibold text-text-primary mb-4">Thông tin chiến dịch</h2>
            <CampaignForm data={formData} templates={templates} onChange={setFormData} onTemplateSelect={handleTemplateSelect} />
          </div>

          {savedId && (
            <div className="bg-surface rounded-xl border border-border p-6">
              <h2 className="text-sm font-semibold text-text-primary mb-3">Người nhận</h2>
              <p className="text-sm text-text-secondary mb-3">
                {recipientCount > 0 ? `${recipientCount} người nhận đã chọn` : 'Chưa chọn người nhận'}
              </p>
              <button onClick={() => setShowRecipients(true)} className={btnOutline + ' w-full'}>Chọn người nhận</button>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-surface rounded-xl border border-border p-6">
            <h2 className="text-sm font-semibold text-text-primary mb-4">Nội dung email</h2>
            <EmailHtmlEditor value={htmlContent} onChange={setHtmlContent} />
          </div>

          <EditorActions
            saving={saving} sending={sending} savedId={savedId}
            onSave={handleSave} onSend={handleSend}
            onSchedule={() => { if (savedId) setShowSchedule(true); else addToast('Vui lòng lưu nháp trước', 'error'); }}
          />
        </div>
      </div>

      {savedId && (
        <>
          <RecipientSelectionModal campaignId={savedId} open={showRecipients} onClose={() => setShowRecipients(false)} onAdded={(n) => setRecipientCount((p) => p + n)} />
          <ScheduleCampaignModal campaignId={savedId} open={showSchedule} onClose={() => setShowSchedule(false)} onScheduled={() => navigate('/campaigns')} />
        </>
      )}

      <ConfirmDialog
        open={showSendConfirm}
        title="Gửi chiến dịch"
        message="Bạn chắc chắn muốn gửi chiến dịch ngay? Email sẽ được gửi đến tất cả người nhận đã chọn."
        confirmLabel="Gửi ngay"
        variant="danger"
        loading={sending}
        onConfirm={confirmSend}
        onCancel={() => setShowSendConfirm(false)}
      />
    </div>
  );
}

function EditorActions({ saving, sending, savedId, onSave, onSend, onSchedule }: {
  saving: boolean; sending: boolean; savedId: number | null;
  onSave: () => void; onSend: () => void; onSchedule: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <button onClick={onSave} disabled={saving} className={btnPrimary}>
        {saving ? 'Đang lưu...' : 'Lưu nháp'}
      </button>
      <button onClick={onSchedule} disabled={!savedId} className={btnOutline}>Lên lịch</button>
      <button onClick={onSend} disabled={!savedId || sending} className={btnDanger}>
        {sending ? 'Đang gửi...' : 'Gửi ngay'}
      </button>
    </div>
  );
}
