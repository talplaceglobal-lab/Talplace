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
} from "lucide-react";

import PropertyStatusBadge from "./PropertyStatusBadge";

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

function getPropertyImage(property) {
    return (
        property.images?.[0]?.url ||
        property.image ||
        property.imageUrl ||
        ""
    );
}

export default function PropertyListCard({ property }) {
    if (!property) return null;

    const image = getPropertyImage(property);

    const location = [
        property.city,
        property.state,
    ].filter(Boolean).join(", ");

    const status = String(property.status || "DRAFT").toUpperCase();

    const isAgentRepost = property.sourceType === "AGENT_REPOST";
    const propertyPath = `/properties/${encodeURIComponent(String(property.slug || property.id))}`;
    const editPath = isAgentRepost
        ? `/agent/reposts/${property.id}/edit`
        : `/listings/edit/${property.id}`;

    return (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md dark:border-slate-700 dark:bg-[#131e30]">
            <div className="grid sm:grid-cols-[220px_minmax(0,1fr)]">

                {/* Property image */}
                <div className="relative h-52 bg-slate-100 dark:bg-slate-800 sm:h-full sm:min-h-[220px]">
                    {image ? (
                        <img
                            src={image}
                            alt={property.title || "Property"}
                            loading="lazy"
                            className="h-full w-full object-cover"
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
                        <PropertyStatusBadge status={status} />
                    </div>

                    {property.featured && (
                        <span className="absolute bottom-3 left-3 rounded-md bg-[#c9a227] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#01163f]">
                            Featured
                        </span>
                    )}
                </div>

                {/* Property information */}
                <div className="flex min-w-0 flex-col p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            {property.listingType && (
                                <p className="text-xs font-bold uppercase tracking-wide text-[#c9a227]">
                                    {String(property.listingType).replaceAll("_", " ")}
                                </p>
                            )}

                            <h3 className="mt-1 line-clamp-2 text-lg font-bold text-[#01163f] dark:text-white">
                                {property.title || "Untitled property"}
                            </h3>

                            {location && (
                                <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                                    <MapPin size={15} className="shrink-0" />
                                    <span className="truncate">
                                        {location}
                                    </span>
                                </p>
                            )}
                        </div>

                        <div className="shrink-0">
                            <p className="font-extrabold text-[#034361] dark:text-[#e2c15b]">
                                {formatPrice(property.price, property.currency)}
                            </p>

                            {property.pricePeriod && (
                                <p className="mt-1 text-right text-xs text-slate-500 dark:text-slate-400">
                                    Per {property.pricePeriod}
                                </p>
                            )}
                        </div>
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

                    {/* Rejection information */}
                    {status === "REJECTED" && property.rejectionReason && (
                        <div className="mt-4 rounded-lg border border-red-100 bg-red-50 p-3 text-xs leading-5 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                            <p className="font-bold">
                                Reason for rejection
                            </p>

                            <p className="mt-1">
                                {property.rejectionReason}
                            </p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        {!isAgentRepost && (
                            <Link
                                href={propertyPath}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                <Eye size={15} />
                                View
                            </Link>
                        )}

                        <Link
                            href={editPath}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#01163f] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f] dark:hover:bg-[#d9b43b]"
                        >
                            <Pencil size={15} />
                            {isAgentRepost ? "Edit Repost" : "Edit property"}
                        </Link>
                    </div>
                </div>
            </div>
        </article>
    );
}