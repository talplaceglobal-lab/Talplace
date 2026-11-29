"use client";

import { ArrowUpDown, ChevronDown } from "lucide-react";

const sortOptions = [
  {
    value: "newest",
    label: "Newest Listed",
  },
  {
    value: "price-low",
    label: "Price: Low to High",
  },
  {
    value: "price-high",
    label: "Price: High to Low",
  },
  {
    value: "popular",
    label: "Most Popular",
  },
];

export default function PropertySort({ sortBy = "newest", setSortBy }) {
  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-2.5 lg:gap-3">
      {/* SORT ICON */}
      <div
        aria-hidden="true"
        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF8F3] text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37] sm:flex lg:h-11 lg:w-11 lg:rounded-xl"
      >
        <ArrowUpDown size={16} className="lg:h-5 lg:w-5" />
      </div>

      {/* LABEL */}
      <label
        htmlFor="property-sort"
        className="hidden shrink-0 text-xs font-semibold text-gray-500 dark:text-gray-400 sm:block lg:text-sm xl:text-base"
      >
        Sort by:
      </label>

      {/* SELECT */}
      <div className="relative min-w-0 flex-1 sm:flex-none">
        <select
          id="property-sort"
          value={sortBy}
          onChange={(event) => setSortBy?.(event.target.value)}
          className="h-10 w-full min-w-0 appearance-none rounded-lg border border-gray-200 bg-white px-3 pr-9 text-xs font-semibold text-[#172344] outline-none transition hover:border-[#034361]/30 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 sm:min-w-[170px] sm:rounded-xl sm:text-sm dark:border-white/10 dark:bg-[#102033] dark:text-gray-100 dark:hover:border-[#D4AF37]/50 dark:focus:border-[#D4AF37] dark:focus:ring-[#D4AF37]/10 lg:h-12 lg:min-w-[205px] lg:px-4 lg:pr-11 lg:text-base xl:min-w-[225px] xl:text-[17px]"
        >
          {sortOptions.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-white text-[#172344] dark:bg-[#102033] dark:text-gray-100"
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300 lg:right-4 lg:h-5 lg:w-5"
        />
      </div>
    </div>
  );
}
