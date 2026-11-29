"use client";

import {
  MapPin,
  Home,
  BedDouble,
  Bath,
  SlidersHorizontal,
  X,
  RotateCcw,
} from "lucide-react";

const DEFAULT_FILTERS = {
  location: "",
  propertyType: "",
  minPrice: "",
  maxPrice: "",
  bedrooms: "",
  bathrooms: "",
  furnished: "",
};

const PROPERTY_TYPES = [
  { label: "House", value: "HOUSE" },
  { label: "Apartment", value: "APARTMENT" },
  { label: "Duplex", value: "DUPLEX" },
  { label: "Land", value: "LAND" },
  { label: "Commercial", value: "COMMERCIAL" },
  { label: "Office", value: "OFFICE" },
  { label: "Other", value: "OTHER" },
];

const LOCATIONS = [
  "Lagos",
  "Abuja",
  "Port Harcourt",
  "Ibadan",
];

const ROOM_OPTIONS = ["1", "2", "3", "4", "5+"];

export default function PropertyFilters({
  filters = DEFAULT_FILTERS,
  setFilters,
  onClose,
  locations = LOCATIONS,
}) {
  const currentFilters = {
    ...DEFAULT_FILTERS,
    ...filters,
  };

  const updateFilter = (field, value) => {
    setFilters((current) => ({
      ...DEFAULT_FILTERS,
      ...current,
      [field]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
  };

  const getButtonClasses = (field, value) =>
    `rounded-lg border px-2 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034361]/30 lg:py-3 lg:text-sm ${
      currentFilters[field] === value
        ? "border-[#034361] bg-[#034361] text-white dark:border-[#D4AF37] dark:bg-[#D4AF37] dark:text-[#01163F]"
        : "border-gray-200 bg-white text-gray-600 hover:border-[#034361]/40 hover:bg-[#034361]/5 hover:text-[#034361] dark:border-white/10 dark:bg-[#102033] dark:text-gray-300 dark:hover:border-[#D4AF37]/50 dark:hover:bg-[#D4AF37]/10 dark:hover:text-[#D4AF37]"
    }`;

  const inputClasses =
    "filter-input w-full min-w-0 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-200 dark:placeholder:text-gray-500 dark:focus:border-[#D4AF37] dark:focus:ring-[#D4AF37]/10";

  const selectClasses =
    "filter-select w-full min-w-0 rounded-lg border h-8 pl-1.6 border-gray-200 bg-white text-sm text-gray-700 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-200 dark:focus:border-[#D4AF37] dark:focus:ring-[#D4AF37]/10";

  return (
    <aside className="w-full min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-5 lg:p-6 xl:p-7">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37] lg:h-11 lg:w-11">
            <SlidersHorizontal size={18} className="lg:h-5 lg:w-5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#172344] dark:text-gray-100 lg:text-base xl:text-lg">
              Filters
            </h2>

            <p className="text-[11px] text-gray-400 dark:text-gray-400 lg:text-sm">
              Refine your search
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034361] dark:hover:bg-white/10 dark:hover:text-gray-200 lg:hidden"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="my-5 h-px bg-gray-100 dark:bg-white/10 lg:my-6" />

      {/* LOCATION */}
      <FilterSection label="Location" icon={<MapPin size={16} />}>
        <select
          value={currentFilters.location}
          onChange={(event) =>
            updateFilter("location", event.target.value)
          }
          className={selectClasses}
        >
          <option value="">All locations</option>

          {locations.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>
      </FilterSection>

      {/* PROPERTY TYPE */}
      <FilterSection label="Property Type" icon={<Home size={16} />}>
        <select
          value={currentFilters.propertyType}
          onChange={(event) =>
            updateFilter("propertyType", event.target.value)
          }
          className={selectClasses}
        >
          <option value="">Any property type</option>

          {PROPERTY_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </FilterSection>

      {/* PRICE RANGE */}
      <FilterSection label="Price Range">
        <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
          <div className="min-w-0">
            <label
              htmlFor="property-min-price"
              className="sr-only"
            >
              Minimum price
            </label>

            <input
              id="property-min-price"
              type="number"
              min="0"
              inputMode="numeric"
              value={currentFilters.minPrice}
              onChange={(event) =>
                updateFilter("minPrice", event.target.value)
              }
              placeholder="Min price"
              className={inputClasses}
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="property-max-price"
              className="sr-only"
            >
              Maximum price
            </label>

            <input
              id="property-max-price"
              type="number"
              min="0"
              inputMode="numeric"
              value={currentFilters.maxPrice}
              onChange={(event) =>
                updateFilter("maxPrice", event.target.value)
              }
              placeholder="Max price"
              className={inputClasses}
            />
          </div>
        </div>
      </FilterSection>

      {/* BEDROOMS */}
      <FilterSection label="Bedrooms" icon={<BedDouble size={16} />}>
        <div className="grid grid-cols-3 gap-2 lg:gap-2.5">
          {ROOM_OPTIONS.map((number) => (
            <button
              key={number}
              type="button"
              aria-pressed={currentFilters.bedrooms === number}
              onClick={() =>
                updateFilter(
                  "bedrooms",
                  currentFilters.bedrooms === number ? "" : number
                )
              }
              className={getButtonClasses("bedrooms", number)}
            >
              {number}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* BATHROOMS */}
      <FilterSection label="Bathrooms" icon={<Bath size={16} />}>
        <div className="grid grid-cols-3 gap-2 lg:gap-2.5">
          {ROOM_OPTIONS.map((number) => (
            <button
              key={number}
              type="button"
              aria-pressed={currentFilters.bathrooms === number}
              onClick={() =>
                updateFilter(
                  "bathrooms",
                  currentFilters.bathrooms === number ? "" : number
                )
              }
              className={getButtonClasses("bathrooms", number)}
            >
              {number}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* FURNISHING */}
      <FilterSection label="Furnishing">
        <div className="space-y-2.5 lg:space-y-3">
          {[
            { label: "Any", value: "" },
            { label: "Furnished", value: "furnished" },
            { label: "Unfurnished", value: "unfurnished" },
          ].map((option) => (
            <label
              key={option.label}
              className="flex cursor-pointer items-center gap-3"
            >
              <input
                type="radio"
                name="property-furnished"
                value={option.value}
                checked={currentFilters.furnished === option.value}
                onChange={() =>
                  updateFilter("furnished", option.value)
                }
                className="h-4 w-4 border-gray-300 text-[#034361] focus:ring-[#034361] dark:border-gray-600 dark:bg-[#0B1929] dark:text-[#D4AF37] dark:focus:ring-[#D4AF37] lg:h-5 lg:w-5"
              />

              <span className="text-sm font-medium text-gray-600 dark:text-gray-300 lg:text-base">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* CLEAR FILTERS */}
      <button
        type="button"
        onClick={clearFilters}
        className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:border-[#034361] hover:bg-[#034361]/5 hover:text-[#034361] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034361] dark:border-white/10 dark:text-gray-300 dark:hover:border-[#D4AF37]/50 dark:hover:bg-[#D4AF37]/10 dark:hover:text-[#D4AF37] lg:mt-7 lg:py-3.5 lg:text-base"
      >
        <RotateCcw size={15} className="lg:h-[17px] lg:w-[17px]" />
        Clear Filters
      </button>
    </aside>
  );
}

function FilterSection({ label, icon, children }) {
  return (
    <div className="mb-6 last:mb-0 lg:mb-7">
      <div className="mb-2.5 flex items-center gap-2 lg:mb-3">
        {icon && (
          <span className="shrink-0 text-[#034361] dark:text-[#D4AF37]">
            {icon}
          </span>
        )}

        <h3 className="text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300 lg:text-sm xl:text-[15px]">
          {label}
        </h3>
      </div>

      {children}
    </div>
  );
}
