"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

import PropertyGrid from "@/component/properties/PropertyGrid";
import PropertyFilters from "@/component/properties/PropertyFilters";
import PropertySort from "@/component/properties/PropertySort";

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

export default function VerifiedPropertiesPage() {
  const router = useRouter();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState(defaultFilters);

  // SAVED PROPERTIES
  const [savedProperties, setSavedProperties] = useState([]);

  const toggleSaved = (propertyId) => {
    setSavedProperties((previous) =>
      previous.includes(propertyId)
        ? previous.filter((id) => id !== propertyId)
        : [...previous, propertyId]
    );
  };

  // =====================================================
  // FETCH VERIFIED PROPERTIES
  // =====================================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchVerifiedProperties = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/properties?verified=true&limit=50&offset=0`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load verified properties."
          );
        }

        const propertyList = Array.isArray(result.properties)
          ? result.properties
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result.data?.properties)
              ? result.data.properties
              : [];

        const normalizedProperties = propertyList
          .filter(
            (property) =>
              property.verified === true &&
              String(property.status || "").toUpperCase() === "PUBLISHED"
          )
          .map((property) => {
            const imageUrls = Array.isArray(property.images)
              ? property.images
                  .map((image) =>
                    typeof image === "string" ? image : image?.url
                  )
                  .filter(Boolean)
              : [];

            const location = [
              property.address,
              property.city,
              property.state,
              property.country,
            ]
              .filter(Boolean)
              .join(", ");

            return {
              ...property,
              id: property.id,
              image: property.image || imageUrls[0] || null,
              images: imageUrls,
              location: location || "Location not specified",

              propertyType:
                property.propertyType || property.type || "Property",

              listingType: String(property.listingType || "")
                .replaceAll("_", " ")
                .toLowerCase()
                .replace(/\b\w/g, (letter) => letter.toUpperCase()),

              price: Number(property.price || 0),
              currency: property.currency || "NGN",
              size: property.size ?? property.area ?? null,
              areaUnit: property.areaUnit || "sqm",

              verified: property.verified === true,
              featured: property.featured === true,
              furnished: property.furnished === true,

              bedrooms: property.bedrooms ?? null,
              bathrooms: property.bathrooms ?? null,
              toilets: property.toilets ?? null,
              parkingSpaces: property.parkingSpaces ?? null,

              priceNegotiable: property.priceNegotiable === true,
              isQuickSale: property.isQuickSale === true,
            };
          });

        setProperties(normalizedProperties);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("FETCH VERIFIED PROPERTIES ERROR:", err);

        setError(
          err.message || "Unable to load verified properties."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchVerifiedProperties();

    return () => controller.abort();
  }, []);

  // =====================================================
  // FILTER AND SORT PROPERTIES
  // =====================================================

  const filteredProperties = useMemo(() => {
    let result = [...properties];

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter((property) => {
        return (
          (property.title || "").toLowerCase().includes(query) ||
          (property.location || "").toLowerCase().includes(query) ||
          (property.propertyType || "").toLowerCase().includes(query) ||
          (property.listingType || "").toLowerCase().includes(query)
        );
      });
    }

    if (filters.location) {
      result = result.filter((property) =>
        (property.location || "")
          .toLowerCase()
          .includes(filters.location.toLowerCase())
      );
    }

    if (filters.propertyType) {
      result = result.filter(
        (property) =>
          (property.propertyType || "").toLowerCase() ===
          filters.propertyType.toLowerCase()
      );
    }

    if (filters.bedrooms) {
      const bedrooms = Number(filters.bedrooms.replace("+", ""));

      if (!Number.isNaN(bedrooms)) {
        result = result.filter(
          (property) => Number(property.bedrooms || 0) >= bedrooms
        );
      }
    }

    if (filters.bathrooms) {
      const bathrooms = Number(filters.bathrooms.replace("+", ""));

      if (!Number.isNaN(bathrooms)) {
        result = result.filter(
          (property) => Number(property.bathrooms || 0) >= bathrooms
        );
      }
    }

    if (filters.minPrice) {
      const minPrice = Number(
        String(filters.minPrice).replace(/[^0-9]/g, "")
      );

      if (!Number.isNaN(minPrice)) {
        result = result.filter(
          (property) => extractPrice(property.price) >= minPrice
        );
      }
    }

    if (filters.maxPrice) {
      const maxPrice = Number(
        String(filters.maxPrice).replace(/[^0-9]/g, "")
      );

      if (!Number.isNaN(maxPrice)) {
        result = result.filter(
          (property) => extractPrice(property.price) <= maxPrice
        );
      }
    }

    if (filters.furnished) {
      result = result.filter((property) => {
        const furnishing = String(
          property.furnished ?? property.furnishing ?? ""
        ).toLowerCase();

        return furnishing === filters.furnished.toLowerCase();
      });
    }

    if (sortBy === "price-low") {
      result.sort(
        (a, b) => extractPrice(a.price) - extractPrice(b.price)
      );
    }

    if (sortBy === "price-high") {
      result.sort(
        (a, b) => extractPrice(b.price) - extractPrice(a.price)
      );
    }

    if (sortBy === "popular") {
      result.sort(
        (a, b) => Number(b.featured) - Number(a.featured)
      );
    }

    if (sortBy === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return result;
  }, [properties, search, filters, sortBy]);

  // =====================================================
  // CLEAR FILTERS
  // =====================================================

  const clearFilters = () => {
    setSearch("");
    setFilters(defaultFilters);
    setSortBy("newest");
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#F8FAFB] transition-colors duration-300 dark:bg-[#071321]">
      {/* HERO */}
      <section className="relative w-full overflow-hidden bg-[#01163F]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#034361]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-blue-900/20 blur-3xl" />

        <div className="relative w-full px-3 py-5 sm:px-5 sm:py-7 lg:px-7 lg:py-9 xl:px-10">
          <div className="mx-auto w-full max-w-[1600px] pt-12">
            <button
              type="button"
              onClick={() => router.back()}
              className="group mb-7 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/15 active:scale-[0.98] lg:mb-9 lg:px-4 lg:py-3 lg:text-base"
            >
              <ArrowLeft
                size={18}
                className="transition-transform duration-200 group-hover:-translate-x-0.5"
              />
              <span>Back</span>
            </button>

            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm lg:px-4 lg:py-2 lg:text-xs">
                <Sparkles size={14} />
                Verified Properties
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
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("verified-results")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex flex-col gap-2 rounded-2xl border border-transparent bg-white p-2 shadow-[0_20px_60px_rgba(0,0,0,0.25)] transition-colors dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:items-center lg:rounded-3xl lg:p-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 lg:px-4 lg:py-3">
                  <Search
                    size={21}
                    className="shrink-0 text-[#034361] dark:text-[#D4AF37] lg:size-[23px]"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by location, area or property..."
                    aria-label="Search properties"
                    className="min-w-0 w-full bg-transparent text-sm font-semibold text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500 lg:text-base"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full shrink-0 rounded-xl bg-[#034361] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#02364e] active:scale-[0.99] dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E4C75A] sm:w-auto lg:px-9 lg:py-3.5 lg:text-base"
                >
                  Search
                </button>
              </form>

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
                      className="font-medium transition hover:text-[#E4C75A]"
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

      {/* VERIFIED PROPERTY RESULTS */}
      <section
        id="verified-results"
        className="mx-auto w-full max-w-[1800px] px-4 py-8 transition-colors duration-300 dark:bg-[#071321] sm:px-6 sm:py-10 lg:px-8 xl:px-10"
      >
        <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#A88416] dark:text-[#D4AF37]">
              Verified Listings
            </p>

            <h2 className="mt-1 text-xl font-extrabold text-[#034361] dark:text-gray-100">
              Properties you can trust
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-700 shadow-sm transition hover:border-[#C9A227] hover:text-[#A88416] dark:border-white/10 dark:bg-[#102033] dark:text-gray-200 dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37]"
          >
            <SlidersHorizontal size={17} />
            Filters
          </button>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
          {/* DESKTOP FILTERS */}
          <aside className="hidden lg:block">
            <div className="sticky top-5 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
              <div className="p-4">
                <PropertyFilters
                  filters={filters}
                  setFilters={setFilters}
                  onClose={undefined}
                />
              </div>
            </div>
          </aside>

          {/* RESULTS */}
          <div className="min-w-0">
            <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <BadgeCheck
                    size={18}
                    className="shrink-0 text-[#C9A227] dark:text-[#D4AF37]"
                  />

                  <h2 className="text-lg font-extrabold text-[#034361] dark:text-gray-100 sm:text-xl">
                    Verified Properties
                  </h2>
                </div>

                <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">
                  {loading
                    ? "Loading verified properties..."
                    : `${filteredProperties.length} verified ${
                        filteredProperties.length === 1
                          ? "property"
                          : "properties"
                      } found`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="hidden items-center gap-1.5 text-xs font-semibold text-gray-400 dark:text-gray-500 sm:flex">
                  <ShieldCheck
                    size={14}
                    className="text-[#C9A227] dark:text-[#D4AF37]"
                  />
                  Reviewed by HomeBaze
                </div>

                <PropertySort
                  sortBy={sortBy}
                  setSortBy={setSortBy}
                />
              </div>
            </div>

            {/* PROPERTY GRID / LOADING / ERROR */}
            {loading ? (
              <div className="rounded-2xl border border-gray-200 bg-white px-5 py-20 text-center dark:border-white/10 dark:bg-[#102033]">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#034361] dark:border-white/10 dark:border-t-[#D4AF37]" />

                <p className="mt-4 text-sm font-semibold text-gray-500 dark:text-gray-400">
                  Loading verified properties...
                </p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-12 text-center dark:border-red-500/20 dark:bg-red-500/5">
                <p className="font-semibold text-red-600 dark:text-red-400">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-4 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white dark:bg-[#D4AF37] dark:text-[#01163F]"
                >
                  Try Again
                </button>
              </div>
            ) : filteredProperties.length > 0 ? (
              <PropertyGrid
                properties={filteredProperties}
                detailsBasePath="/properties"
                savedProperties={savedProperties}
                onSave={(property) => toggleSaved(property.id)}
              />
            ) : (
              <EmptyState onClear={clearFilters} />
            )}
          </div>
        </div>
      </section>

      {/* WHY VERIFIED */}
      <section className="border-t border-gray-200 bg-white transition-colors duration-300 dark:border-white/10 dark:bg-[#0B1929]">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF7E8] text-[#C9A227] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
              <ShieldCheck size={23} />
            </div>

            <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-[#A88416] dark:text-[#D4AF37]">
              Why HomeBaze?
            </p>

            <h2 className="mt-2 text-2xl font-extrabold text-[#034361] dark:text-gray-100 sm:text-3xl lg:text-4xl">
              What does verified mean?
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-gray-500 dark:text-gray-400 sm:text-base">
              Our verification process is designed to give property
              seekers more confidence when dealing with listings on
              HomeBaze.
            </p>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-3">
            <VerificationFeature
              icon={<ShieldCheck size={22} />}
              title="Property Reviewed"
              description="Our team reviews submitted property information before the listing receives its verified status."
            />

            <VerificationFeature
              icon={<BadgeCheck size={22} />}
              title="Verified Listing"
              description="A verified badge makes it easier to identify listings that have passed our checks."
            />

            <VerificationFeature
              icon={<CalendarDays size={22} />}
              title="Recent Verification"
              description="Each verified property displays when it was last reviewed so you know how recent the verification is."
            />
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="bg-[#01163F]">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-4 py-10 sm:px-6 sm:py-12 md:flex-row md:items-center md:justify-between lg:px-8 xl:px-10">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-[#E4C75A]" />

              <span className="text-xs font-bold uppercase tracking-wider text-[#E4C75A]">
                HomeBaze Verified
              </span>
            </div>

            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              Find your next property with confidence.
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">
              Explore verified listings and connect with trusted
              property professionals on HomeBaze.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              document
                .getElementById("verified-results")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="shrink-0 rounded-xl bg-[#C9A227] px-6 py-3.5 text-sm font-bold text-[#01163F] transition hover:bg-[#E4C75A]"
          >
            Browse Verified Properties
          </button>
        </div>
      </section>

      {/* MOBILE FILTER DRAWER */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setMobileFiltersOpen(false)}
            className="absolute inset-0 bg-[#01163F]/70 backdrop-blur-sm"
          />

          <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-3xl border-t border-gray-200 bg-white shadow-2xl transition-colors dark:border-white/10 dark:bg-[#0B1929]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#0B1929]">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={18}
                    className="text-[#C9A227] dark:text-[#D4AF37]"
                  />

                  <h2 className="text-base font-extrabold text-[#034361] dark:text-gray-100">
                    Verified Filters
                  </h2>
                </div>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Refine your property search
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-xl bg-gray-100 px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-200 dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/15"
              >
                Close
              </button>
            </div>

            <div className="p-5">
              <PropertyFilters
                filters={filters}
                setFilters={setFilters}
                onClose={() => setMobileFiltersOpen(false)}
              />

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mt-5 w-full rounded-xl bg-[#034361] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#022D42] dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E4C75A]"
              >
                Show {filteredProperties.length} Properties
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

// =====================================================
// VERIFICATION FEATURE
// =====================================================

function VerificationFeature({ icon, title, description }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-[#F8FAFB] p-6 text-center transition duration-300 hover:-translate-y-1 hover:border-[#C9A227]/40 hover:shadow-lg dark:border-white/10 dark:bg-[#102033] dark:hover:border-[#D4AF37]/40">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF7E8] text-[#C9A227] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
        {icon}
      </div>

      <h3 className="mt-4 text-base font-extrabold text-[#034361] dark:text-gray-100 sm:text-lg">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
        {description}
      </p>
    </div>
  );
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({ onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-20 text-center transition-colors dark:border-white/15 dark:bg-[#102033]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBF7E8] dark:bg-[#D4AF37]/10">
        <Search size={23} className="text-[#C9A227] dark:text-[#D4AF37]" />
      </div>

      <h3 className="mt-5 text-lg font-extrabold text-[#034361] dark:text-gray-100">
        No verified properties found
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-400 dark:text-gray-400">
        Try changing your search or filters to find more verified
        properties.
      </p>

      <button
        type="button"
        onClick={onClear}
        className="mt-5 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#022D42] dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E4C75A]"
      >
        Clear Filters
      </button>
    </div>
  );
}

// =====================================================
// PRICE HELPER
// =====================================================

function extractPrice(price) {
  return Number(String(price ?? "").replace(/[^0-9]/g, "")) || 0;
}
