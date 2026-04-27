interface Props {
  page: number;
  total: number;
  limit: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, total, limit, onChange }: Props) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const pages = getPageNumbers(page, totalPages);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-3 pt-5 border-t border-border">
      {/* Summary text */}
      <p className="text-sm text-text-secondary shrink-0">
        Hiển thị{' '}
        <span className="font-semibold text-text-primary">{from.toLocaleString()}–{to.toLocaleString()}</span>
        {' '}trong{' '}
        <span className="font-semibold text-text-primary">{total.toLocaleString()}</span>
        {' '}kết quả &mdash; trang{' '}
        <span className="font-semibold text-text-primary">{page}</span>
        {' '}/ <span className="font-semibold text-text-primary">{totalPages}</span>
      </p>

      {/* Controls */}
      <div className="flex items-center gap-1">
        {/* First page */}
        <button
          onClick={() => onChange(1)}
          disabled={page <= 1}
          title="Trang đầu"
          className="p-1.5 rounded-lg border border-border text-text-secondary hover:bg-surface-secondary hover:border-border disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 19.5l-7.5-7.5 7.5-7.5m-6 15L5.25 12l7.5-7.5" />
          </svg>
        </button>

        {/* Prev */}
        <button
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          title="Trang trước"
          className="p-1.5 rounded-lg border border-border text-text-secondary hover:bg-surface-secondary hover:border-border disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>

        {/* Page numbers */}
        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`dot-${i}`} className="w-8 text-center text-text-secondary/50 text-sm select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onChange(p as number)}
              className={`min-w-[34px] h-[34px] text-sm rounded-lg font-medium transition-all duration-150 ${
                p === page
                  ? 'bg-primary-600 text-white shadow-sm ring-2 ring-primary-600/20'
                  : 'text-text-secondary hover:bg-surface-secondary border border-transparent hover:border-border'
              }`}
            >
              {p}
            </button>
          ),
        )}

        {/* Next */}
        <button
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          title="Trang sau"
          className="p-1.5 rounded-lg border border-border text-text-secondary hover:bg-surface-secondary hover:border-border disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>

        {/* Last page */}
        <button
          onClick={() => onChange(totalPages)}
          disabled={page >= totalPages}
          title="Trang cuối"
          className="p-1.5 rounded-lg border border-border text-text-secondary hover:bg-surface-secondary hover:border-border disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 4.5l7.5 7.5-7.5 7.5m-6-15l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | '...')[] = [1];

  if (current > 3) pages.push('...');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) pages.push(i);

  if (current < total - 2) pages.push('...');

  pages.push(total);
  return pages;
}

