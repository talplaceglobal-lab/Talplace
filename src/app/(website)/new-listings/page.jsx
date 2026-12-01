
"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  ChevronDown,
  X,
  Sparkles,
  ArrowLeft,
  SlidersHorizontal,
} from "lucide-react";

import useSavedProperties from "@/hooks/useSavedProperties";
import PropertyGrid from "@/component/properties/PropertyGrid";
import { parsePropertySearch } from "@/lib/propertySearch.mjs";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const locations = [
  "All Locations",
  "Lagos",
  "Abuja",
  "Port Harcourt",
  "Ibadan",
];

const propertyTypes = [
  "All Property Types",
  "Apartment",
  "House",
  "Detached House",
  "Duplex",
  "Bungalow",
  "Land",
  "Commercial",
  "Office",
];

const listingTypes = ["All", "For Rent", "For Sale", "Short Let"];

const TYPE_LABELS = {
  HOUSE: "House",
  APARTMENT: "Apartment",
  DUPLEX: "Duplex",
  LAND: "Land",
  COMMERCIAL: "Commercial",
  OFFICE: "Office",
  OTHER: "Other",
};

const LISTING_LABELS = {
  RENT: "For Rent",
  SALE: "For Sale",
  SHORT_LET: "Short Let",
};

function normalizeText(value) {
  return String(value ?? "").trim().toLowerCase();
}

function getPropertyType(property) {
  const type = property.propertyType ?? property.type ?? "";
  const normalized = String(type).toUpperCase();

  if (normalized === "DETACHED HOUSE") return "Detached House";
  if (normalized === "BUNGALOW") return "Bungalow";

  return TYPE_LABELS[normalized] || type || "Other";
}

function getListingType(property) {
  const type = String(property.listingType ?? "").toUpperCase();
  return LISTING_LABELS[type] || property.listingType || "";
}

