
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
} from "lucide-react";

import PropertyFilters from "@/component/properties/PropertyFilters";
import PropertySort from "@/component/properties/PropertySort";
import PropertyGrid from "@/component/properties/PropertyGrid";
import useSavedProperties from "@/hooks/useSavedProperties";


const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const defaultFilters = {
  location: "",
  propertyType: "",
  minPrice: "",
  maxPrice: "",
  bedrooms: "",
  bathrooms: "",
  furnished: "",
};

function normalizeProperty(data) {
  const imageUrls = Array.isArray(data.images)
    ? data.images
        .map((item) => (typeof item === "string" ? item : item?.url))
        .filter(Boolean)
    : [];

  const image = data.image || imageUrls[0] || null;

  const location =
    data.location ||
    [data.address, data.city, data.state, data.country]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(", ") ||
    "Location not specified";

  const rawType = data.propertyType || data.type || "";

  const propertyType = String(rawType)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const listingType = String(data.listingType || "")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return {
    ...data,
    id: data.id,
    title: data.title || "Untitled property",
    location,
    propertyType,
    listingType,
    price: Number(data.price || 0),
    currency: data.currency || "NGN",
    image,
    images: [...new Set([image, ...imageUrls].filter(Boolean))],
    bedrooms: data.bedrooms ?? null,
    bathrooms: data.bathrooms ?? null,
    size: data.size ?? data.area ?? null,
    areaUnit: data.areaUnit || "sqm",
    featured:
      data.featured === true ||
      data.featured === "true",
    verified:
      data.verified === true ||
      data.verified === "true",
    isQuickSale:
      data.isQuickSale === true ||
      data.isQuickSale === "true",
    furnished: data.furnished ?? null,
    pricePeriod: data.pricePeriod || "",
    priceNegotiable: data.priceNegotiable ?? false,
  };
}

