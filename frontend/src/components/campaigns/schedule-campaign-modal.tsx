import { useState } from 'react';
import { apiClient } from '../../services/api-client';
import { useToast } from '../toast-notification';

interface Props {
  campaignId: number;
  open: boolean;
  onClose: () => void;
  onScheduled: () => void;
}

const btnPrimary = 'px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors';
const inputClass = 'w-full px-3 py-2 rounded-lg border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary-600/30';

export function ScheduleCampaignModal({ campaignId, open, onClose, onScheduled }: Props) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  if (!open) return null;

  const isValid = date && time && new Date(`${date}T${time}`) > new Date();

  const handleSchedule = async () => {
    if (!isValid) return;
    setLoading(true);
    try {
      const scheduledAt = new Date(`${date}T${time}`).toISOString();
      await apiClient.scheduleCampaign(campaignId, scheduledAt);
      addToast('Chiến dịch đã được lên lịch', 'success');
      onScheduled();
      onClose();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Lỗi lên lịch', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-surface rounded-xl border border-border shadow-xl w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-text-primary">Lên lịch gửi</h3>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">Ngày</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">Giờ</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
          </div>
          {date && time && !isValid && (
            <p className="text-xs text-red-500">Thời gian phải trong tương lai</p>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-border">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-sm text-text-secondary hover:bg-surface-secondary transition-colors">
            Hủy
          </button>
          <button onClick={handleSchedule} disabled={!isValid || loading} className={btnPrimary}>
            {loading ? 'Đang xử lý...' : 'Lên lịch'}
          </button>
        </div>
      </div>
    </div>
  );
}
