"use client";

import Link from "next/link";
import {
    MapPin,
    BedDouble,
    Bath,
    Maximize,
    Eye,
    Pencil,
    Building2,
    RefreshCw,
} from "lucide-react";
import PropertyListCard from "./PropertyListCard";

function formatPrice(price, currency = "NGN") {
    const amount = Number(price);

    if (!Number.isFinite(amount)) {
        return "Price unavailable";
    }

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

function getStatusStyles(status) {
    const styles = {
        PUBLISHED:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
        DRAFT:
            "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
        REJECTED:
            "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
        ARCHIVED:
            "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    };

    return styles[String(status || "").toUpperCase()] ||
        "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
}

function PropertyStatusBadge({ status }) {
    const normalizedStatus = String(status || "DRAFT").toUpperCase();

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getStatusStyles(
                normalizedStatus
            )}`}
        >
            {normalizedStatus.replaceAll("_", " ")}
        </span>
    );
}

function getPropertyImage(property) {
    return (
        property.images?.[0]?.url ||
        property.image ||
        property.imageUrl ||
        ""
    );
}

function PropertyCard({ property }) {
    const image = getPropertyImage(property);

    const location = [
        property.city,
        property.state,
    ].filter(Boolean).join(", ");

    const propertyPath = `/properties/${encodeURIComponent(String(property.slug || property.id))}`;

    return (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md dark:border-slate-700 dark:bg-[#131e30]">
            <div className="grid sm:grid-cols-[220px_minmax(0,1fr)]">
                {/* Image */}
                <div className="relative h-52 bg-slate-100 dark:bg-slate-800 sm:h-full sm:min-h-[210px]">
                    {image ? (
                        <img
                            src={image}
                            alt={property.title || "Property"}
                            className="h-full w-full object-cover"
                            loading="lazy"
                        />
                    ) : (
                        <div className="flex h-full min-h-[200px] items-center justify-center">
                            <Building2
                                size={42}
                                className="text-slate-300 dark:text-slate-600"
                            />
                        </div>
                    )}

                    <div className="absolute left-3 top-3">
                        <PropertyStatusBadge status={property.status} />
                    </div>
                </div>

                {/* Details */}
                <div className="flex min-w-0 flex-col p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#c9a227]">
                                {String(property.listingType || "")
                                    .replaceAll("_", " ")}
                            </p>

                            <h3 className="mt-1 line-clamp-2 text-lg font-bold text-[#01163f] dark:text-white">
                                {property.title || "Untitled property"}
                            </h3>

                            {location && (
                                <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                                    <MapPin size={15} className="shrink-0" />
                                    <span className="truncate">{location}</span>
                                </p>
                            )}
                        </div>

                        <p className="shrink-0 font-extrabold text-[#034361] dark:text-[#e2c15b]">
                            {formatPrice(property.price, property.currency)}
                            {property.pricePeriod && (
                                <span className="text-xs font-medium text-slate-500">
                                    /{property.pricePeriod}
                                </span>
                            )}
                        </p>
                    </div>

                    {/* Property features */}
                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        {property.bedrooms != null && (
                            <span className="flex items-center gap-1.5">
                                <BedDouble size={15} />
                                {property.bedrooms} Beds
                            </span>
                        )}

                        {property.bathrooms != null && (
                            <span className="flex items-center gap-1.5">
                                <Bath size={15} />
                                {property.bathrooms} Baths
                            </span>
                        )}

                        {property.area != null && (
                            <span className="flex items-center gap-1.5">
                                <Maximize size={15} />
                                {Number(property.area).toLocaleString("en-NG")}{" "}
                                {property.areaUnit || "sqm"}
                            </span>
                        )}
                    </div>

                    {/* Rejection reason */}
                    {String(property.status).toUpperCase() === "REJECTED" &&
                        property.rejectionReason && (
                            <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700 dark:bg-red-950/30 dark:text-red-300">
                                <strong>Reason for rejection:</strong>{" "}
                                {property.rejectionReason}
                            </div>
                        )}

                    {/* Actions */}
                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        <Link
                            href={propertyPath}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <Eye size={15} />
                            View
                        </Link>

                        <Link
                            href={`/properties/edit/${property.id}`}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#01163f] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f]"
                        >
                            <Pencil size={15} />
                            Edit property
                        </Link>
                    </div>
                </div>
            </div>
        </article>
    );
}

export default function PropertyList({
    properties = [],
    loading = false,
    onRefresh,
}) {
    if (loading) {
        return (
            <div className="grid gap-4">
                {[1, 2, 3].map((item) => (
                    <div
                        key={item}
                        className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
                    >
                        <div className="h-52 bg-slate-100 dark:bg-slate-800" />
                        <div className="space-y-3 p-5">
                            <div className="h-4 w-1/3 rounded bg-slate-100 dark:bg-slate-800" />
                            <div className="h-6 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
                            <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (!properties.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-14 text-center dark:border-slate-700">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                    <Building2
                        size={30}
                        className="text-slate-400"
                    />
                </div>

                <h3 className="mt-5 text-lg font-bold text-[#01163f] dark:text-white">
                    No properties found
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                    You don&apos;t have any properties in this category yet. Your uploaded properties will appear here.
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <Link
                        href="/properties/create"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-4 py-3 text-sm font-semibold text-white hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f]"
                    >
                        <Building2 size={17} />
                        Add property
                    </Link>

                    {onRefresh && (
                        <button
                            type="button"
                            onClick={onRefresh}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <RefreshCw size={16} />
                            Refresh
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (properties.length > 0) {
    return (
        <div className="grid gap-4">
            {properties.map((property) => (
                <PropertyListCard
                    key={property.id}
                    property={property}
                />
            ))}
        </div>
    );
}

return null;
}