
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Search,
    MapPin,
    Home,
    BedDouble,
    ChevronDown,
    Wallet,
} from "lucide-react";

export default function PropertySearch() {
    const router = useRouter();

    const [listingType, setListingType] = useState("rent");
    const [openDropdown, setOpenDropdown] = useState(null);

    const [filters, setFilters] = useState({
        location: "",
        propertyType: "",
        minPrice: "",
        maxPrice: "",
        bedrooms: "",
    });

    const updateFilter = (field, value) => {
        setFilters((current) => ({
            ...current,
            [field]: value,
        }));

        setOpenDropdown(null);
    };

    const handleSearch = () => {
        const params = new URLSearchParams();

        params.set("listingType", listingType);

        Object.entries(filters).forEach(([key, value]) => {
            if (value) params.set(key, value);
        });

        router.push(`/new-listings?${params.toString()}`);
    };

    const fields = [
        {
            key: "location",
            label: "Location",
            placeholder: "Enter location",
            icon: MapPin,
            options: [
                { label: "Lagos", value: "Lagos" },
                { label: "Abuja", value: "Abuja" },
                { label: "Port Harcourt", value: "Port Harcourt" },
                { label: "Ibadan", value: "Ibadan" },
                { label: "Enugu", value: "Enugu" },
            ],
        },
        {
            key: "propertyType",
            label: "Property Type",
            placeholder: "Any",
            icon: Home,
            options: [
                { label: "Apartment", value: "Apartment" },
                { label: "House", value: "House" },
                { label: "Duplex", value: "Duplex" },
                { label: "Land", value: "Land" },
                { label: "Commercial", value: "Commercial" },
            ],
        },
        {
            key: "minPrice",
            label: "Min Price",
            placeholder: "Min",
            icon: Wallet,
            options: [
                { label: "₦100,000", value: "100000" },
                { label: "₦300,000", value: "300000" },
                { label: "₦500,000", value: "500000" },
                { label: "₦1 million", value: "1000000" },
                { label: "₦5 million", value: "5000000" },
                { label: "₦10 million", value: "10000000" },
            ],
        },
        {
            key: "maxPrice",
            label: "Max Price",
            placeholder: "Max",
            icon: Wallet,
            options: [
                { label: "₦500,000", value: "500000" },
                { label: "₦1 million", value: "1000000" },
                { label: "₦5 million", value: "5000000" },
                { label: "₦10 million", value: "10000000" },
                { label: "₦50 million", value: "50000000" },
                { label: "₦100 million", value: "100000000" },
            ],
        },
        {
            key: "bedrooms",
            label: "Bedrooms",
            placeholder: "Any",
            icon: BedDouble,
            options: [
                { label: "Self contain", value: "Self contain" },
                { label: "1 bedroom", value: "1" },
                { label: "2 bedrooms", value: "2" },
                { label: "3 bedrooms", value: "3" },
                { label: "4 bedrooms", value: "4" },
                { label: "5+ bedrooms", value: "5+" },
            ],
        },
    ];

    return (
        <div className="w-full min-w-0">
            {/* RENT / SALE TABS */}
            <div className="mb-3 flex items-center gap-2 border-b border-gray-100 pb-3 dark:border-white/10 lg:mb-0 lg:border-b-0 lg:pb-3">
                {["rent", "sale"].map((type) => (
                    <button
                        key={type}
                        type="button"
                        onClick={() => setListingType(type)}
                        className={`rounded-md px-4 py-2 text-[11px] font-bold capitalize transition sm:text-xs ${
                            listingType === type
                                ? "bg-[#e8f5ec] text-[#21834b] dark:bg-green-900/30 dark:text-green-300"
                                : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                        }`}
                    >
                        For {type === "rent" ? "Rent" : "Sale"}
                    </button>
                ))}
            </div>

            {/* MOBILE LOCATION SEARCH */}
            <div className="mb-3 lg:hidden">
                <div className="flex h-11 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 dark:border-white/10 dark:bg-[#071321]">
                    <Search
                        size={16}
                        className="shrink-0 text-gray-400"
                    />
                    <input
                        value={filters.location}
                        onChange={(event) =>
                            updateFilter("location", event.target.value)
                        }
                        placeholder="Search by location, property or agent"
                        aria-label="Search location"
                        className="min-w-0 flex-1 bg-transparent text-xs text-gray-800 outline-none placeholder:text-gray-400 dark:text-white"
                    />
                </div>
            </div>

            {/* DESKTOP FILTERS: ONE COMPACT ROW */}
            <div className="hidden lg:grid lg:grid-cols-[minmax(100px,1.15fr)_repeat(5,minmax(70px,1fr))_auto] lg:items-center lg:gap-1">
                {fields.map((field, index) => (
                    <DesktopField
                        key={field.key}
                        field={field}
                        value={filters[field.key]}
                        open={openDropdown === field.key}
                        onOpen={() =>
                            setOpenDropdown((current) =>
                                current === field.key ? null : field.key
                            )
                        }
                        onChange={(value) =>
                            updateFilter(field.key, value)
                        }
                        onClose={() => setOpenDropdown(null)}
                    />
                )).reduce((result, field, index) => {
                    if (index === 0) {
                        result.push(
                            <div
                                key="listing-tabs"
                                className="flex flex-col gap-1 border-r border-gray-100 pr-2 dark:border-white/10"
                            >
                                <span className="text-[9px] font-semibold text-gray-400">
                                    Listing
                                </span>
                                <span className="text-xs font-semibold text-gray-800 dark:text-white">
                                    {listingType === "rent" ? "For Rent" : "For Sale"}
                                </span>
                            </div>
                        );
                    }

                    result.push(field);
                    return result;
                }, [])}

                <button
                    type="button"
                    onClick={handleSearch}
                    className="flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#21834b] px-3 text-[11px] font-bold text-white transition hover:bg-[#176b3b] xl:px-4"
                >
                    <Search size={15} />
                    Search Property
                </button>
            </div>

            {/* MOBILE FILTERS */}
            <div className="grid grid-cols-1 gap-0 lg:hidden">
                {fields
                    .filter((field) => field.key !== "location")
                    .map((field) => (
                        <MobileField
                            key={field.key}
                            field={field}
                            value={filters[field.key]}
                            open={openDropdown === field.key}
                            onOpen={() =>
                                setOpenDropdown((current) =>
                                    current === field.key ? null : field.key
                                )
                            }
                            onChange={(value) =>
                                updateFilter(field.key, value)
                            }
                            onClose={() => setOpenDropdown(null)}
                        />
                    ))}
            </div>

            {/* MOBILE SEARCH BUTTON */}
            <button
                type="button"
                onClick={handleSearch}
                className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#21834b] text-xs font-bold text-white transition hover:bg-[#176b3b] lg:hidden"
            >
                <Search size={15} />
                Search Property
            </button>
        </div>
    );
}

