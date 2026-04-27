import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../services/api-client';
import type { EventItem } from '../types/api-types';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'Vừa xong';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}p trước`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h trước`;
  return `${Math.floor(diff / 86_400_000)}d trước`;
}

export function RealtimeEventFeed() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = () => {
    apiClient.getEvents(1, 10)
      .then((res) => setEvents(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchEvents();
    intervalRef.current = setInterval(fetchEvents, 30_000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  return (
    <div className="bg-surface rounded-xl border border-border p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-medium text-text-secondary uppercase tracking-wider">
          Sự kiện gần đây
        </h3>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] text-emerald-600 font-medium uppercase">Live</span>
        </div>
      </div>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-10 rounded-lg" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="text-sm text-text-secondary text-center py-8">Chưa có sự kiện</p>
      ) : (
        <ul className="space-y-1">
          {events.map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface-secondary/60 transition-colors">
              <span className="text-[11px] text-text-secondary whitespace-nowrap w-16 shrink-0">
                {timeAgo(e.createdAt)}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-primary-50 text-primary-700 shrink-0">
                {e.action}
              </span>
              <span className="text-sm text-text-primary truncate">
                {e.customer?.email}
              </span>
            </li>
          ))}
        </ul>
      )}
      <a href="/events" className="block mt-4 text-center text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors">
        Xem tất cả →
      </a>
    </div>
  );
}
