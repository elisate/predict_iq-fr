import { ChevronLeft, ChevronRight } from "lucide-react";

export const PAGE_SIZE = 20;

interface PaginationProps {
  totalItems: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
}

export function Pagination({
  totalItems,
  currentPage,
  onPageChange,
  pageSize = PAGE_SIZE,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  // Build compact page number window
  const pages: number[] = [];
  const winStart = Math.max(1, currentPage - 2);
  const winEnd = Math.min(totalPages, currentPage + 2);
  for (let p = winStart; p <= winEnd; p++) pages.push(p);

  return (
    <div className="px-5 py-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
      <span className="text-[var(--text-muted)]">
        Showing <strong className="text-[var(--text-primary)]">{start}&ndash;{end}</strong> of{" "}
        <strong className="text-[var(--text-primary)]">{totalItems}</strong>
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="p-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {winStart > 1 && (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="px-2.5 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              1
            </button>
            {winStart > 2 && <span className="px-1 text-[var(--text-muted)]">&hellip;</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`px-2.5 py-1 rounded border cursor-pointer transition ${
              p === currentPage
                ? "bg-[var(--accent-ember)] border-[var(--accent-ember)] text-[#faf8f4] font-semibold"
                : "border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            {p}
          </button>
        ))}

        {winEnd < totalPages && (
          <>
            {winEnd < totalPages - 1 && <span className="px-1 text-[var(--text-muted)]">&hellip;</span>}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className="px-2.5 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="p-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          aria-label="Next page"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
