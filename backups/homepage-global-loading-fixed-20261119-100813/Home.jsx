
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    MapPin,
    Heart,
    BedDouble,
    Bath,
    ShieldCheck,
    ArrowRight,
    ChevronDown,
    Search,
    ChevronLeft,
    ChevronRight,
    House,
    Building2,
    Hotel,
    Store,
    LandPlot,
    Warehouse,
    Castle,
    Users,
    Car,
    Zap,
    SlidersHorizontal,
    ArrowUpRight,
} from "lucide-react";

import { parsePropertySearch } from "@/lib/propertySearch.mjs";
import Image from "next/image";

const GOLD = "#C9A227";
const NAVY = "#01163F";



const initialFilters = {
    location: "",
    propertyType: "",
    minPrice: "",
    maxPrice: "",
    bedrooms: "",
};

const searchFields = [
    {
        key: "propertyType",
        label: "Property Type",
        placeholder: "Any property",
        options: [
            "Apartment",
            "House",
            "Duplex",
            "Penthouse",
            "Commercial",
            "Land",
        ],
    },
    {
        key: "bedrooms",
        label: "Bedrooms",
        placeholder: "Any",
        options: [
            "1 Bedroom",
            "2 Bedrooms",
            "3 Bedrooms",
            "4 Bedrooms",
            "5+ Bedrooms",
        ],
    },
];



const propertyCategoryDetails = {
    APARTMENT: {
        title: "Apartments",
        description: "Explore available apartments",
        image:
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80",
    },
    HOUSE: {
        title: "Houses",
        description: "Find your ideal home",
        image:
            "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
    },
    DUPLEX: {
        title: "Duplexes",
        description: "Discover spacious duplexes",
        image:
            "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=800&q=80",
    },
    LAND: {
        title: "Land & Plots",
        description: "Find land for your plans",
        image:
            "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80",
    },
    COMMERCIAL: {
        title: "Commercial Properties",
        description: "Spaces for your business",
        image:
            "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=80",
    },
    OFFICE: {
        title: "Office Spaces",
        description: "Find your next workspace",
        image:
            "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80",
    },
    OTHER: {
        title: "Other Properties",
        description: "Explore more property options",
        image:
            "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=800&q=80",
    },
};



const getPropertyLocation = (property) => {
    return [property.city, property.state]
        .filter(Boolean)
        .join(", ") || property.address || "Location not provided";
};

const groupPropertiesIntoCategories = (properties, selectedLocation = {}) => {
    const grouped = (Array.isArray(properties) ? properties : []).reduce(
        (groups, property) => {
            const type = String(
                property?.propertyType || property?.type || ""
            )
                .trim()
                .toUpperCase()
                .replace(/[\s-]+/g, "_");

            if (!propertyCategoryDetails[type]) return groups;

            if (!groups[type]) groups[type] = [];
            groups[type].push(property);

            return groups;
        },
        {}
    );

    const selectedState = String(selectedLocation?.state || "").trim();
    const selectedCity = String(selectedLocation?.city || "").trim();

    return Object.entries(propertyCategoryDetails).map(([type, details]) => {
        const items = grouped[type] || [];
        const state = selectedState || items[0]?.state || "";
        const city = selectedCity || items[0]?.city || "";

        return {
            type,
            title: details.title,
            description: details.description,
            count: items.length,
            image: items[0]?.images?.[0]?.url || details.image,
            location:
                [city, state].filter(Boolean).join(", ") ||
                (items[0] ? getPropertyLocation(items[0]) : "Explore across Nigeria"),
            state,
            city,
            href: type.toLowerCase(),
        };
    });
};

function normalizeHomepageRepost(repost) {
    const media = Array.isArray(repost.media) ? repost.media : [];

    const images = media
        .filter((item) => String(item?.mediaType || "").toUpperCase() !== "VIDEO")
        .filter((item) => item?.url)
        .map((item) => ({
            url: item.url,
            altText: item.altText || repost.title || "Property image",
        }));

    const propertyType = String(repost.type || "OTHER")
        .toUpperCase()
        .replace(/-/g, "_");

    return {
        ...repost,
        sourceType: "AGENT_REPOST",
        type: propertyType,
        propertyType,
        images,
        media,
        price: Number(repost.price || 0),
        bedrooms: Number(repost.bedrooms || 0),
        bathrooms: Number(repost.bathrooms || 0),
    };
}