function DesktopField({ field, value, open, onOpen, onChange, onClose }) {
    const selected = field.options.find((option) => option.value === value);
    const Icon = field.icon;

    return (
        <div className="relative min-w-0">
            <button
                type="button"
                onClick={onOpen}
                aria-expanded={open}
                className="flex min-h-[48px] w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left transition hover:bg-gray-50 dark:hover:bg-white/5 xl:px-2"
            >
                <Icon
                    size={14}
                    className="hidden shrink-0 text-gray-500 xl:block"
                />

                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[9px] text-gray-500 dark:text-gray-400">
                        {field.label}
                    </span>
                    <span className="mt-1 block truncate text-[10px] font-medium text-gray-800 dark:text-white xl:text-[11px]">
                        {selected?.label || value || field.placeholder}
                    </span>
                </span>

                <ChevronDown
                    size={12}
                    className={`shrink-0 text-gray-400 transition ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <>
                    <button
                        type="button"
                        aria-label={`Close ${field.label} dropdown`}
                        onClick={onClose}
                        className="fixed inset-0 z-[90] cursor-default"
                    />

                    <div className="absolute left-0 top-full z-[100] mt-2 max-h-56 min-w-[155px] overflow-y-auto rounded-lg border border-gray-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102033]">
                        {field.options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => onChange(option.value)}
                                className={`block w-full rounded-md px-3 py-2 text-left text-xs transition ${
                                    value === option.value
                                        ? "bg-green-50 font-semibold text-[#21834b] dark:bg-green-900/30 dark:text-green-300"
                                        : "text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/5"
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

function MobileField({ field, value, open, onOpen, onChange, onClose }) {
    const selected = field.options.find((option) => option.value === value);
    const Icon = field.icon;

    return (
        <div className="relative border-b border-gray-100 last:border-b-0 dark:border-white/10">
            <button
                type="button"
                onClick={onOpen}
                aria-expanded={open}
                className="flex min-h-[39px] w-full items-center gap-2 py-2 text-left"
            >
                <Icon
                    size={15}
                    className="shrink-0 text-gray-500 dark:text-gray-400"
                />

                <span className="min-w-0 flex-1 text-[11px] font-medium text-gray-700 dark:text-gray-200">
                    {field.label}
                </span>

                <span className="max-w-[48%] truncate text-[10px] text-gray-500 dark:text-gray-400">
                    {selected?.label || value || field.placeholder}
                </span>

                <ChevronDown
                    size={13}
                    className={`shrink-0 text-gray-400 transition ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <>
                    <button
                        type="button"
                        aria-label={`Close ${field.label} dropdown`}
                        onClick={onClose}
                        className="fixed inset-0 z-[90] cursor-default"
                    />

                    <div className="absolute left-0 right-0 top-full z-[100] mt-1 max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102033]">
                        {field.options.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => onChange(option.value)}
                                className={`block w-full rounded-md px-3 py-2.5 text-left text-xs transition ${
                                    value === option.value
                                        ? "bg-green-50 font-semibold text-[#21834b] dark:bg-green-900/30 dark:text-green-300"
                                        : "text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/5"
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
