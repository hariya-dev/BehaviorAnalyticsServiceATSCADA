const EVENT_TYPE_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  view_page: { bg: 'bg-sky-50', text: 'text-sky-700', label: 'Xem trang' },
  click_button: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Nhấn nút' },
  download_demo: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Tải demo' },
  view_demo: { bg: 'bg-violet-50', text: 'text-violet-700', label: 'Xem demo' },
  submit_contact: { bg: 'bg-rose-50', text: 'text-rose-700', label: 'Liên hệ' },
};

interface Props {
  eventType: string;
}

export function EventTypeBadge({ eventType }: Props) {
  const style = EVENT_TYPE_STYLES[eventType] ?? {
    bg: 'bg-surface-secondary',
    text: 'text-text-secondary',
    label: eventType,
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style.bg} ${style.text}`}
    >
      {style.label}
    </span>
  );
}
