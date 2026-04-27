import { EventTypeBadge } from './event-type-badge';
import { Pagination } from './pagination';
import type { CustomerDetailEvent } from '../types/api-types';

interface Props {
  events: CustomerDetailEvent[];
  page: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}

export function CustomerEventTimeline({ events, page, total, limit, onPageChange }: Props) {
  if (events.length === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-12 text-center">
        <svg className="w-10 h-10 mx-auto mb-3 text-text-secondary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-text-secondary">Chưa có sự kiện nào</p>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-border shadow-sm">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-semibold text-text-primary">
          Dòng thời gian sự kiện
        </h3>
        <p className="text-xs text-text-secondary mt-0.5">
          {total} sự kiện
        </p>
      </div>

      <div className="px-5 py-4">
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-[15px] top-2 bottom-2 w-px bg-border" />

          <div className="space-y-4">
            {events.map((event) => (
              <TimelineItem key={event.id} event={event} />
            ))}
          </div>
        </div>
      </div>

      <div className="px-5 pb-4">
        <Pagination page={page} total={total} limit={limit} onChange={onPageChange} />
      </div>
    </div>
  );
}

function TimelineItem({ event }: { event: CustomerDetailEvent }) {
  const date = new Date(event.createdAt);
  const timeStr = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const dateStr = date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="relative flex items-start gap-4 pl-9">
      {/* Dot */}
      <div className="absolute left-[11px] top-1.5 w-[9px] h-[9px] rounded-full bg-primary-500 border-2 border-surface ring-2 ring-primary-100" />

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <EventTypeBadge eventType={event.action} />
          <span className="text-xs text-text-secondary">{dateStr} {timeStr}</span>
        </div>

        {event.pageTitle && (
          <p className="text-sm text-text-primary mt-1 truncate">{event.pageTitle}</p>
        )}

        {event.clickUrl && (
          <a
            href={event.clickUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary-600 hover:underline mt-0.5 block truncate"
          >
            {event.clickUrl}
          </a>
        )}

        {event.ipAddress && (
          <span className="text-[11px] text-text-secondary/60 mt-0.5 block">
            IP: {event.ipAddress}
          </span>
        )}
      </div>
    </div>
  );
}
