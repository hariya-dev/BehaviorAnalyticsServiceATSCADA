import { Link, useLocation } from 'react-router-dom';

const ROUTE_LABELS: Record<string, string> = {
  '': 'Trang chủ',
  'events': 'Sự kiện',
  'customers': 'Khách hàng',
  'campaigns': 'Chiến dịch',
  'reports': 'Báo cáo',
  'new': 'Tạo mới',
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  const crumbs = segments.map((seg, i) => {
    const path = '/' + segments.slice(0, i + 1).join('/');
    const label = ROUTE_LABELS[seg] ?? decodeURIComponent(seg);
    const isLast = i === segments.length - 1;
    return { path, label, isLast };
  });

  return (
    <nav className="shrink-0 px-6 lg:px-8 pt-4 pb-0">
      <ol className="flex items-center gap-1.5 text-sm text-text-secondary">
        <li>
          <Link to="/" className="hover:text-primary-600 transition-colors">Trang chủ</Link>
        </li>
        {crumbs.map((c) => (
          <li key={c.path} className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-text-secondary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            {c.isLast ? (
              <span className="font-medium text-text-primary">{c.label}</span>
            ) : (
              <Link to={c.path} className="hover:text-primary-600 transition-colors">{c.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
