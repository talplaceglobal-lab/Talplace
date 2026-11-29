
"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

const DEFAULT_PAGE_SIZES = [10, 20, 50, 100];

export default function CustomPagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizes = DEFAULT_PAGE_SIZES,
  showPageSize = true,
  showSummary = true,
  className = "",
}) {
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const totalPages = Math.ceil(
    Math.max(0, totalItems) / safePageSize
  );

  const safeTotalPages = Math.max(1, totalPages);
  const page = Math.min(
    Math.max(1, Number(currentPage) || 1),
    safeTotalPages
  );

  const startItem =
    totalItems === 0 ? 0 : (page - 1) * safePageSize + 1;

  const endItem = Math.min(page * safePageSize, totalItems);

  const buttonBase =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

  const normalButton =
    "border-gray-200 bg-white text-gray-600 hover:border-[#034361] hover:bg-[#034361]/5 hover:text-[#034361] dark:border-white/10 dark:bg-[#102033] dark:text-gray-300 dark:hover:border-[#C9A227] dark:hover:text-[#C9A227]";

  const activeButton =
    "border-[#034361] bg-[#034361] text-white shadow-sm dark:border-[#C9A227] dark:bg-[#C9A227] dark:text-[#102033]";

  function goToPage(nextPage) {
    const target = Math.min(
      Math.max(1, nextPage),
      safeTotalPages
    );

    if (target !== page) {
      onPageChange(target);
    }
  }

  function getVisiblePages() {
    if (safeTotalPages <= 5) {
      return Array.from(
        { length: safeTotalPages },
        (_, index) => index + 1
      );
    }

    if (page <= 3) {
      return [1, 2, 3, 4, "...", safeTotalPages];
    }

    if (page >= safeTotalPages - 2) {
      return [
        1,
        "...",
        safeTotalPages - 3,
        safeTotalPages - 2,
        safeTotalPages - 1,
        safeTotalPages,
      ];
    }

    return [
      1,
      "...",
      page - 1,
      page,
      page + 1,
      "...",
      safeTotalPages,
    ];
  }

  return (
    <div
      className={`flex flex-col gap-4 border-t border-gray-200 py-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      {/* Results summary and page size */}
      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center">
        {showSummary && (
          <p className="text-gray-500 dark:text-gray-400">
            Showing{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-100">
              {startItem}–{endItem}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-100">
              {totalItems}
            </span>{" "}
            results
          </p>
        )}

        {showPageSize && onPageSizeChange && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="custom-pagination-page-size"
              className="whitespace-nowrap text-gray-500 dark:text-gray-400"
            >
              Rows per page
            </label>

            <select
              id="custom-pagination-page-size"
              value={safePageSize}
              onChange={(event) =>
                onPageSizeChange(Number(event.target.value))
              }
              className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm font-medium text-gray-700 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#102033] dark:text-gray-200 dark:focus:border-[#C9A227]"
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Page navigation */}
      <nav
        aria-label="Table pagination"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => goToPage(1)}
          disabled={page === 1 || totalItems === 0}
          aria-label="Go to first page"
          title="First page"
          className={`${buttonBase} ${normalButton}`}
        >
          <ChevronsLeft size={16} />
        </button>

        <button
          type="button"
          onClick={() => goToPage(page - 1)}
          disabled={page === 1 || totalItems === 0}
          aria-label="Go to previous page"
          title="Previous page"
          className={`${buttonBase} ${normalButton}`}
        >
          <ChevronLeft size={16} />
        </button>

        {getVisiblePages().map((pageNumber, index) =>
          pageNumber === "..." ? (
            <span
              key={`ellipsis-${index}`}
              className="flex h-9 min-w-6 items-center justify-center text-sm text-gray-400"
              aria-hidden="true"
            >
              ...
            </span>
          ) : (
            <button
              key={pageNumber}
              type="button"
              onClick={() => goToPage(pageNumber)}
              aria-label={`Go to page ${pageNumber}`}
              aria-current={page === pageNumber ? "page" : undefined}
              className={`${buttonBase} ${
                page === pageNumber ? activeButton : normalButton
              }`}
            >
              {pageNumber}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => goToPage(page + 1)}
          disabled={page === safeTotalPages || totalItems === 0}
          aria-label="Go to next page"
          title="Next page"
          className={`${buttonBase} ${normalButton}`}
        >
          <ChevronRight size={16} />
        </button>

        <button
          type="button"
          onClick={() => goToPage(safeTotalPages)}
          disabled={page === safeTotalPages || totalItems === 0}
          aria-label="Go to last page"
          title="Last page"
          className={`${buttonBase} ${normalButton}`}
        >
          <ChevronsRight size={16} />
        </button>
      </nav>
    </div>
  );
}
