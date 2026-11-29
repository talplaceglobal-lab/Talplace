
"use client";

import { Home as HomeIcon } from "lucide-react";
import PropertyCard from "./PropertyCard";

export default function PropertyGrid({
  properties = [],
  loading = false,
  detailsBasePath = "/properties",
  savedProperties = [],
  onSave,
}) {
  if (loading) {
    return (
      <div
        className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3"
        aria-label="Loading properties"
        aria-busy="true"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033] sm:rounded-2xl"
          >
            <div className="aspect-[4/3] animate-pulse bg-gray-200 dark:bg-white/10 sm:aspect-[16/10] xl:aspect-[4/3]" />

            <div className="space-y-3 p-3.5 sm:p-5">
              <div className="h-3 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-6 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-10 animate-pulse rounded-lg bg-gray-200 dark:bg-white/10" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!properties.length) {
    return (
      <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-10 dark:border-white/15 dark:bg-[#102033] sm:min-h-[350px]">
        <div className="max-w-sm text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10">
            <HomeIcon
              size={24}
              aria-hidden="true"
              className="text-gray-400 dark:text-gray-500"
            />
          </div>

          <h3 className="mt-4 text-lg font-bold text-[#172344] dark:text-gray-100">
            No properties found
          </h3>

          <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
            We couldn't find properties matching your current selection.
            Try adjusting your filters or search for another location.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
      {properties.map((property) => {
        const isSaved = savedProperties.some(
          (saved) =>
            String(typeof saved === "object" ? saved.id : saved) ===
            String(property.id)
        );

        return (
          <PropertyCard
            key={property.id}
            property={property}
            detailsBasePath={detailsBasePath}
            saved={isSaved}
            onSave={onSave}
          />
        );
      })}
    </div>
  );
}