export default function FeaturedPropertiesPage() {
  const router = useRouter();

  const {
    savedProperties,
    toggleSave,
  } = useSavedProperties();

  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(defaultFilters);
  const [sortBy, setSortBy] = useState("newest");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LOAD FEATURED PROPERTIES
  useEffect(() => {
    const controller = new AbortController();

    async function fetchFeaturedProperties() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/properties?limit=50&offset=0`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load featured properties.");
        }

        const result = await response.json();

        const propertyList = Array.isArray(result)
          ? result
          : result.properties || result.data || [];

        const normalized = propertyList.map(normalizeProperty);

        // Only display featured properties.
        setProperties(
          normalized.filter((property) => property.featured)
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message ||
              "Something went wrong while loading featured properties."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchFeaturedProperties();

    return () => controller.abort();
  }, []);

  // SEARCH, FILTER AND SORT
  const filteredProperties = useMemo(() => {
    let result = [...properties];

    if (search.trim()) {
      const query = search.toLowerCase().trim();

      result = result.filter((property) =>
        [
          property.title,
          property.location,
          property.propertyType,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        )
      );
    }

    if (filters.location) {
      const location = filters.location.toLowerCase();

      result = result.filter((property) =>
        String(property.location || "")
          .toLowerCase()
          .includes(location)
      );
    }

    if (filters.propertyType) {
      result = result.filter(
        (property) =>
          String(property.propertyType).toUpperCase() ===
          String(filters.propertyType)
            .replaceAll("_", " ")
            .replaceAll("-", " ")
            .toUpperCase()
      );
    }

    if (filters.bedrooms) {
      const minimum =
        filters.bedrooms === "5+"
          ? 5
          : Number(filters.bedrooms);

      result = result.filter(
        (property) => Number(property.bedrooms || 0) >= minimum
      );
    }

    if (filters.bathrooms) {
      const minimum =
        filters.bathrooms === "5+"
          ? 5
          : Number(filters.bathrooms);

      result = result.filter(
        (property) => Number(property.bathrooms || 0) >= minimum
      );
    }

    if (filters.minPrice !== "") {
      const min = Number(
        String(filters.minPrice).replace(/[^0-9.]/g, "")
      );

      result = result.filter((property) => property.price >= min);
    }

    if (filters.maxPrice !== "") {
      const max = Number(
        String(filters.maxPrice).replace(/[^0-9.]/g, "")
      );

      result = result.filter((property) => property.price <= max);
    }

    if (filters.furnished !== "") {
      result = result.filter((property) => {
        if (property.furnished === null) return false;

        return (
          String(property.furnished) === String(filters.furnished)
        );
      });
    }

    if (sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "popular") {
      result.sort(
        (a, b) => Number(b.featured) - Number(a.featured)
      );
    } else if (sortBy === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return result;
  }, [properties, search, filters, sortBy]);

  // CLEAR FILTERS
  const clearFilters = () => {
    setSearch("");
    setFilters(defaultFilters);
    setSortBy("newest");
  };

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f6f8fa] transition-colors duration-300 dark:bg-[#071321]">
      {/* HERO */}
      <section className="relative w-full overflow-hidden bg-[#01163f]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#034361]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-blue-900/20 blur-3xl" />

        <div className="relative w-full px-3 py-5 sm:px-5 sm:py-7 lg:px-7 lg:py-9 xl:px-10">
          <div className="mx-auto w-full max-w-[1600px] pt-12">
            <button
              type="button"
              onClick={() => router.back()}
              className="group mb-7 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15 lg:mb-9 lg:px-4 lg:py-3 lg:text-base"
            >
              <ArrowLeft
                size={18}
                className="transition-transform group-hover:-translate-x-0.5"
              />
              Back
            </button>

            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm lg:px-4 lg:py-2 lg:text-xs">
                <Sparkles size={14} />
                Featured Properties
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl xl:text-6xl">
                Find a property that feels like home
              </h1>

              <p className="mx-auto mt-4 max-w-3xl text-sm font-medium leading-6 text-white/70 sm:text-base sm:leading-7 lg:mt-5 lg:text-lg lg:leading-8 xl:text-xl">
                Explore carefully selected properties from trusted
                landlords, agents and developers across Nigeria.
              </p>
            </div>

            {/* SEARCH */}
            <div className="mx-auto mt-8 w-full max-w-6xl lg:mt-10">
              <div className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-[0_20px_60px_rgba(0,0,0,0.25)] dark:bg-[#102033] sm:flex-row sm:items-center lg:rounded-3xl lg:p-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 lg:px-4 lg:py-3">
                  <Search
                    size={21}
                    className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by location, area or property..."
                    className="w-full min-w-0 bg-transparent text-sm font-semibold text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500 lg:text-base"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setSearch(search.trim())}
                  className="w-full shrink-0 rounded-xl bg-[#034361] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#02364e] sm:w-auto lg:px-9 lg:py-3.5 lg:text-base"
                >
                  Search
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/60 lg:mt-4 lg:gap-x-5 lg:text-sm">
                <span className="font-semibold text-white/40">
                  Popular:
                </span>

                {["Lekki", "Ikoyi", "Victoria Island", "Abuja"].map(
                  (item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSearch(item)}
                      className="font-medium transition hover:text-white"
                    >
                      {item}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="w-full px-3 py-5 transition-colors dark:bg-[#071321] sm:px-5 sm:py-7 lg:px-7 lg:py-8 xl:px-10">
        <div className="mx-auto w-full max-w-[1800px]">
          {/* MOBILE FILTER BUTTON */}
          <div className="mb-5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#172344] shadow-sm dark:border-white/10 dark:bg-[#102033] dark:text-gray-100"
            >
              <SlidersHorizontal size={17} />
              Filters
            </button>
          </div>

          <div className="lg:h-[calc(100vh-32px)]">
            <div className="grid h-full items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)] lg:gap-7">
              {/* DESKTOP FILTERS */}
              <aside className="hidden h-full lg:block">
                <div className="h-full max-h-[calc(100vh-32px)] overflow-y-auto pr-1">
                  <PropertyFilters
                    filters={filters}
                    setFilters={setFilters}
                  />
                </div>
              </aside>

              {/* RESULTS */}
              <div className="min-w-0 lg:h-full lg:overflow-y-auto lg:pr-2">
                {/* RESULTS TOOLBAR */}
                <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:items-center sm:justify-between lg:mb-6 lg:p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#01163f]/5 dark:bg-[#D4AF37]/10 lg:h-12 lg:w-12">
                      <Sparkles
                        size={20}
                        className="text-[#034361] dark:text-[#D4AF37]"
                      />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[#172344] dark:text-gray-100 lg:text-base xl:text-lg">
                        {filteredProperties.length}{" "}
                        {filteredProperties.length === 1
                          ? "property"
                          : "properties"}{" "}
                        found
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-gray-400 dark:text-gray-500 lg:text-sm">
                        Featured and published listings
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="hidden text-xs font-semibold text-gray-400 dark:text-gray-500 sm:block lg:text-sm">
                      Sort by
                    </span>
                    <PropertySort
                      sortBy={sortBy}
                      setSortBy={setSortBy}
                    />
                  </div>
                </div>

                {/* SECTION HEADING */}
                <div className="mb-6 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#C9A227] dark:text-[#D4AF37]">
                      Handpicked for you
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold text-[#034361] dark:text-gray-100 sm:text-2xl lg:text-3xl">
                      Featured Properties
                    </h2>
                  </div>

                  <div className="hidden items-center gap-2 rounded-full bg-[#FBF7E8] px-3 py-1.5 text-xs font-bold text-[#A88416] dark:bg-[#282715] dark:text-[#E5C65C] sm:flex">
                    <BadgeCheck size={14} />
                    Featured Listings
                  </div>
                </div>

                {/* API ERROR */}
                {!loading && error && (
                  <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900 dark:bg-[#102033]">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      Unable to load properties
                    </h3>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="mt-5 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white hover:bg-[#02364e]"
                    >
                      Try again
                    </button>
                  </div>
                )}

                {/* SHARED PROPERTY GRID */}
                {!error && (
                  <PropertyGrid
                    properties={filteredProperties}
                    loading={loading}
                    detailsBasePath="/properties"
                    savedProperties={savedProperties}
                    onSave={(property) => toggleSave(property.id)}
                  />
                )}

                {/* CLEAR FILTERS */}
                {!loading &&
                  !error &&
                  filteredProperties.length === 0 && (
                    <div className="mt-5 text-center">
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="min-h-11 rounded-xl border border-[#034361] px-5 py-3 text-sm font-bold text-[#034361] transition hover:bg-[#034361] hover:text-white dark:border-[#D4AF37] dark:text-[#D4AF37] dark:hover:bg-[#D4AF37] dark:hover:text-[#01163F]"
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="w-full border-t border-gray-200 bg-white transition-colors dark:border-white/10 dark:bg-[#0b1928]">
        <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-4 px-3 py-6 sm:grid-cols-3 sm:px-5 lg:px-7 lg:py-8 xl:px-10">
          {[
            {
              icon: BadgeCheck,
              title: "Featured Properties",
              description: "Discover selected published listings.",
            },
            {
              icon: Building2,
              title: "Quality Homes",
              description: "Explore properties across Nigeria.",
            },
            {
              icon: Star,
              title: "Trusted Experience",
              description: "Search with confidence.",
            },
          ].map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex items-center gap-4 rounded-2xl bg-[#f6f8fa] p-5 dark:bg-[#102033]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBF7E8] text-[#C9A227] dark:bg-[#282715] dark:text-[#D4AF37]">
                <Icon size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#034361] dark:text-gray-100">
                  {title}
                </h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MOBILE FILTER DRAWER */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            className="absolute inset-0 h-full w-full bg-black/50 backdrop-blur-[2px]"
            onClick={() => setMobileFiltersOpen(false)}
          />

          <div className="absolute right-0 top-0 h-full w-[90%] max-w-sm overflow-y-auto bg-[#f6f8fa] p-4 shadow-2xl dark:bg-[#071321]">
            <PropertyFilters
              filters={filters}
              setFilters={setFilters}
              onClose={() => setMobileFiltersOpen(false)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