function getPrice(property) {
  const rawPrice = property.price;

  if (typeof rawPrice === "number") return rawPrice;

  if (typeof rawPrice === "string") {
    const parsed = Number(rawPrice.replace(/[^\d.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function getCreatedDate(property) {
  const date = new Date(
    property.createdAt || property.publishedAt || 0
  ).getTime();

  return Number.isFinite(date) ? date : 0;
}

function normalizeAgentRepost(repost) {
  const media = Array.isArray(repost.media) ? repost.media : [];

  const images = media
    .filter((item) => String(item?.mediaType || "").toUpperCase() !== "VIDEO")
    .filter((item) => item?.url)
    .map((item) => ({
      url: item.url,
      altText: item.altText || repost.title || "Property image",
    }));

  const location = [
    repost.address,
    repost.city,
    repost.state,
    repost.country,
  ]
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(", ");

  return {
    ...repost,
    sourceType: "AGENT_REPOST",
    title: repost.title || "Untitled property",
    type: repost.type || "OTHER",
    propertyType: repost.type || "OTHER",
    location: location || "Location not specified",
    image: images[0]?.url || null,
    images,
    media,
    price: Number(repost.price || 0),
    bedrooms: Number(repost.bedrooms || 0),
    bathrooms: Number(repost.bathrooms || 0),
    createdAt: repost.publishedAt || repost.createdAt,
    featured: false,
  };
}
function NewListingsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    savedProperties,
    toggleSave,
  } = useSavedProperties();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [location, setLocation] = useState("All Locations");
  const [propertyType, setPropertyType] = useState("All Property Types");
  const [listingType, setListingType] = useState("All");
  const [sort, setSort] = useState("Newest");
  const [showFilters, setShowFilters] = useState(false);

  const fetchProperties = useCallback(async (signal) => {
    try {
      const response = await fetch(
        `${API_URL}/api/properties?limit=50&offset=0`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
          signal,
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load new listings.");
      }

      const data = await response.json();

      const items = Array.isArray(data)
        ? data
        : data.properties ?? data.data ?? data.results ?? [];

      if (!Array.isArray(items)) {
        throw new Error(
          "The server returned an unexpected properties response."
        );
      }

      const ordinaryProperties = items.map((property) => ({
        ...property,
        sourceType: property.sourceType || "PROPERTY",
      }));

      let approvedReposts = [];

      try {
        const repostResponse = await fetch(
          `${API_URL}/api/agent-reposts/public?limit=50&page=1`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            signal,
            cache: "no-store",
          }
        );

        if (repostResponse.ok) {
          const repostData = await repostResponse.json();
          const repostItems = Array.isArray(repostData)
            ? repostData
            : repostData.reposts ?? repostData.data ?? [];

          if (Array.isArray(repostItems)) {
            approvedReposts = repostItems.map(normalizeAgentRepost);
          }
        } else if (repostResponse.status !== 404) {
          console.warn(
            "Approved agent reposts could not be loaded:",
            repostResponse.status
          );
        }
      } catch (repostError) {
        if (repostError.name === "AbortError") throw repostError;

        console.warn(
          "Approved agent reposts could not be loaded:",
          repostError
        );
      }

      setProperties([...ordinaryProperties, ...approvedReposts]);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(
          err.message || "Something went wrong while loading properties."
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchProperties(controller.signal);
      }
    });

    return () => controller.abort();
  }, [fetchProperties]);

  const filteredProperties = useMemo(() => {
    let result = [...properties];
    const parsedSearch = parsePropertySearch(search);

    // Natural search: budget, property type, listing type, bedrooms and location.
    if (search.trim()) {
      result = result.filter((property) => {
        const price = getPrice(property);
        const propertyTypeValue = normalizeText(getPropertyType(property));
        const listingTypeValue = normalizeText(getListingType(property));

        const searchableText = [
          property.title,
          property.description,
          property.location,
          property.address,
          property.city,
          property.state,
          property.country,
        ]
          .map(normalizeText)
          .join(" ");

        const matchesLocation =
          !parsedSearch.location ||
          searchableText.includes(normalizeText(parsedSearch.location));

        const expectedType = parsedSearch.propertyType
          ? normalizeText(TYPE_LABELS[parsedSearch.propertyType] || parsedSearch.propertyType)
          : "";

        const matchesPropertyType =
          !expectedType ||
          propertyTypeValue === expectedType ||
          (expectedType === "house" && propertyTypeValue === "bungalow");

        const expectedListingType = parsedSearch.listingType
          ? normalizeText(LISTING_LABELS[parsedSearch.listingType] || parsedSearch.listingType)
          : "";

        const matchesListingType =
          !expectedListingType || listingTypeValue === expectedListingType;

        const matchesMinPrice =
          parsedSearch.minPrice === null || price >= parsedSearch.minPrice;

        const matchesMaxPrice =
          parsedSearch.maxPrice === null || price <= parsedSearch.maxPrice;

        const matchesBedrooms =
          parsedSearch.bedrooms === null ||
          Number(property.bedrooms || 0) >= parsedSearch.bedrooms;

        const hasParsedCriteria = Boolean(
          parsedSearch.location ||
          parsedSearch.propertyType ||
          parsedSearch.listingType ||
          parsedSearch.bedrooms !== null ||
          parsedSearch.minPrice !== null ||
          parsedSearch.maxPrice !== null
        );

        const matchesRemainingText =
          hasParsedCriteria ||
          searchableText.includes(normalizeText(parsedSearch.remainingQuery || search));

        return (
          matchesLocation &&
          matchesPropertyType &&
          matchesListingType &&
          matchesMinPrice &&
          matchesMaxPrice &&
          matchesBedrooms &&
          matchesRemainingText
        );
      });
    }

    // Location filter
    if (location !== "All Locations") {
      result = result.filter((property) =>
        [
          property.city,
          property.location,
          property.state,
          property.address,
        ].some((value) =>
          normalizeText(value).includes(normalizeText(location))
        )
      );
    }

    // Property type filter
    if (propertyType !== "All Property Types") {
      result = result.filter(
        (property) =>
          normalizeText(getPropertyType(property)) ===
          normalizeText(propertyType)
      );
    }

    // Listing type filter
    if (listingType !== "All") {
      result = result.filter(
        (property) =>
          normalizeText(getListingType(property)) ===
          normalizeText(listingType)
      );
    }

    // Sorting
    result.sort((a, b) => {
      switch (sort) {
        case "Price: Low to High":
          return getPrice(a) - getPrice(b);

        case "Price: High to Low":
          return getPrice(b) - getPrice(a);

        case "Newest":
        default:
          return getCreatedDate(b) - getCreatedDate(a);
      }
    });

    return result;
  }, [properties, search, location, propertyType, listingType, sort]);

  const clearFilters = () => {
    setSearch("");
    setLocation("All Locations");
    setPropertyType("All Property Types");
    setListingType("All");
    setSort("Newest");
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    location !== "All Locations" ||
    propertyType !== "All Property Types" ||
    listingType !== "All";

 
return (
    <main className="min-h-screen bg-[#F8FAFB] text-gray-900 transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">

        {/* =====================================================
            HERO
        ====================================================== */}

        <section className="relative w-full overflow-hidden bg-[#01163f]">

            <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#034361]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-blue-900/20 blur-3xl" />

            <div className="relative w-full px-3 py-5 sm:px-5 sm:py-7 lg:px-7 lg:py-9 xl:px-10">
                <div className="mx-auto w-full max-w-[1600px] pt-12">

                    {/* Back button */}
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="
                            group mb-7 inline-flex items-center gap-2
                            rounded-xl border border-white/10
                            bg-white/10 px-3.5 py-2.5
                            text-sm font-semibold text-white
                            backdrop-blur-sm transition
                            hover:bg-white/15 active:scale-[0.98]
                            lg:mb-9 lg:px-4 lg:py-3 lg:text-base
                        "
                    >
                        <ArrowLeft
                            size={18}
                            className="transition-transform duration-200 group-hover:-translate-x-0.5"
                        />
                        Back
                    </button>

                    {/* Hero heading */}
                    <div className="mx-auto max-w-4xl text-center">

                        <div className="
                            mb-4 inline-flex items-center gap-2
                            rounded-full border border-white/10
                            bg-white/10 px-3.5 py-1.5
                            text-[11px] font-bold uppercase
                            tracking-[0.16em] text-white/90
                            backdrop-blur-sm
                            lg:px-4 lg:py-2 lg:text-xs
                        ">
                            <Sparkles size={14} />
                            New Listings
                        </div>

                        <h1 className="
                            text-3xl font-bold tracking-tight text-white
                            sm:text-4xl lg:text-5xl xl:text-6xl
                        ">
                            Find a property that feels like home
                        </h1>

                        <p className="
                            mx-auto mt-4 max-w-3xl
                            text-sm font-medium leading-6
                            text-white/70 sm:text-base sm:leading-7
                            lg:mt-5 lg:text-lg lg:leading-8 xl:text-xl
                        ">
                            Discover recently added properties from trusted landlords,
                            agents and developers across Nigeria.
                        </p>

                    </div>

                    {/* Search */}
                    <form
                        className="mx-auto mt-8 w-full max-w-6xl lg:mt-10"
                        onSubmit={(event) => event.preventDefault()}
                    >
                        <div className="
                            flex flex-col gap-2 rounded-2xl
                            bg-white p-2
                            shadow-[0_20px_60px_rgba(0,0,0,0.25)]
                            sm:flex-row sm:items-center
                            lg:rounded-3xl lg:p-2.5
                        ">

                            <div className="
                                flex min-w-0 flex-1 items-center
                                gap-3 px-3 py-2.5 lg:px-4 lg:py-3
                            ">
                                <Search
                                    size={21}
                                    className="shrink-0 text-[#034361] lg:size-[23px]"
                                />

                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search by location, area or property..."
                                    className="
                                        w-full min-w-0 bg-transparent
                                        text-sm font-semibold text-gray-800
                                        outline-none placeholder:text-gray-400
                                        lg:text-base
                                    "
                                />

                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch("")}
                                        aria-label="Clear search"
                                        className="
                                            rounded-full p-1
                                            text-gray-400
                                            transition
                                            hover:bg-gray-100
                                            hover:text-gray-700
                                        "
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="
                                    w-full shrink-0 rounded-xl
                                    bg-[#034361] px-7 py-3
                                    text-sm font-bold text-white
                                    transition hover:bg-[#02364e]
                                    active:scale-[0.99]
                                    sm:w-auto
                                    lg:px-9 lg:py-3.5 lg:text-base
                                "
                            >
                                Search
                            </button>

                        </div>

                        {/* Popular searches */}
                        <div className="
                            mt-3 flex flex-wrap items-center
                            justify-center gap-x-4 gap-y-2
                            text-xs text-white/60
                            lg:mt-4 lg:gap-x-5 lg:text-sm
                        ">
                            <span className="font-semibold text-white/40">
                                Popular:
                            </span>

                            {["Lekki", "Ikoyi", "Victoria Island", "Abuja"].map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => setSearch(item)}
                                    className="font-medium transition hover:text-white"
                                >
                                    {item}
                                </button>
                            ))}
                        </div>
                    </form>

                </div>
            </div>
        </section>


        {/* =====================================================
            CONTENT
        ====================================================== */}

        <section className="px-4 py-8 transition-colors duration-300 dark:bg-[#071321] sm:px-6 sm:py-10 lg:px-10 xl:px-12">

            <div className="mx-auto w-full max-w-[1600px]">

                {/* Mobile filters toggle */}
                <div className="mb-5 flex items-center justify-between lg:hidden">

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Refine your property search
                    </p>

                    <button
                        type="button"
                        onClick={() => setShowFilters((current) => !current)}
                        aria-expanded={showFilters}
                        className="
                            inline-flex items-center gap-2
                            rounded-lg border border-gray-200
                            bg-white px-3 py-2
                            text-sm font-semibold text-[#034361]
                            transition hover:border-[#C9A227]
                            dark:border-gray-700
                            dark:bg-[#102033]
                            dark:text-[#E8C66A]
                            dark:hover:border-[#C9A227]
                        "
                    >
                        <SlidersHorizontal size={16} />
                        Filters
                    </button>

                </div>


                <div className="flex flex-col gap-8 lg:flex-row">

                    {/* =====================================================
                        SIDEBAR
                    ====================================================== */}

                    <aside
                        className={`w-full shrink-0 lg:block lg:w-64 ${
                            showFilters ? "block" : "hidden"
                        }`}
                    >

                        {/* Filter panel */}
                        <div className="
                            rounded-2xl border border-gray-200
                            bg-white p-5
                            transition-colors duration-300
                            dark:border-gray-800
                            dark:bg-[#102033]
                        ">

                            <div className="mb-5 flex items-center justify-between">

                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Filter Properties
                                </h2>

                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="
                                            text-xs font-semibold
                                            text-[#A88416] hover:underline
                                            dark:text-[#E8C66A]
                                        "
                                    >
                                        Clear all
                                    </button>
                                )}

                            </div>

                            <div className="space-y-5">

                                <FilterSelect
                                    label="Location"
                                    value={location}
                                    options={locations}
                                    onChange={setLocation}
                                />

                                <FilterSelect
                                    label="Property Type"
                                    value={propertyType}
                                    options={propertyTypes}
                                    onChange={setPropertyType}
                                />

                                <FilterSelect
                                    label="Listing Type"
                                    value={listingType}
                                    options={listingTypes}
                                    onChange={setListingType}
                                />

                            </div>

                        </div>


                        {/* Post property CTA */}
                        <div className="
                            mt-5 rounded-2xl
                            border border-[#E8D99A]/50
                            bg-[#FBF7E8] p-5
                            dark:border-[#C9A227]/20
                            dark:bg-[#102033]
                        ">

                            <h3 className="text-lg font-bold text-[#034361] dark:text-[#E8C66A]">
                                Have a property to list?
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                                Reach buyers and tenants looking for properties on TALPLACE.
                            </p>

                            <Link
                                href="/listings/new"
                                className="
                                    mt-4 flex min-h-10 items-center
                                    justify-center rounded-lg
                                    bg-[#034361] px-3
                                    text-sm font-semibold text-white
                                    transition hover:bg-[#022D42]
                                    dark:bg-[#C9A227]
                                    dark:text-[#071321]
                                    dark:hover:bg-[#E8C66A]
                                "
                            >
                                Post Your Property
                            </Link>

                        </div>

                    </aside>


                    {/* =====================================================
                        RESULTS
                    ====================================================== */}

                    <div className="min-w-0 flex-1">

                        {/* Results heading and sorting */}
                        <div className="
                            mb-6 flex flex-col gap-4
                            sm:flex-row sm:items-center
                            sm:justify-between
                        ">

                            <div>

                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                    New properties
                                </h2>

                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    {loading
                                        ? "Loading recently added properties..."
                                        : `${filteredProperties.length} ${
                                            filteredProperties.length === 1
                                                ? "property"
                                                : "properties"
                                        } found`}
                                </p>

                            </div>


                            {/* Sort */}
                            <div className="flex items-center gap-2">

                                <span className="hidden text-sm text-gray-500 dark:text-gray-400 sm:block">
                                    Sort by
                                </span>

                                <div className="relative">

                                    <select
                                        value={sort}
                                        onChange={(event) => setSort(event.target.value)}
                                        className="
                                            h-10 appearance-none
                                            rounded-lg border border-gray-200
                                            bg-white pl-3 pr-9
                                            text-sm font-medium text-gray-700
                                            outline-none
                                            focus:border-[#034361]
                                            dark:border-gray-700
                                            dark:bg-[#102033]
                                            dark:text-gray-200
                                            dark:focus:border-[#C9A227]
                                        "
                                    >
                                        <option>Newest</option>
                                        <option>Price: Low to High</option>
                                        <option>Price: High to Low</option>
                                    </select>

                                    <ChevronDown
                                        size={14}
                                        className="
                                            pointer-events-none absolute
                                            right-3 top-1/2
                                            -translate-y-1/2
                                            text-gray-400
                                        "
                                    />

                                </div>

                            </div>

                        </div>


                        {/* =====================================================
                            ACTIVE FILTERS
                        ====================================================== */}

                        {hasActiveFilters && (
                            <div className="mb-5 flex flex-wrap gap-2">

                                {search.trim() && (
                                    <FilterPill
                                        label={`Search: ${search}`}
                                        onRemove={() => setSearch("")}
                                    />
                                )}

                                {location !== "All Locations" && (
                                    <FilterPill
                                        label={location}
                                        onRemove={() => setLocation("All Locations")}
                                    />
                                )}

                                {propertyType !== "All Property Types" && (
                                    <FilterPill
                                        label={propertyType}
                                        onRemove={() => setPropertyType("All Property Types")}
                                    />
                                )}

                                {listingType !== "All" && (
                                    <FilterPill
                                        label={listingType}
                                        onRemove={() => setListingType("All")}
                                    />
                                )}

                            </div>
                        )}


                        {/* =====================================================
                            ERROR / PROPERTY GRID
                        ====================================================== */}

                        {error ? (

                            <div className="
                                rounded-2xl border border-red-200
                                bg-white px-6 py-12 text-center
                                dark:border-red-900/50
                                dark:bg-[#102033]
                            ">

                                <h3 className="font-bold text-gray-900 dark:text-white">
                                    Could not load properties
                                </h3>

                                <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
                                    {error}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setLoading(true);
                                        setError("");
                                        fetchProperties();
                                    }}
                                    className="
                                        mt-5 rounded-lg
                                        bg-[#034361] px-5 py-2.5
                                        text-sm font-semibold text-white
                                        transition hover:bg-[#022D42]
                                        dark:bg-[#C9A227]
                                        dark:text-[#071321]
                                        dark:hover:bg-[#E8C66A]
                                    "
                                >
                                    Try again
                                </button>

                            </div>

                        ) : (

                            <PropertyGrid
                                properties={filteredProperties}
                                loading={loading}
                                detailsBasePath="/properties"
                                savedProperties={savedProperties}
                                onSave={(property) => toggleSave(property.id)}
                            />

                        )}


                        {/* Empty state */}
                        {!loading && !error && filteredProperties.length === 0 && (
                            <EmptyState onClear={clearFilters} />
                        )}


                        {/* Listing limit notice */}
                        {!loading && !error && properties.length >= 50 && (
                            <p className="mt-6 text-center text-xs leading-5 text-gray-500 dark:text-gray-400">
                                Showing up to 50 published properties. More listings may be
                                available.
                            </p>
                        )}

                    </div>
                </div>
            </div>
        </section>

    </main>
);

}

export default function NewListingsPage() {
    return (
        <Suspense
            fallback={
                <main className="min-h-screen bg-[#F8FAFB] dark:bg-[#071321]" />
            }
        >
            <NewListingsPageContent />
        </Suspense>
    );
}


/* =====================================================
   FILTER SELECT COMPONENT
===================================================== */

function FilterSelect({ label, value, options, onChange }) {
    const id = label.toLowerCase().replace(/\s+/g, "-");

    return (
        <div>

            <label
                htmlFor={id}
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300"
            >
                {label}
            </label>

            <div className="relative">

                <select
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="
                        h-10 w-full appearance-none
                        rounded-lg border border-gray-200
                        bg-white px-3 pr-8
                        text-sm text-gray-700 outline-none
                        transition
                        focus:border-[#034361]
                        dark:border-gray-700
                        dark:bg-[#071321]
                        dark:text-gray-200
                        dark:focus:border-[#C9A227]
                    "
                >
                    {options.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>

                <ChevronDown
                    size={14}
                    className="
                        pointer-events-none absolute
                        right-3 top-1/2
                        -translate-y-1/2 text-gray-400
                    "
                />

            </div>
        </div>
    );
}


/* =====================================================
   ACTIVE FILTER PILL
===================================================== */

function FilterPill({ label, onRemove }) {
    return (
        <button
            type="button"
            onClick={onRemove}
            className="
                inline-flex max-w-full items-center gap-2
                rounded-full border border-[#E8D99A]/60
                bg-[#FBF7E8] px-3 py-1.5
                text-xs font-medium text-[#A88416]
                transition hover:bg-[#F5EDCF]
                dark:border-[#C9A227]/20
                dark:bg-[#102033]
                dark:text-[#E8C66A]
                dark:hover:bg-[#1A3048]
            "
        >
            <span className="truncate">{label}</span>
            <X size={12} className="shrink-0" />
        </button>
    );
}


/* =====================================================
   EMPTY STATE
===================================================== */

function EmptyState({ onClear }) {
    return (
        <div className="
            rounded-2xl border border-gray-200
            bg-white px-6 py-16 text-center
            dark:border-gray-800
            dark:bg-[#102033]
        ">

            <div className="
                mx-auto flex h-14 w-14
                items-center justify-center
                rounded-full bg-[#FBF7E8]
                dark:bg-[#C9A227]/10
            ">
                <Search
                    size={24}
                    className="text-[#A88416] dark:text-[#E8C66A]"
                />
            </div>

            <h3 className="mt-4 text-base font-bold text-gray-900 dark:text-white">
                No properties found
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500 dark:text-gray-400">
                We couldn&apos;t find any new listings matching your current search and
                filters.
            </p>

            <button
                type="button"
                onClick={onClear}
                className="
                    mt-5 rounded-lg
                    bg-[#034361] px-5 py-2.5
                    text-sm font-semibold text-white
                    transition hover:bg-[#022D42]
                    dark:bg-[#C9A227]
                    dark:text-[#071321]
                    dark:hover:bg-[#E8C66A]
                "
            >
                Clear Filters
            </button>

        </div>
    );
}




