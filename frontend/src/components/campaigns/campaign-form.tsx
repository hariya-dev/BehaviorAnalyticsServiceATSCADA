import type { EmailTemplate } from '../../types/campaign-types';

interface FormData {
  name: string;
  subject: string;
  templateId: number | null;
}

interface Props {
  data: FormData;
  templates: EmailTemplate[];
  onChange: (data: FormData) => void;
  onTemplateSelect: (template: EmailTemplate) => void;
}

const inputClass = 'w-full px-3 py-2 rounded-lg border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary-600/30 focus:border-primary-600 transition-colors';
const labelClass = 'block text-sm font-medium text-text-primary mb-1.5';

export function CampaignForm({ data, templates, onChange, onTemplateSelect }: Props) {
  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value ? parseInt(e.target.value) : null;
    onChange({ ...data, templateId: id });
    if (id) {
      const tpl = templates.find((t) => t.id === id);
      if (tpl) onTemplateSelect(tpl);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Tên chiến dịch</label>
        <input
          type="text"
          value={data.name}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
          placeholder="VD: Khuyến mãi tháng 4"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>Tiêu đề email</label>
        <input
          type="text"
          value={data.subject}
          onChange={(e) => onChange({ ...data, subject: e.target.value })}
          placeholder="VD: Ưu đãi đặc biệt dành cho bạn"
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>Mẫu email</label>
        <select
          value={data.templateId ?? ''}
          onChange={handleTemplateChange}
          className={inputClass}
        >
          <option value="">-- Không sử dụng mẫu --</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