function matchesHomepageSearch(property, params) {
    const propertyType = params.get("propertyType");
    const listingType = params.get("listingType");
    const location = params.get("location");

    const actualType = String(property.propertyType || property.type || "")
        .toUpperCase()
        .replace(/-/g, "_");

    if (propertyType && actualType !== propertyType) return false;

    if (listingType) {
        const actualListingType = String(property.listingType || "")
            .toLowerCase()
            .replace(/_/g, "-");

        const expectedListingType = listingType
            .toLowerCase()
            .replace(/_/g, "-");

        if (actualListingType !== expectedListingType) return false;
    }

    if (location) {
        const searchableText = [
            property.title,
            property.description,
            property.address,
            property.city,
            property.state,
            property.country,
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        if (!searchableText.includes(location.toLowerCase())) return false;
    }

    const price = Number(property.price || 0);

    if (params.has("minPrice") && price < Number(params.get("minPrice"))) {
        return false;
    }

    if (params.has("maxPrice") && price > Number(params.get("maxPrice"))) {
        return false;
    }

    if (
        params.has("bedrooms") &&
        Number(property.bedrooms || 0) < Number(params.get("bedrooms"))
    ) {
        return false;
    }

    return true;
}



const getCategoryIcon = (category) => {
    const value = `${category.title || ""} ${category.type || ""}`.toLowerCase();

    if (value.includes("apartment") || value.includes("flat")) {
        return Building2;
    }

    if (value.includes("hotel") || value.includes("shortlet")) {
        return Hotel;
    }

    if (value.includes("land") || value.includes("plot")) {
        return LandPlot;
    }

    if (value.includes("shop") || value.includes("commercial")) {
        return Store;
    }

    if (value.includes("warehouse") || value.includes("industrial")) {
        return Warehouse;
    }

    if (value.includes("duplex") || value.includes("mansion")) {
        return Castle;
    }

    return House;
};



// Suggested locations
const locationOptions = [
    "Lagos",
    "Lekki",
    "Ajah",
    "Victoria Island",
    "Ikoyi",
    "Ikeja",
    "Surulere",
    "Yaba",
    "Abuja",
    "Port Harcourt",
    "Ibadan",
    "Kano",
    "Enugu",
    "Benin City",
    "Uyo",
    "Owerri",
];

// Minimum price suggestions
const minPriceOptions = [
    { label: "Any minimum price", value: "" },
    { label: "₦100,000", value: "100000" },
    { label: "₦250,000", value: "250000" },
    { label: "₦500,000", value: "500000" },
    { label: "₦1,000,000", value: "1000000" },
    { label: "₦2,000,000", value: "2000000" },
    { label: "₦5,000,000", value: "5000000" },
    { label: "₦10,000,000", value: "10000000" },
    { label: "₦20,000,000", value: "20000000" },
    { label: "₦50,000,000", value: "50000000" },
];

// Maximum price suggestions
const maxPriceOptions = [
    { label: "Any maximum price", value: "" },
    { label: "₦500,000", value: "500000" },
    { label: "₦1,000,000", value: "1000000" },
    { label: "₦2,000,000", value: "2000000" },
    { label: "₦5,000,000", value: "5000000" },
    { label: "₦10,000,000", value: "10000000" },
    { label: "₦20,000,000", value: "20000000" },
    { label: "₦50,000,000", value: "50000000" },
    { label: "₦100,000,000", value: "100000000" },
    { label: "₦500,000,000", value: "500000000" },
];


// Reusable searchable and editable dropdown
function SearchableSelect({
    label,
    value,
    options = [],
    placeholder = "Select or enter a value",
    onChange,
    icon: Icon,
    type = "text",
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState(value || "");
    const containerRef = useRef(null);

    useEffect(() => {
        setSearch(value || "");
    }, [value]);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    const filteredOptions = options.filter((option) => {
        const optionLabel =
            typeof option === "object" ? option.label : option;

        return String(optionLabel)
            .toLowerCase()
            .includes(search.toLowerCase());
    });

    const handleInputChange = (event) => {
        const newValue = event.target.value;
        setSearch(newValue);
        onChange(newValue);
        setIsOpen(true);
    };

    const handleSelect = (option) => {
        const selectedValue =
            typeof option === "object" ? option.value : option;

        setSearch(String(selectedValue));
        onChange(String(selectedValue));
        setIsOpen(false);
    };

    return (
        <div className="relative min-w-0" ref={containerRef}>
            <label className="mb-2 block text-xs font-bold text-gray-500">
                {label}
            </label>

            <div className="relative">
                {Icon && (
                    <Icon
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#C9A227]"
                    />
                )}

                <input
                    type={type}
                    value={search}
                    placeholder={placeholder}
                    onChange={handleInputChange}
                    onFocus={() => setIsOpen(true)}
                    onClick={() => setIsOpen(true)}
                    className={`h-12 w-full rounded-xl border border-gray-200 bg-white ${Icon ? "pl-9" : "pl-3"
                        } pr-10 text-sm text-[#01163F] outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20`}
                    autoComplete="off"
                />

                <button
                    type="button"
                    onClick={() => setIsOpen((previous) => !previous)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    aria-label={`Toggle ${label} suggestions`}
                >
                    <ChevronDown
                        size={16}
                        className={`transition-transform ${isOpen ? "rotate-180" : ""
                            }`}
                    />
                </button>
            </div>

            {isOpen && (
                <div className="absolute left-0 top-[calc(100%+8px)] z-[60] max-h-60 w-full overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl">
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((option, index) => {
                            const optionLabel =
                                typeof option === "object"
                                    ? option.label
                                    : option;

                            const optionValue =
                                typeof option === "object"
                                    ? option.value
                                    : option;

                            return (
                                <button
                                    key={`${optionValue}-${index}`}
                                    type="button"
                                    onClick={() => handleSelect(option)}
                                    className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-amber-50 ${String(value) === String(optionValue)
                                        ? "bg-amber-50 font-bold text-[#01163F]"
                                        : "text-gray-600"
                                        }`}
                                >
                                    {optionLabel}
                                </button>
                            );
                        })
                    ) : (
                        <p className="px-3 py-3 text-sm text-gray-400">
                            No matching suggestions.
                        </p>
                    )}

                    {search.trim() &&
                        !filteredOptions.some((option) => {
                            const optionValue =
                                typeof option === "object"
                                    ? option.value
                                    : option;

                            return (
                                String(optionValue).toLowerCase() ===
                                search.trim().toLowerCase()
                            );
                        }) && (
                            <button
                                type="button"
                                onClick={() => {
                                    onChange(search.trim());
                                    setIsOpen(false);
                                }}
                                className="mt-1 w-full rounded-lg border-t border-gray-100 px-3 py-2.5 text-left text-sm font-semibold text-[#01163F] hover:bg-amber-50"
                            >
                                Use "{search.trim()}"
                            </button>
                        )}
                </div>
            )}
        </div>
    );
}

// Main Property Search

function PropertySearch({
    onSearch,
    onSearchStart,
    loading = false,
}) {
    const [listingType, setListingType] = useState("rent");
    const [filters, setFilters] = useState(initialFilters);
    const [isExpanded, setIsExpanded] = useState(false);

    const listingTypes = [
        { label: "Rent", value: "rent" },
        { label: "Buy", value: "sale" },
        { label: "Shortlet", value: "shortlet" },
    ];

    const updateFilter = (key, value) => {
        setFilters((previous) => ({
            ...previous,
            [key]: value,
        }));
    };

    const handleSearch = (event) => {
        event.preventDefault();

        onSearchStart?.();

        const params = new URLSearchParams();
        const parsedSearch = parsePropertySearch(filters.location);

        // Send the backend-supported listing type.
        params.set("listingType", listingType);

        Object.entries(filters).forEach(([key, value]) => {
            if (
                value === undefined ||
                value === null ||
                String(value).trim() === ""
            ) {
                return;
            }

            if (key === "minPrice" || key === "maxPrice") {
                const amount = String(value).replace(/[^\d.]/g, "");

                if (amount) {
                    params.set(key, amount);
                }
            } else if (key === "bedrooms") {
                const bedrooms = parseInt(value, 10);

                if (!Number.isNaN(bedrooms)) {
                    params.set(key, String(bedrooms));
                }
            } else if (key === "propertyType") {
                params.set(
                    key,
                    String(value).trim().toUpperCase().replace(/[\s-]+/g, "_")
                );
            } else if (key === "location") {
                params.set(key, String(value).trim());
            } else {
                params.set(key, String(value).trim());
            }
        });

        // Use the parsed location when available.
        if (parsedSearch.location) {
            params.set("location", parsedSearch.location);
        }

        if (parsedSearch.propertyType && !filters.propertyType) {
            params.set("propertyType", parsedSearch.propertyType);
        }

        if (parsedSearch.bedrooms && !filters.bedrooms) {
            params.set("bedrooms", String(parsedSearch.bedrooms));
        }

        if (parsedSearch.minPrice !== null && !filters.minPrice) {
            params.set("minPrice", String(parsedSearch.minPrice));
        }

        if (parsedSearch.maxPrice !== null && !filters.maxPrice) {
            params.set("maxPrice", String(parsedSearch.maxPrice));
        }

        onSearch?.(params);
    };

    return (
        <form
            onSubmit={handleSearch}
            className="relative z-20 -mt-9 w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:-mt-10 sm:p-5 lg:-mt-16 lg:p-6"
        >
            {/* Heading and listing type */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-gray-400">
                        Find your place
                    </p>

                    <h3 className="mt-1 text-lg font-extrabold text-[#01163F] sm:text-xl">
                        Search Properties
                    </h3>
                </div>

                <div className="flex flex-wrap rounded-xl bg-gray-100 p-1">
                    {listingTypes.map((type) => (
                        <button
                            key={type.value}
                            type="button"
                            onClick={() => setListingType(type.value)}
                            aria-pressed={listingType === type.value}
                            className={`rounded-lg px-4 py-2 text-sm font-bold transition sm:px-5 ${listingType === type.value
                                ? "bg-[#01163F] text-white shadow-sm"
                                : "text-gray-500 hover:text-[#01163F]"
                                }`}
                        >
                            {type.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Mobile filters button */}
            <button
                type="button"
                onClick={() => setIsExpanded((previous) => !previous)}
                aria-expanded={isExpanded}
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#C9A227]/50 bg-amber-50 px-4 text-sm font-bold text-[#01163F] transition hover:bg-amber-100 lg:hidden"
            >
                <SlidersHorizontal size={17} />

                {isExpanded ? "Hide Filters" : "Show Filters"}

                <ChevronDown
                    size={17}
                    className={`transition-transform ${isExpanded ? "rotate-180" : ""
                        }`}
                />
            </button>

            {/* Search fields */}
            <div
                className={`${isExpanded ? "mt-5 block" : "hidden"
                    } lg:mt-5 lg:block`}
            >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {/* Location */}
                    <SearchableSelect
                        label="Location"
                        value={filters.location}
                        placeholder="Search or enter location"
                        icon={MapPin}
                        options={locationOptions}
                        onChange={(value) =>
                            updateFilter("location", value)
                        }
                    />

                    {/* Minimum price */}
                    <SearchableSelect
                        label="Minimum Price"
                        value={filters.minPrice}
                        placeholder="Enter minimum price"
                        type="number"
                        options={minPriceOptions}
                        onChange={(value) =>
                            updateFilter("minPrice", value)
                        }
                    />

                    {/* Maximum price */}
                    <SearchableSelect
                        label="Maximum Price"
                        value={filters.maxPrice}
                        placeholder="Enter maximum price"
                        type="number"
                        options={maxPriceOptions}
                        onChange={(value) =>
                            updateFilter("maxPrice", value)
                        }
                    />

                    {/* Other property filters */}
                    {searchFields.map((field) => (
                        <SearchableSelect
                            key={field.key}
                            label={field.label}
                            value={filters[field.key]}
                            placeholder={field.placeholder}
                            options={field.options}
                            onChange={(value) =>
                                updateFilter(field.key, value)
                            }
                        />
                    ))}
                </div>

                {/* Search actions */}
                <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <button
                        type="button"
                        onClick={() => {
                            setFilters(initialFilters);
                            setListingType("rent");
                        }}
                        className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-[#01163F]"
                    >
                        <SlidersHorizontal size={15} />
                        Clear filters
                    </button>

                    <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-7 text-sm font-extrabold text-[#01163F] transition hover:bg-[#B58F1E] disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[190px]"
                    >
                        <Search size={17} />

                        {loading ? "Searching..." : "Search Properties"}

                        {!loading && <ArrowRight size={16} />}
                    </button>
                </div>
            </div>
        </form>
    );
}


const PLACEHOLDER_IMAGE = "/images/property-placeholder.jpg";

function getPropertyImage(property) {
    const firstImage = Array.isArray(property?.images)
        ? property.images.find((image) =>
            typeof image === "string"
                ? Boolean(image)
                : Boolean(image?.url)
        )
        : null;

    const imageUrl =
        typeof firstImage === "string"
            ? firstImage
            : firstImage?.url;

    return imageUrl || property?.image || PLACEHOLDER_IMAGE;
}

function formatPrice(price, currency = "NGN") {
    if (price === null || price === undefined || price === "") {
        return "Price on request";
    }

    if (typeof price === "string" && !Number.isFinite(Number(price))) {
        return price;
    }

    const amount = Number(price);

    if (!Number.isFinite(amount)) return "Price on request";

    try {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency,
            maximumFractionDigits: 0,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString("en-NG")}`;
    }
}

function formatLabel(value) {
    if (!value) return "";

    return String(value)
        .replaceAll("_", " ")
        .replaceAll("-", " ")
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase());
}





function getLocation(property) {
    if (property?.location) return property.location;

    return [
        property?.address,
        property?.city,
        property?.state,
        property?.country,
    ]
        .filter(Boolean)
        .filter((value, index, values) => values.indexOf(value) === index)
        .join(", ") || "Location not provided";
}

function PropertyCard({
    property,
    detailsBasePath = "/properties",
    saved: controlledSaved,
    onSave,
}) {
    if (!property) return null;

    const {
        id,
        title,
        listingType,
        type,
        propertyType,
        verified,
        featured,
        isQuickSale,
        isNewHome,
        added,
        createdAt,
        beds,
        bedrooms,
        baths,
        bathrooms,
        parking,
        parkingSpaces,
        price,
        currency = "NGN",
        period,
        pricePeriod,
        priceNegotiable,
    } = property;

    const isControlled = typeof controlledSaved === "boolean";
    const saved = isControlled ? controlledSaved : false;

    const image = getPropertyImage(property);
    const location = getLocation(property);

    const displayListingType = formatLabel(listingType);
    const displayPropertyType = formatLabel(propertyType || type);
    const displayPrice = formatPrice(price, currency);

    const displayPeriod = pricePeriod || period;
    const displayBeds = beds ?? bedrooms;
    const displayBaths = baths ?? bathrooms;
    const displayParking = parking ?? parkingSpaces;

    const displayAdded =
        added ||
        (createdAt
            ? `Added ${new Date(createdAt).toLocaleDateString("en-NG", {
                day: "numeric",
                month: "short",
                year: "numeric",
            })}`
            : "");

    const detailsHref = property.sourceType === "AGENT_REPOST"
        ? `/agent-reposts/${id}`
        : `${detailsBasePath}/${id}`;

    const handleSave = (event) => {
        event.preventDefault();
        event.stopPropagation();

        onSave?.(property, !saved);
    };
    return (
        <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition duration-300 hover:shadow-lg dark:border-white/10 dark:bg-[#102033] dark:hover:shadow-black/20 sm:rounded-2xl sm:hover:-translate-y-1">

            {/* IMAGE */}
            <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[4/3]">
                <Link
                    href={detailsHref}
                    className="absolute inset-0"
                    aria-label={`View ${title || "property"} details`}
                >
                    <img
                        src={image}
                        alt={title || "Property"}
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        loading="lazy"
                        decoding="async"
                    />
                </Link>

                {/* BADGES */}
                <div className="pointer-events-none absolute left-2.5 right-12 top-2.5 z-[1] flex flex-wrap items-center gap-1.5 sm:left-3 sm:right-14 sm:top-3 sm:gap-2">

                    {(isNewHome || added) && (
                        <span className="rounded-md bg-[#034361] px-2.5 py-1.5 text-[10px] font-bold text-white">
                            NEW
                        </span>
                    )}

                    {featured && (
                        <span className="rounded-md bg-[#C9A227] px-2.5 py-1.5 text-[10px] font-bold text-white">
                            FEATURED
                        </span>
                    )}



                </div>

                {verified && (
                    <span className=" absolute right-2.5 -top-4 z-10 flex items-center justify-center  sm:right-3 sm:-top-4 ">
                        <Image
                            src="/verify6.png"
                            alt="Verified property"
                            width={105}
                            height={48}
                            className="h-13 w-auto object-cover"
                            style={{ width: "auto", height: "auto" }}
                        />
                    </span>
                )}

                {/* DATE */}
                {displayAdded && (
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-[1] max-w-[calc(100%-20px)] truncate rounded-md bg-black/60 px-2.5 py-1.5 text-[10px] font-medium text-white backdrop-blur-sm sm:bottom-3 sm:left-3">
                        {displayAdded}
                    </span>
                )}
            </div>

            {/* CONTENT */}
            <div className="flex flex-1 flex-col p-3.5 sm:p-4 md:p-5">

                {/* LISTING TYPE */}
                <div className="flex item-center justify-between">
                    <div className="mb-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        {displayListingType && (
                            <span className="text-xs font-semibold uppercase tracking-wide text-[#A88416] dark:text-[#E5C65B] sm:text-sm">
                                {displayListingType}
                            </span>
                        )}

                        {displayListingType && displayPropertyType && (
                            <span className="h-1 w-1 shrink-0 rounded-full bg-gray-300 dark:bg-gray-600" />
                        )}

                        {displayPropertyType && (
                            <span className="min-w-0 break-words text-xs text-gray-400 dark:text-gray-500 sm:text-sm">
                                {displayPropertyType}
                            </span>
                        )}
                    </div>

                    {isQuickSale && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1.5 text-[10px] font-bold text-white">
                            <Zap size={12} />
                            Quick Sale
                        </span>
                    )}
                </div>

                {/* TITLE */}
                <h3 className="line-clamp-2 text-base font-bold leading-snug text-gray-900 dark:text-white sm:text-lg lg:text-xl">
                    {title || "Untitled property"}
                </h3>



                {/* FEATURES */}
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-white/10 dark:text-gray-400 sm:mt-4 sm:gap-x-4 sm:pt-4 sm:text-sm">
                    {displayBeds !== null && displayBeds !== undefined && (
                        <span className="inline-flex items-center gap-1.5">
                            <BedDouble size={15} className="shrink-0 text-[#034361] dark:text-[#D4AF37]" />
                            <span>{displayBeds} Beds</span>
                        </span>
                    )}

                    {displayBaths !== null && displayBaths !== undefined && (
                        <span className="inline-flex items-center gap-1.5">
                            <Bath size={15} className="shrink-0 text-[#034361] dark:text-[#D4AF37]" />
                            <span>{displayBaths} Baths</span>
                        </span>
                    )}

                    {displayParking !== null && displayParking !== undefined && (
                        <span className="inline-flex items-center gap-1.5">
                            <Car size={15} className="shrink-0 text-[#034361] dark:text-[#D4AF37]" />
                            <span>{displayParking} Parking</span>
                        </span>
                    )}
                </div>

                {/* PRICE AND ACTION */}
                <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:pt-5">
                    <div className="min-w-0">
                        <p className="break-words text-lg font-bold text-[#034361] dark:text-[#E5C65B] sm:text-xl">
                            {displayPrice}
                        </p>


                    </div>

                    <Link
                        href={detailsHref}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#034361] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#02364e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034361] focus-visible:ring-offset-2 dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E5C65B] sm:w-auto sm:shrink-0 sm:rounded-xl sm:px-3.5 md:px-4"
                    >
                        <span>View Property</span>
                        <ArrowUpRight size={16} className="shrink-0" />
                    </Link>
                </div>
            </div>
        </article>
    );
}




function PropertyCategories({
    categories,
    loading,
    location,
    error,
    hasSearched,
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [visibleCount, setVisibleCount] = useState(2);
    const [selectedCategory, setSelectedCategory] = useState(null);

    useEffect(() => {
        const updateVisibleCount = () => {
            const nextCount =
                window.innerWidth >= 1280 ? 5 :
                    window.innerWidth >= 640 ? 3 : 2;

            setVisibleCount(nextCount);
        };
        updateVisibleCount();
        window.addEventListener("resize", updateVisibleCount);

        return () => {
            window.removeEventListener("resize", updateVisibleCount);
        };
    }, []);

    useEffect(() => {
        setCurrentIndex(0);
        setSelectedCategory(null);
    }, [categories]);

    const maxIndex = Math.max(0, categories.length - visibleCount);
    const safeCurrentIndex = Math.min(currentIndex, maxIndex);

    const next = () => {
        setCurrentIndex((previous) =>
            Math.min(previous + 1, maxIndex)
        );
    };

    const previous = () => {
        setCurrentIndex((previous) =>
            Math.max(previous - 1, 0)
        );
    };

    return (
        <section className="mx-auto mt-8 w-full max-w-[1600px] px-4 sm:mt-10 sm:px-6 lg:px-10">

            {/* Heading */}
            <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                    <div className="mb-2 flex items-center gap-2">
                        <span className="h-px w-7 bg-[#B58F1E]" />

                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B58F1E] sm:text-xs">
                            Explore by category
                        </p>
                    </div>

                    <h2 className="text-xl font-bold tracking-tight text-[#01163F] sm:text-2xl lg:text-3xl">
                        {hasSearched
                            ? `Properties ${location ? `in ${location}` : "Available"}`
                            : "Explore Property Categories"}
                    </h2>

                    <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                        {hasSearched
                            ? "Choose a property category to explore matching listings."
                            : "Discover different property types available on TalPlace."}
                    </p>
                </div>

                {/* Navigation */}
                <div className="flex shrink-0 gap-2">
                    <button
                        type="button"
                        onClick={previous}
                        disabled={safeCurrentIndex === 0}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-[#01163F] transition hover:border-[#C9A227] disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Previous categories"
                    >
                        <ChevronLeft size={16} />
                    </button>

                    <button
                        type="button"
                        onClick={next}
                        disabled={safeCurrentIndex >= maxIndex}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-[#01163F] transition hover:border-[#C9A227] disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Next categories"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            {/* Loading */}
            {loading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((item) => (
                        <div
                            key={item}
                            className="h-28 animate-pulse rounded-xl bg-gray-100"
                        />
                    ))}
                </div>
            ) : error ? (
                <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
                    {error}
                </div>
            ) : hasSearched && categories.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-10 text-center">
                    <h3 className="font-bold text-[#01163F]">
                        No matching categories found
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                        Try another location or adjust your filters.
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden">
                    <div
                        className="flex gap-2 transition-transform duration-500 ease-in-out"
                        style={{
                            transform: `translateX(calc(-${safeCurrentIndex * (100 / visibleCount)}% - ${safeCurrentIndex * 8}px))`,
                        }}
                    >
                        {categories.map((category) => {
                            const CategoryIcon = getCategoryIcon(category);
                            const isSelected =
                                selectedCategory === category.type;

                            return (
                                <Link
                                    key={category.type}
                                    href={`/properties?${new URLSearchParams({
                                        type: String(category.type || "")
                                            .trim()
                                            .toLowerCase()
                                            .replace(/_/g, "-"),
                                    }).toString()}`}
                                    onClick={() =>
                                        setSelectedCategory(category.type)
                                    }
                                    aria-current={
                                        isSelected ? "page" : undefined
                                    }
                                    className={`group flex w-[calc(50%-6px)] shrink-0 flex-col items-center justify-center rounded-xl border px-2 py-3 text-center transition-all duration-300 sm:w-[calc(33.333%-8px)] xl:w-[calc(20%-10px)] ${isSelected
                                        ? "border-[#0866FF] bg-[#0866FF] shadow-md"
                                        : "border-gray-100 bg-white shadow-sm hover:-translate-y-1 hover:border-[#0866FF] hover:shadow-md"
                                        }`}
                                >
                                    {/* Icon */}
                                    <div
                                        className={`flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300 ${isSelected
                                            ? "bg-white/15 text-white"
                                            : "bg-blue-50 text-[#0866FF] group-hover:bg-[#0866FF] group-hover:text-white"
                                            }`}
                                    >
                                        <CategoryIcon
                                            size={25}
                                            strokeWidth={1.8}
                                        />
                                    </div>

                                    {/* Category name */}
                                    <h3
                                        className={`mt-3 text-sm font-bold transition-colors ${isSelected
                                            ? "text-white"
                                            : "text-[#01163F] group-hover:text-[#0866FF]"
                                            }`}
                                    >
                                        {category.title}
                                    </h3>

                                    {/* Explore link */}
                                    <p
                                        className={`mt-1 flex items-center gap-1 text-[11px] font-semibold ${isSelected
                                            ? "text-white"
                                            : "text-[#B58F1E]"
                                            }`}
                                    >
                                        Explore category
                                        <ArrowRight size={12} />
                                    </p>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}



export default function HomeHero() {
    const [heroSlides, setHeroSlides] = useState([]);
    const [heroIndex, setHeroIndex] = useState(0);
    const [agentIndex, setAgentIndex] = useState(0);
    const [heroSlidesLoading, setHeroSlidesLoading] = useState(true);
    const [categoryProperties, setCategoryProperties] = useState([]);
    const [categoryLocation, setCategoryLocation] = useState("");
    const [categoryLoading, setCategoryLoading] = useState(false);
    const [categoryError, setCategoryError] = useState("");
    const [hasSearched, setHasSearched] = useState(false);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [locationReady, setLocationReady] = useState(false);
    const [featuredProperties, setFeaturedProperties] = useState([]);
    const [verifiedPropertyFeed, setVerifiedPropertyFeed] = useState([]);
    const [topAgents, setTopAgents] = useState([]);












    // Use the first active admin slide as the homepage slide.
    const activeHeroSlide = heroSlides[0] || null;

    // Get all uploaded images belonging to that slide.
    const heroImagesList = Array.isArray(activeHeroSlide?.images)
        ? activeHeroSlide.images.filter(
            (image) => typeof image === "string" && image.trim() !== ""
        )
        : [];

    // Number of images uploaded in the admin.
    const imageCount = heroImagesList.length;

    // Hero displays images in forward order.
    const heroImage = imageCount > 0
        ? heroImagesList[heroIndex % imageCount]
        : "";

    // Feature Home displays the next image in the same image collection.
    const featureHomeImage = imageCount > 0
        ? heroImagesList[(heroIndex + 1) % imageCount]
        : "";



    const handlePropertySearch = useCallback(async (params) => {
        const API_URL = (
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
        ).replace(/\/+$/, "");

        const requestParams = new URLSearchParams(params);

        requestParams.set("limit", "50");
        requestParams.set("page", "1");
        const explicitLocation = Boolean(
            requestParams.get("location")?.trim()
        );

        if (!explicitLocation) {
            const state = String(selectedLocation?.state || "").trim();
            const city = String(selectedLocation?.city || "").trim();

            if (state) requestParams.set("state", state);
            else requestParams.delete("state");

            if (city) requestParams.set("city", city);
            else requestParams.delete("city");
        }

        setHasSearched(true);
        setCategoryLoading(true);
        setCategoryError("");

        try {
            const response = await fetch(
                `${API_URL}/api/properties?${requestParams.toString()}`,
                { cache: "no-store" }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    result.error ||
                    `Property search failed (${response.status})`
                );
            }

            const ordinaryProperties = (
                Array.isArray(result)
                    ? result
                    : result.properties || result.data || []
            ).map((property) => ({
                ...property,
                sourceType: property.sourceType || "PROPERTY",
            }));

            let approvedReposts = [];
            const repostParams = new URLSearchParams(requestParams);
            repostParams.set("limit", "50");
            repostParams.set("page", "1");

            try {
                const repostResponse = await fetch(
                    `${API_URL}/api/agent-reposts/public?${repostParams.toString()}`,
                    {
                        headers: { Accept: "application/json" },
                        cache: "no-store",
                    }
                );

                if (repostResponse.ok) {
                    const repostData = await repostResponse.json();

                    const repostItems = Array.isArray(repostData)
                        ? repostData
                        : repostData.reposts || repostData.data || [];

                    if (Array.isArray(repostItems)) {
                        approvedReposts = repostItems
                            .map(normalizeHomepageRepost)
                            .filter((property) =>
                                matchesHomepageSearch(property, requestParams)
                            );
                    }
                } else {
                    console.warn(
                        "Approved agent reposts could not be loaded:",
                        repostResponse.status
                    );
                }
            } catch (repostError) {
                console.warn(
                    "Approved agent reposts could not be loaded:",
                    repostError
                );
            }

            setCategoryProperties([
                ...ordinaryProperties,
                ...approvedReposts,
            ]);

            const effectiveLocation = requestParams.get("location") ||
                [
                    requestParams.get("city"),
                    requestParams.get("state"),
                ].filter(Boolean).join(", ");

            setCategoryLocation(effectiveLocation || "All locations");
        } catch (error) {
            console.error("Category search error:", error);
            setCategoryError(error.message);
            setCategoryProperties([]);
        } finally {
            setCategoryLoading(false);
        }
    }, [selectedLocation]);




    useEffect(() => {
        const API_URL = (
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
        ).replace(/\/+$/, "");

        const controller = new AbortController();

        async function loadHeroSlides() {
            try {
                setHeroSlidesLoading(true);

                const response = await fetch(
                    `${API_URL}/api/hero-slides`,
                    {
                        signal: controller.signal,
                        headers: { Accept: "application/json" },
                        cache: "no-store",
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || `Hero slides failed (${response.status})`
                    );
                }

                const slides = Array.isArray(data.slides)
                    ? data.slides.filter(
                        (slide) =>
                            slide &&
                            Array.isArray(slide.images) &&
                            slide.images.some(
                                (image) =>
                                    typeof image === "string" &&
                                    image.trim()
                            )
                    )
                    : [];

                if (!controller.signal.aborted) {
                    setHeroSlides(slides);
                    setHeroIndex(0);
                }
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Homepage hero slides could not be loaded:", error);
                    setHeroSlides([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setHeroSlidesLoading(false);
                }
            }
        }

        loadHeroSlides();

        return () => controller.abort();
    }, []);



    useEffect(() => {
        const readStoredLocation = () => {
            try {
                const stored = localStorage.getItem("talplace-selected-location");
                setSelectedLocation(stored ? JSON.parse(stored) : {});
            } catch {
                setSelectedLocation({});
            }

            setLocationReady(true);
        };

        const handleLocationChange = () => {
            readStoredLocation();
        };

        readStoredLocation();

        window.addEventListener(
            "talplace:location-change",
            handleLocationChange
        );

        return () => {
            window.removeEventListener(
                "talplace:location-change",
                handleLocationChange
            );
        };
    }, []);

    useEffect(() => {
        // Wait until the saved location has been loaded.
        if (!locationReady) return;

        // Do not automatically search properties here.
        // Search should only happen when the user submits PropertySearch.
    }, [locationReady]);

    useEffect(() => {
        const API_URL = (
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
        ).replace(/\/+$/, "");

        const controller = new AbortController();

        async function loadHomepagePropertyFeeds() {
            const loadFeed = async (filter) => {
                // Load every page of the public property feed.
                const allProperties = [];
                let pageNumber = 1;

                while (true) {
                    const params = new URLSearchParams({
                        limit: "50",
                        page: String(pageNumber),
                    });

                    params.set(filter, "true");

                    const response = await fetch(
                        `${API_URL}/api/properties?${params.toString()}`,
                        {
                            signal: controller.signal,
                            headers: { Accept: "application/json" },
                            cache: "no-store",
                        }
                    );

                    if (!response.ok) {
                        throw new Error(`Property feed failed (${response.status})`);
                    }

                    const data = await response.json();

                    const pageProperties = Array.isArray(data)
                        ? data
                        : data.properties || data.data || [];

                    allProperties.push(...pageProperties);

                    const pagination = Array.isArray(data)
                        ? null
                        : data.pagination;

                    if (!pagination?.hasNextPage) break;

                    pageNumber += 1;

                    if (
                        pagination.totalPages &&
                        pageNumber > pagination.totalPages
                    ) {
                        break;
                    }
                }

                return allProperties;
            };

            const [featuredResult, verifiedResult] = await Promise.allSettled([
                loadFeed("featured"),
                loadFeed("verified"),
            ]);

            if (controller.signal.aborted) return;

            setFeaturedProperties(
                featuredResult.status === "fulfilled"
                    ? featuredResult.value.slice(0, 4)
                    : []
            );

            setVerifiedPropertyFeed(
                verifiedResult.status === "fulfilled"
                    ? verifiedResult.value
                    : []
            );

            if (featuredResult.status === "rejected") {
                console.warn(
                    "Featured properties could not be loaded:",
                    featuredResult.reason
                );
            }

            if (verifiedResult.status === "rejected") {
                console.warn(
                    "Verified properties could not be loaded:",
                    verifiedResult.reason
                );
            }
        }

        loadHomepagePropertyFeeds();

        return () => controller.abort();
    }, [selectedLocation]);

    useEffect(() => {
        const API_URL = (
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
        ).replace(/\/+$/, "");

        const controller = new AbortController();

        async function loadAgents() {
            try {
                const response = await fetch(
                    `${API_URL}/api/agents?page=1&limit=50`,
                    {
                        signal: controller.signal,
                        headers: { Accept: "application/json" },
                        cache: "no-store",
                    }
                );

                if (!response.ok) {
                    throw new Error(
                        `Agents request failed (${response.status})`
                    );
                }

                const data = await response.json();

                const agents = Array.isArray(data)
                    ? data
                    : Array.isArray(data.agents)
                        ? data.agents
                        : [];

                const rankedAgents = agents
                    .map((agent) => ({
                        ...agent,
                        rating: Number(agent.rating) || 0,
                        reviewsCount: Number(agent.reviewsCount) || 0,
                    }))
                    .sort((a, b) => {
                        if (b.rating !== a.rating) {
                            return b.rating - a.rating;
                        }

                        if (b.reviewsCount !== a.reviewsCount) {
                            return b.reviewsCount - a.reviewsCount;
                        }

                        return (
                            new Date(b.joined || 0).getTime() -
                            new Date(a.joined || 0).getTime()
                        );
                    })
                    .slice(0, 5);

                if (!controller.signal.aborted) {
                    setTopAgents(rankedAgents);
                    setAgentIndex(0);
                }
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.warn(
                        "Homepage top agents could not be loaded:",
                        error
                    );
                    setTopAgents([]);
                }
            }
        }

        loadAgents();

        return () => controller.abort();
    }, []);


    const dynamicCategories = useMemo(
        () => groupPropertiesIntoCategories(categoryProperties, selectedLocation),
        [categoryProperties, selectedLocation]
    );





    useEffect(() => {
        if (imageCount < 2) return undefined;

        const interval = setInterval(() => {
            setHeroIndex((previous) => (previous + 1) % imageCount);
        }, 5000);

        return () => clearInterval(interval);
    }, [imageCount]);




    useEffect(() => {
        if (topAgents.length < 2) {
            return undefined;
        }

        const interval = setInterval(() => {
            setAgentIndex((previous) => (previous + 1) % topAgents.length);
        }, 4500);

        return () => clearInterval(interval);
    }, [topAgents.length]);




    return (
        <main className="min-h-screen overflow-x-clip bg-white pb-16">
            <div className="mx-auto ">
                {/* HERO AND SIDEBAR */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] xl:gap-8">
                    {/* MAIN COLUMN */}
                    <div className="min-w-0">
                        {/* HERO */}

                        {/* HERO */}
                        <section className="relative min-w-0">
                            <div className="relative isolate min-h-[420px] overflow-hidden bg-[#01163F] sm:min-h-[460px] lg:min-h-[450px]">



                                {heroImagesList.map((image, index) => (
                                    <div
                                        key={`${image}-${index}`}
                                        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${heroIndex === index
                                            ? "opacity-100"
                                            : "opacity-0"
                                            }`}
                                    >
                                        <img
                                            src={image}
                                            alt={activeHeroSlide?.title || "Featured property"}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                ))}



                                <div className="absolute inset-0 bg-gradient-to-r from-[#01163F]/90 via-[#01163F]/60 to-[#01163F]/10" />

                                <div className="relative z-10 flex min-h-[420px] flex-col justify-center px-5 py-10 sm:min-h-[460px] sm:px-10 lg:min-h-[450px] lg:px-12 lg:pb-24">

                                    {activeHeroSlide ? (
                                        <>
                                            {activeHeroSlide.badgeText && (
                                                <span className="mb-5 w-fit rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white">
                                                    {activeHeroSlide.badgeText}
                                                </span>
                                            )}

                                            <h1 className="max-w-2xl text-3xl font-black leading-tight text-white sm:text-4xl md:text-5xl xl:text-6xl">
                                                {activeHeroSlide.title}
                                            </h1>

                                            <p className="mt-4 max-w-lg text-sm leading-7 text-white/85 sm:text-base">
                                                {activeHeroSlide.description}
                                            </p>

                                            <div className="mt-6 flex flex-wrap gap-3">
                                                {activeHeroSlide.buttonText && (
                                                    <Link
                                                        href={activeHeroSlide.buttonLink || "/properties"}
                                                        className="inline-flex items-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-sm font-bold text-[#01163F] transition hover:bg-[#E5C45B]"
                                                    >
                                                        {activeHeroSlide.buttonText}
                                                        <ArrowRight size={16} />
                                                    </Link>
                                                )}

                                                {activeHeroSlide.secondaryButtonText && (
                                                    <Link
                                                        href={
                                                            activeHeroSlide.secondaryButtonLink || "/agents"
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                                                    >
                                                        {activeHeroSlide.secondaryButtonText}
                                                    </Link>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="max-w-lg">
                                            <h1 className="text-3xl font-black text-white sm:text-4xl md:text-5xl">
                                                {heroSlidesLoading
                                                    ? "Discover Your Next Home"
                                                    : "Find a Place You’ll Love"}
                                            </h1>

                                            <p className="mt-4 text-sm leading-7 text-white/85 sm:text-base">
                                                Discover exceptional homes, apartments, and investment
                                                properties in the locations that matter most to you.
                                            </p>

                                            <Link
                                                href="/properties"
                                                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-sm font-bold text-[#01163F] transition hover:bg-[#E5C45B]"
                                            >
                                                Explore Properties
                                                <ArrowRight size={16} />
                                            </Link>
                                        </div>
                                    )}
                                </div>

                                {heroSlides.length > 1 && (
                                    <div className="absolute bottom-5 right-5 z-10 flex gap-2">
                                        {heroImagesList.map((image, index) => (
                                            <button
                                                key={`${image}-${index}`}
                                                type="button"
                                                aria-label={`Show slide ${index + 1}`}
                                                aria-pressed={heroIndex === index}
                                                onClick={() => setHeroIndex(index)}
                                                className={`h-2 rounded-full transition-all ${heroIndex === index
                                                    ? "w-8 bg-[#C9A227]"
                                                    : "w-2 bg-white/70"
                                                    }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Search overlaps hero on desktop, flows on mobile */}
                            <div className="relative z-20 mt-4 sm:mx-3 lg:-mt-16 lg:mx-6">
                                <PropertySearch
                                    onSearch={handlePropertySearch}
                                    onSearchStart={() => setHasSearched(true)}
                                    loading={categoryLoading}
                                />
                            </div>
                        </section>



                        {/* EXPLORE PROPERTIES */}

                        <section className="mx-auto mt-10 w-full max-w-[1600px] px-4 sm:mt-14 sm:px-6 lg:px-10">



                            <PropertyCategories
                                categories={dynamicCategories}
                                loading={categoryLoading}
                                location={categoryLocation}
                                error={categoryError}
                                hasSearched={hasSearched}
                            />
                        </section>



                    </div>

                    {/* RIGHT SIDEBAR */}
                    <aside className="grid grid-cols-1 items-start pt-8 gap-5 sm:grid-cols-2 lg:grid-cols-1">
                        {/* FEATURED HOME */}

                        {/* FEATURE HOME */}
                        <section className="min-w-0 hidden overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:block">
                            <div className="flex items-center justify-between gap-3 p-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#B58F1E]">
                                        Handpicked for you
                                    </p>

                                    <h2 className="mt-1 text-lg font-extrabold text-[#01163F]">
                                        Feature Home
                                    </h2>
                                </div>

                                <span className="shrink-0 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-[#B58F1E]">
                                    Top pick
                                </span>
                            </div>

                            {activeHeroSlide ? (
                                <div
                                    key={activeHeroSlide.id || featureHomeIndex}
                                    className="animate-feature-home"
                                >

                                    {featureHomeImage ? (
                                        <div
                                            key={featureHomeImage}
                                            className="overflow-hidden animate-feature-home"
                                        >
                                            <img
                                                src={featureHomeImage}
                                                alt={activeHeroSlide?.title || "Featured home"}
                                                className="h-48 w-full object-cover"
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex h-48 items-center justify-center bg-gray-100 text-sm text-gray-400">
                                            No slide image available
                                        </div>
                                    )}


                                    <div className="p-4">
                                        <h3 className="line-clamp-2 font-extrabold text-[#01163F]">
                                            {activeHeroSlide.title || "Featured Home"}
                                        </h3>

                                        <p className="mt-2 line-clamp-3 text-xs leading-6 text-gray-500">
                                            {activeHeroSlide.description || ""}
                                        </p>

                                        {activeHeroSlide.buttonText && (
                                            <Link
                                                href={activeHeroSlide.buttonLink || "/properties"}
                                                className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-sm font-bold text-[#01163F]"
                                            >
                                                {activeHeroSlide.buttonText}
                                                <ArrowRight size={17} className="text-[#C9A227]" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="p-6 text-center text-sm text-gray-500">
                                    {heroSlidesLoading
                                        ? "Loading featured home..."
                                        : "No active homepage slides are available."}
                                </div>
                            )}
                        </section>

                        {/* TOP AGENTS */}
                        <section className="min-w-0 rounded-2xl border hidden lg:block border-gray-100 bg-white p-4 shadow-sm sm:p-5">
                            <div className="mb-5 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#B58F1E]">
                                        Trusted professionals
                                    </p>
                                    <h2 className="mt-1 text-lg font-extrabold text-[#01163F]">
                                        Top Agents
                                    </h2>
                                </div>

                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#B58F1E]">
                                    <Users size={20} />
                                </span>
                            </div>

                            <div className="space-y-3">
                                {topAgents.length > 0 ? (
                                    topAgents.map((agent, index) => {
                                        const agentName =
                                            agent.name || agent.fullName || "Property Agent";
                                        const agentInitials = agentName
                                            .split(/\s+/)
                                            .filter(Boolean)
                                            .slice(0, 2)
                                            .map((part) => part[0])
                                            .join("")
                                            .toUpperCase();

                                        return (
                                            <Link
                                                key={agent.id || agent.userId || `${agentName}-${index}`}
                                                href={agent.id ? `/agent/${agent.id}` : "/agents"}
                                                className={`flex min-w-0 items-center gap-3 rounded-xl p-2 transition hover:bg-gray-50 ${agentIndex === index ? "bg-amber-50/60" : ""
                                                    }`}
                                            >
                                                {agent.avatar ? (
                                                    <img
                                                        src={agent.avatar}
                                                        alt={agentName}
                                                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                                                    />
                                                ) : (
                                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-sm font-bold text-[#B58F1E]">
                                                        {agentInitials}
                                                    </span>
                                                )}

                                                <div className="min-w-0 flex-1">
                                                    <h3 className="truncate text-sm font-bold text-[#01163F]">
                                                        {agentName}
                                                    </h3>
                                                    <p className="mt-1 truncate text-xs text-gray-500">
                                                        {agent.agencyName || "Independent Agent"}
                                                    </p>

                                                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                                                        <span className="font-bold text-[#B58F1E]">
                                                            ★ {agent.rating.toFixed(1)}
                                                        </span>

                                                        <span className="text-gray-400">
                                                            ({agent.reviewsCount}{" "}
                                                            {agent.reviewsCount === 1 ? "review" : "reviews"})
                                                        </span>
                                                    </div>
                                                </div>

                                                <ArrowRight
                                                    size={16}
                                                    className="shrink-0 text-[#C9A227]"
                                                />
                                            </Link>
                                        );
                                    })
                                ) : (
                                    <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                                        No agents are available at the moment.
                                    </p>
                                )}
                            </div>

                            <Link
                                href="/agents"
                                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-bold text-[#01163F] transition hover:border-[#C9A227] hover:bg-amber-50"
                            >
                                View all agents
                                <ArrowRight size={15} />
                            </Link>
                        </section>

                        {/* CONTACT CARD */}
                        <section className="hidden lg:block rounded-2xl bg-[#01163F] py-11  px-5 text-white sm:col-span-2 lg:col-span-1">
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#E5C45B]">
                                <Building2 size={22} />
                            </span>

                            <h2 className="mt-4 text-lg font-extrabold">
                                Looking for a Service Apartment?
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-white/70">
                                Enjoy comfort, convenience, and flexible stays in our carefully
                                selected serviced apartments.
                            </p>

                            <Link
                                href="/new-listings?propertyType=APARTMENT&listingType=&location=Explore+across+Nigeria"
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C9A227] px-4 py-3 text-sm font-extrabold text-[#01163F] transition hover:bg-[#E5C45B]"
                            >
                                Explore Apartments
                                <ArrowRight size={16} />
                            </Link>
                        </section>
                    </aside>
                </div>



                {/* HOMEPAGE SEARCH RESULTS */}
                {hasSearched && (
                    <section className="mt-10 max-w-[1600px] border-t border-gray-200 px-4 pt-8 sm:px-6 lg:px-8">
                        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <div className="mb-2 flex items-center gap-2">
                                    <span className="h-px w-7 bg-[#B58F1E]" />
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B58F1E] sm:text-xs">
                                        Your search results
                                    </p>
                                </div>

                                <h2 className="text-xl font-bold tracking-tight text-[#01163F] sm:text-2xl lg:text-3xl">
                                    {categoryLoading
                                        ? "Finding Properties..."
                                        : "Properties Matching Your Search"}
                                </h2>

                                <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                                    {categoryLoading
                                        ? "Please wait while we find available properties."
                                        : `${categoryProperties.length} ${categoryProperties.length === 1
                                            ? "property"
                                            : "properties"
                                        } found in ${categoryLocation || "all locations"}.`}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setHasSearched(false);
                                    setCategoryProperties([]);
                                    setCategoryError("");
                                    setCategoryLocation("");
                                }}
                                className="mb-1 text-sm font-semibold text-[#01163F] transition hover:text-[#B58F1E]"
                            >
                                Clear Search
                            </button>
                        </div>

                        {categoryLoading ? (
                            <div className="rounded-xl bg-gray-50 px-4 py-12 text-center">
                                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-[#C9A227]" />
                                <p className="mt-4 text-sm text-gray-500">
                                    Searching available properties...
                                </p>
                            </div>
                        ) : categoryError ? (
                            <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-center">
                                <p className="text-sm font-semibold text-red-600">
                                    {categoryError}
                                </p>
                            </div>
                        ) : categoryProperties.length > 0 ? (
                            <div className="grid grid-cols-2 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
                                {categoryProperties.map((property, index) => (
                                    <PropertyCard
                                        key={
                                            property.id ||
                                            property._id ||
                                            property.slug ||
                                            `search-property-${index}`
                                        }
                                        property={property}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-xl bg-gray-50 px-4 py-12 text-center">
                                <h3 className="text-base font-bold text-[#01163F]">
                                    No matching properties found
                                </h3>
                                <p className="mt-2 text-sm text-gray-500">
                                    Try another location or adjust your search filters.
                                </p>
                            </div>
                        )}
                    </section>
                )}


                {/* FULL-WIDTH FEATURED PROPERTIES */}

                {!hasSearched && (
                    <>
                        <section className="mt-12 max-w-[1600px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8 border-t border-gray-200 pt-9 sm:mt-16 sm:pt-12">
                            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                                <div >
                                    <div className="mb-2 flex items-center gap-2">
                                        <span className="h-px w-7 bg-[#B58F1E]" />
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B58F1E] sm:text-xs">
                                            Find your next investment
                                        </p>
                                    </div>

                                    <h2 className="text-xl font-bold tracking-tight text-[#01163F] sm:text-2xl lg:text-3xl">
                                        Featured Properties
                                    </h2>

                                    <p className="mt-2 max-w-md text-xs leading-relaxed text-gray-500 sm:text-sm">
                                        Explore selected homes and properties chosen for their
                                        location, quality, and value.
                                    </p>
                                </div>

                                <Link
                                    href="/properties"
                                    className="group mb-1 inline-flex shrink-0 items-center gap-2 border-b border-[#B58F1E] pb-1.5 text-xs font-semibold text-[#01163F] transition-colors hover:text-[#B58F1E] sm:text-sm"
                                >
                                    View all properties
                                    <ArrowRight size={16} />
                                </Link>
                            </div>




                            <div className="grid grid-cols-2 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
                                {featuredProperties.length > 0 ? (
                                    featuredProperties.slice(0, 4).map((property, index) => (
                                        <PropertyCard
                                            key={
                                                property.id ||
                                                property._id ||
                                                property.slug ||
                                                `featured-property-${index}`
                                            }
                                            property={property}
                                        />
                                    ))
                                ) : (
                                    <p className="col-span-full rounded-xl bg-gray-50 p-8 text-center text-sm text-gray-500">
                                        No featured properties are available in this location yet.
                                    </p>
                                )}
                            </div>
                        </section>
                        {/* FULL-WIDTH VERIFIED PROPERTIES */}
                        <section className="mt-12 max-w-[1600px] px-4 pt-8 sm:px-6 lg:px-8 border-t border-gray-200 sm:mt-16">
                            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                                <div>
                                    <div className="mb-2 flex items-center gap-2">
                                        <span className="h-px w-7 bg-[#B58F1E]" />
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B58F1E] sm:text-xs">
                                            Confidence in every listing
                                        </p>
                                    </div>
                                    <h2 className="text-xl font-bold tracking-tight text-[#01163F] sm:text-2xl lg:text-3xl">
                                        Verified Properties
                                    </h2>
                                    <p className="mt-2 max-w-md text-xs leading-relaxed text-gray-500 sm:text-sm">
                                        Browse properties with verified listing details.
                                    </p>
                                </div>
                                <Link
                                    href="/properties?verified=true"
                                    className="group mb-1 inline-flex shrink-0 items-center gap-2 border-b border-[#B58F1E] pb-1.5 text-xs font-semibold text-[#01163F] transition-colors hover:text-[#B58F1E] sm:text-sm"
                                >
                                    View verified properties
                                    <ArrowRight size={16} />
                                </Link>
                            </div>

                            <div className="grid grid-cols-2 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
                                {verifiedPropertyFeed.length > 0 ? (
                                    verifiedPropertyFeed.slice(0, 4).map((property, index) => (
                                        <PropertyCard
                                            key={
                                                property.id ||
                                                property._id ||
                                                property.slug ||
                                                `verified-property-${index}`
                                            }
                                            property={property}
                                        />
                                    ))
                                ) : (
                                    <p className="col-span-full rounded-xl bg-gray-50 p-8 text-center text-sm text-gray-500">
                                        No verified properties are available in this location yet.
                                    </p>
                                )}
                            </div>
                        </section>

                    </>
                )}
            </div>
        </main >
    );
}


