import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

export function usePagination(items, initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, pageSize, safePage]);

  const resetPage = () => setPage(1);

  return {
    page: safePage,
    pageSize,
    totalPages,
    paginatedItems,
    setPage,
    setPageSize: (value) => {
      setPageSize(Number(value));
      setPage(1);
    },
    resetPage,
  };
}

function Pagination({ page, pageSize, totalPages, totalItems, onPageChange, onPageSizeChange }) {
  return (
    <div className="pagination-bar">
      <span>
        Page {page} / {totalPages} - {totalItems} element(s)
      </span>

      <label>
        Affichage
        <select value={pageSize} onChange={(event) => onPageSizeChange(event.target.value)}>
          <option value="10">10</option>
          <option value="20">20</option>
          <option value="50">50</option>
        </select>
      </label>

      <div className="pagination-actions">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Page precedente"
        >
          <ChevronLeft size={17} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Page suivante"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
