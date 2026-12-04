
"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Search,
    SlidersHorizontal,
    MapPin,
    Sparkles,
    ArrowLeft,
} from "lucide-react";

import PropertyGrid from "@/component/properties/PropertyGrid";
import PropertyFilters from "@/component/properties/PropertyFilters";
import PropertySort from "@/component/properties/PropertySort";
import { parsePropertySearch } from "@/lib/propertySearch.mjs";
import AppLoadingScreen from "@/component/layout/AppLoadingScreen";

const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const pageConfig = {
    rent: {
        title: "Properties for Rent",
        description:
            "Find apartments, houses and serviced properties available for rent across Nigeria.",
    },
    sale: {
        title: "Properties for Sale",
        description:
            "Discover verified homes, apartments and investment properties for sale across Nigeria.",
    },
    "short-let": {
        title: "Short Let Properties",
        description:
            "Find comfortable short-let apartments and homes for your next stay.",
    },
    land: {
        title: "Land & Plots",
        description:
            "Explore verified residential, commercial and investment land opportunities.",
    },
    commercial: {
        title: "Commercial Properties",
        description:
            "Find offices, shops, warehouses and other commercial properties across Nigeria.",
    },
    "new-homes": {
        title: "New Homes",
        description:
            "Explore newly built homes and modern developments from trusted developers.",
    },
};

function normalizeListingType(value) {
    const normalized = String(value || "").toUpperCase().replace(/-/g, "_");

    if (normalized === "RENT" || normalized === "FOR RENT") return "rent";
    if (normalized === "SALE" || normalized === "FOR SALE") return "sale";
    if (normalized === "SHORT_LET" || normalized === "SHORT LET") {
        return "short-let";
    }

    return String(value || "").toLowerCase();
}

function normalizeProperty(property) {
    const images = Array.isArray(property.images)
        ? property.images
        : [];

    const image =
        property.image ||
        images.find((item) => item?.url)?.url ||
        null;

    const location = [
        property.address,
        property.city,
        property.state,
        property.country,
    ]
        .filter(Boolean)
        .filter((value, index, array) => array.indexOf(value) === index)
        .join(", ");

    return {
        ...property,
        id: property.id,
        title: property.title || "Untitled property",
        type: String(property.propertyType || property.type || "")
            .toLowerCase()
            .replace(/_/g, "-"),
        propertyType: String(property.propertyType || property.type || "")
            .toLowerCase()
            .replace(/_/g, "-"),
        listingType: normalizeListingType(property.listingType),
        location: location || "Location not specified",
        image,
        images,
        price: Number(property.price || 0),
        bedrooms: Number(property.bedrooms || 0),
        bathrooms: Number(property.bathrooms || 0),
        furnished:
            property.furnished === true
                ? "Furnished"
                : property.furnished === false
                    ? "Unfurnished"
                    : property.furnished || "",
        featured: Boolean(property.featured),
    };
}

function normalizeAgentRepost(repost) {
    const media = Array.isArray(repost.media) ? repost.media : [];

    const imageMedia = media.filter(
        (item) => String(item.mediaType || "").toUpperCase() !== "VIDEO"
    );

    const images = imageMedia
        .filter((item) => item?.url)
        .map((item) => ({
            url: item.url,
            altText: item.altText || repost.title || "Property image",
        }));

    const image = images[0]?.url || null;

    const location = [
        repost.address,
        repost.city,
        repost.state,
        repost.country,
    ]
        .filter(Boolean)
        .filter((value, index, array) => array.indexOf(value) === index)
        .join(", ");

    return {
        ...repost,
        id: repost.id,
        sourceType: "AGENT_REPOST",
        title: repost.title || "Untitled property",
        type: String(repost.type || "")
            .toLowerCase()
            .replace(/_/g, "-"),
        propertyType: String(repost.type || "")
            .toLowerCase()
            .replace(/_/g, "-"),
        listingType: normalizeListingType(repost.listingType),
        location: location || "Location not specified",
        image,
        images,
        media,
        price: Number(repost.price || 0),
        bedrooms: Number(repost.bedrooms || 0),
        bathrooms: Number(repost.bathrooms || 0),
        furnished:
            repost.furnished === true
                ? "Furnished"
                : repost.furnished === false
                    ? "Unfurnished"
                    : repost.furnished || "",
        createdAt: repost.publishedAt || repost.createdAt,
        featured: false,
    };
}
function parsePrice(value) {
    if (typeof value === "number") return value;

    return Number(String(value || "").replace(/[^0-9.]/g, "")) || 0;
}

function PropertiesPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [listingType, setListingType] = useState("");
    const [propertyCategory, setPropertyCategory] = useState("");

    const selectedState = searchParams.get("state") || "";
    const selectedCity = searchParams.get("city") || "";
    const verifiedOnly = searchParams.get("verified") === "true";

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState("");

    const [filters, setFilters] = useState({
        location: "",
        propertyType: "",
        minPrice: "",
        maxPrice: "",
        bedrooms: "",
        bathrooms: "",
        furnished: "",
    });

    const [sortBy, setSortBy] = useState("newest");
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    // Keep listing filters and natural-language search synchronized with URL navigation.
    useEffect(() => {
        let cancelled = false;

        Promise.resolve().then(() => {
            if (cancelled) return;

            setListingType(
                normalizeListingType(searchParams.get("listingType") || "")
            );
            setPropertyCategory(
                String(searchParams.get("type") || "")
                    .toLowerCase()
                    .replace(/_/g, "-")
            );

            const urlSearch = searchParams.get("search");
            if (urlSearch !== null) {
                setFilters((prev) => ({
                    ...prev,
                    location: urlSearch,
                }));
            }
        });

        return () => {
            cancelled = true;
        };
    }, [searchParams]);

    // Fetch live properties from Express.
    useEffect(() => {
        const controller = new AbortController();

        async function fetchProperties() {
            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({
                    limit: "50",
                    offset: "0",
                });

                if (selectedState) params.set("state", selectedState);
                if (selectedCity) params.set("city", selectedCity);
                if (verifiedOnly) params.set("verified", "true");

                if (listingType) {
                    params.set("listingType", listingType);
                }

                // These are actual PropertyType enum values.
                // "new-homes" is not a database enum value.
                if (propertyCategory && propertyCategory !== "new-homes") {
                    params.set("type", propertyCategory);
                }

                const response = await fetch(
                    `${API_URL}/api/properties?${params.toString()}`,
                    {
                        method: "GET",
                        signal: controller.signal,
                        headers: {
                            Accept: "application/json",
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error(
                        `Unable to load properties (${response.status}).`
                    );
                }

                const data = await response.json();

                if (!data.success || !Array.isArray(data.properties)) {
                    throw new Error("The properties API returned an unexpected response.");
                }

                let approvedReposts = [];

                if (!verifiedOnly) {
                    try {
                        const repostResponse = await fetch(
                            `${API_URL}/api/agent-reposts/public?${new URLSearchParams({
                                limit: "50",
                                page: "1",
                                ...(selectedState ? { state: selectedState } : {}),
                                ...(selectedCity ? { city: selectedCity } : {}),
                            }).toString()}`,
                            {
                                method: "GET",
                                signal: controller.signal,
                                headers: {
                                    Accept: "application/json",
                                },
                            }
                        );

                        if (repostResponse.ok) {
                            const repostData = await repostResponse.json();

                            if (
                                repostData.success &&
                                Array.isArray(repostData.reposts)
                            ) {
                                approvedReposts = repostData.reposts;
                            }
                        } else {
                            console.warn(
                                "Approved agent reposts could not be loaded:",
                                repostResponse.status
                            );
                        }
                    } catch (repostError) {
                        if (repostError.name === "AbortError") {
                            throw repostError;
                        }

                        console.warn(
                            "Approved agent reposts fetch error:",
                            repostError
                        );
                    }
                }

                setProperties([
                    ...data.properties.map((property) => ({
                        ...normalizeProperty(property),
                        sourceType: "PROPERTY",
                    })),
                    ...approvedReposts.map(normalizeAgentRepost),
                ]);
            } catch (err) {
                if (err.name === "AbortError") return;

                console.error("Properties fetch error:", err);
                setError(
                    "We couldn't load properties. Check your connection and try again."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                    setInitialLoading(false);
                }
            }
        }

        fetchProperties();

        return () => controller.abort();
    }, [listingType, propertyCategory, selectedState, selectedCity, verifiedOnly]);

    // Select the appropriate page heading.
    let configKey = listingType || propertyCategory || "rent";

    if (!pageConfig[configKey]) {
        configKey = "rent";
    }

    const config = verifiedOnly
        ? {
            title: "Verified Properties",
            description:
                "Explore properties verified by TALPLACE across Nigeria.",
        }
        : pageConfig[configKey];

    // Apply remaining UI filters and sorting to API data.
    const filteredProperties = useMemo(() => {
        let result = [...properties];
        const parsedSearch = parsePropertySearch(filters.location);

        if (listingType) {
            result = result.filter(
                (property) => property.listingType === listingType
            );
        }

        if (propertyCategory && propertyCategory !== "new-homes") {
            const selectedType = propertyCategory
                .toLowerCase()
                .replace(/_/g, "-")
                .replace(/\s+/g, "-");

            result = result.filter((property) => {
                const actualType = String(
                    property.propertyType || property.type || ""
                )
                    .toLowerCase()
                    .replace(/_/g, "-")
                    .replace(/\s+/g, "-");

                return actualType === selectedType;
            });
        }
        // Natural-language search criteria: budget, type, listing type,
        // bedrooms and location.
        if (parsedSearch.location) {
            const search = parsedSearch.location.toLowerCase();

            result = result.filter((property) => {
                const searchableText = [
                    property.title,
                    property.description,
                    property.location,
                    property.address,
                    property.city,
                    property.state,
                    property.country,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();

                return searchableText.includes(search);
            });
        }

        if (parsedSearch.propertyType) {
            const expectedType = parsedSearch.propertyType.toLowerCase();

            result = result.filter(
                (property) =>
                    String(property.propertyType || property.type || "")
                        .toLowerCase()
                        .replace(/_/g, "-") === expectedType.replace(/_/g, "-")
            );
        }

        if (parsedSearch.listingType) {
            const expectedListingType = normalizeListingType(
                parsedSearch.listingType
            );

            result = result.filter(
                (property) => property.listingType === expectedListingType
            );
        }

        if (parsedSearch.minPrice !== null) {
            result = result.filter((property) => {
                const price = parsePrice(property.price);
                return price > 0 && price >= parsedSearch.minPrice;
            });
        }

        if (parsedSearch.maxPrice !== null) {
            result = result.filter((property) => {
                const price = parsePrice(property.price);
                return price > 0 && price <= parsedSearch.maxPrice;
            });
        }

        if (parsedSearch.bedrooms !== null) {
            result = result.filter(
                (property) => Number(property.bedrooms || 0) >= parsedSearch.bedrooms
            );
        }

        if (filters.propertyType) {
            const selectedType = String(filters.propertyType)
                .toLowerCase()
                .replace(/_/g, "-");

            result = result.filter(
                (property) => property.propertyType === selectedType
            );
        }

        if (filters.bedrooms) {
            const minimum =
                filters.bedrooms === "5+"
                    ? 5
                    : Number(filters.bedrooms);

            result = result.filter(
                (property) => property.bedrooms >= minimum
            );
        }

        if (filters.bathrooms) {
            const minimum =
                filters.bathrooms === "5+"
                    ? 5
                    : Number(filters.bathrooms);

            result = result.filter(
                (property) => property.bathrooms >= minimum
            );
        }

        if (filters.minPrice !== "") {
            const minimum = parsePrice(filters.minPrice);

            result = result.filter(
                (property) => parsePrice(property.price) >= minimum
            );
        }

        if (filters.maxPrice !== "") {
            const maximum = parsePrice(filters.maxPrice);

            result = result.filter(
                (property) => parsePrice(property.price) <= maximum
            );
        }

        if (filters.furnished) {
            result = result.filter(
                (property) =>
                    String(property.furnished).toLowerCase() ===
                    String(filters.furnished).toLowerCase()
            );
        }

        if (sortBy === "price-low") {
            result.sort(
                (a, b) => parsePrice(a.price) - parsePrice(b.price)
            );
        }

        if (sortBy === "price-high") {
            result.sort(
                (a, b) => parsePrice(b.price) - parsePrice(a.price)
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
                    new Date(b.publishedAt || b.createdAt || 0).getTime() -
                    new Date(a.publishedAt || a.createdAt || 0).getTime()
            );
        }

        return result;
    }, [properties, listingType, propertyCategory, filters, sortBy]);

    if (initialLoading) {
        return <AppLoadingScreen message="Loading properties" />;
    }

    return (
        <main className="min-h-screen w-full bg-[#f6f8fa] text-[#172344] transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">
            {/* HERO */}
            <section className="relative w-full overflow-hidden bg-[#0b1220]">
                <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#034361]/30 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-blue-900/20 blur-3xl" />

                <div className="relative w-full px-3 py-5 sm:px-5 sm:py-7 lg:px-7 lg:py-9 xl:px-10">
                    <div className="mx-auto w-full max-w-[1600px] pt-12">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="group mb-7 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/15 active:scale-[0.98] lg:mb-9 lg:px-4 lg:py-3 lg:text-base"
                        >
                            <ArrowLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
                            <span>Back</span>
                        </button>

                        <div className="mx-auto max-w-4xl text-center">
                            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm lg:px-4 lg:py-2 lg:text-xs">
                                <MapPin size={14} />
                                Properties across Nigeria
                            </div>

                            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl xl:text-6xl">
                                {config.title}
                            </h1>

                            <p className="mx-auto mt-4 max-w-3xl text-sm font-medium leading-6 text-white/70 sm:text-base sm:leading-7 lg:mt-5 lg:text-lg lg:leading-8 xl:text-xl">
                                {config.description}
                            </p>
                        </div>

                        {/* Search */}
                        <div className="mx-auto mt-8 w-full max-w-6xl lg:mt-10">
                            <div className="flex flex-col gap-2 rounded-2xl border border-transparent bg-white p-2 shadow-[0_20px_60px_rgba(0,0,0,0.25)] transition-colors duration-300 dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:items-center lg:rounded-3xl lg:p-2.5">
                                <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 lg:px-4 lg:py-3">
                                    <Search size={21} className="shrink-0 text-[#034361] dark:text-[#C9A227] lg:size-[23px]" />
                                    <input
                                        type="text"
                                        placeholder="Search by location, area or property..."
                                        value={filters.location}
                                        onChange={(e) =>
                                            setFilters((prev) => ({
                                                ...prev,
                                                location: e.target.value,
                                            }))
                                        }
                                        className="w-full min-w-0 bg-transparent text-sm font-semibold text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500 lg:text-base"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            location: prev.location.trim(),
                                        }))
                                    }
                                    className="w-full shrink-0 rounded-xl bg-[#034361] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#02364e] active:scale-[0.99] dark:bg-[#C9A227] dark:text-[#081d4b] dark:hover:bg-[#d8b43c] sm:w-auto lg:px-9 lg:py-3.5 lg:text-base"
                                >
                                    Search
                                </button>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/60 lg:mt-4 lg:gap-x-5 lg:text-sm">
                                <span className="font-semibold text-white/40">Popular:</span>
                                {["Lekki", "Ikoyi", "Victoria Island", "Abuja"].map((location) => (
                                    <button
                                        key={location}
                                        type="button"
                                        onClick={() =>
                                            setFilters((prev) => ({
                                                ...prev,
                                                location,
                                            }))
                                        }
                                        className="font-medium transition hover:text-white"
                                    >
                                        {location}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* MAIN CONTENT */}
            <section className="w-full px-1.5 py-5 transition-colors duration-300 sm:px-5 sm:py-7 lg:px-7 lg:py-8 xl:px-10">
                <div className="mx-auto w-full max-w-[1800px]">
                    <div className="mb-5 lg:hidden">
                        <button
                            type="button"
                            onClick={() => setMobileFiltersOpen(true)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#172344] shadow-sm transition hover:border-[#034361]/30 dark:border-white/10 dark:bg-[#102033] dark:text-gray-100 dark:hover:border-[#C9A227]/50"
                        >
                            <SlidersHorizontal size={17} />
                            Filters
                        </button>
                    </div>

                    <div className="lg:h-[calc(100vh-32px)]">
                        <div className="grid h-full grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-7 xl:grid-cols-[290px_minmax(0,1fr)]">
                            <aside className="hidden h-full lg:block">
                                <div className="h-full max-h-[calc(100vh-32px)] overflow-y-auto pr-1">
                                    <PropertyFilters filters={filters} setFilters={setFilters} />
                                </div>
                            </aside>

                            <div className="min-w-0 lg:h-full lg:overflow-y-auto lg:pr-2">
                                <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-white/10 dark:bg-[#102033] sm:flex-row sm:items-center sm:justify-between lg:mb-6 lg:p-5">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#01163f]/5 dark:bg-white/5 lg:h-12 lg:w-12">
                                            <Sparkles size={18} className="text-[#034361] dark:text-[#C9A227] lg:size-[21px]" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-[#172344] dark:text-gray-100 lg:text-base xl:text-lg">
                                                {loading
                                                    ? "Loading properties..."
                                                    : `${filteredProperties.length} ${filteredProperties.length === 1 ? "property" : "properties"} found`}
                                            </p>
                                            <p className="mt-0.5 text-xs font-medium text-gray-400 dark:text-gray-400 lg:text-sm">
                                                Showing available listings
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                                        <span className="hidden text-xs font-semibold text-gray-400 dark:text-gray-400 sm:block lg:text-sm">
                                            Sort by
                                        </span>
                                        <PropertySort sortBy={sortBy} setSortBy={setSortBy} />
                                    </div>
                                </div>

                                {loading ? (
                                    <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-3">
                                        {Array.from({ length: 6 }).map((_, index) => (
                                            <div
                                                key={index}
                                                className="h-72 animate-pulse rounded-2xl bg-gray-200 dark:bg-white/10"
                                            />
                                        ))}
                                    </div>
                                ) : error ? (
                                    <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900 dark:bg-[#102033]">
                                        <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                                            {error}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => window.location.reload()}
                                            className="mt-4 rounded-xl bg-[#034361] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#C9A227] dark:text-[#081d4b]"
                                        >
                                            Try again
                                        </button>
                                    </div>
                                ) : filteredProperties.length > 0 ? (
                                    <PropertyGrid properties={filteredProperties} />
                                ) : (
                                    <div className="flex min-h-[400px] items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white transition-colors duration-300 dark:border-white/15 dark:bg-[#102033] lg:min-h-[500px]">
                                        <div className="px-5 text-center">
                                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-white/5 lg:h-16 lg:w-16">
                                                <Search size={24} className="text-gray-400 lg:size-[27px]" />
                                            </div>
                                            <h3 className="text-base font-bold text-[#172344] dark:text-gray-100 lg:text-xl">
                                                No properties found
                                            </h3>
                                            <p className="mt-1 text-sm font-medium text-gray-400 dark:text-gray-400 lg:text-base">
                                                Try adjusting your filters.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* MOBILE FILTER DRAWER */}
            {mobileFiltersOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                        onClick={() => setMobileFiltersOpen(false)}
                    />
                    <div className="absolute right-0 top-0 h-full w-[90%] max-w-sm overflow-y-auto bg-[#f6f8fa] p-4 shadow-2xl transition-colors duration-300 dark:bg-[#071321]">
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

// Suspense boundary required for useSearchParams during production builds.
export default function PropertiesPage() {
    return (
        <Suspense fallback={
            <AppLoadingScreen message="Loading properties" />
        }>
            <PropertiesPageContent />
        </Suspense>
    );
}



