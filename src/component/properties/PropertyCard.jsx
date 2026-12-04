
"use client";

import Link from "next/link";
import {
  BedDouble,
  Bath,
  Car,
  MapPin,
  ArrowUpRight,
  Zap,
} from "lucide-react";
import Image from "next/image";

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

export default function PropertyCard({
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
    isQuickSale,
    isNewHome,
    propertyCondition,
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

  const saved = typeof controlledSaved === "boolean"
    ? controlledSaved
    : false;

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

  const detailsHref =
    property.sourceType === "AGENT_REPOST"
      ? `/agent-reposts/${id}`
      : `${detailsBasePath}/${id}`;

  const handleSave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onSave?.(property, !saved);
  };

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-[#102033]">

      {/* PROPERTY IMAGE */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-gray-100">
        <Link
          href={detailsHref}
          className="absolute inset-0"
          aria-label={`View ${title || "property"} details`}
        >
          <Image
            src={image}
            alt={title || "Property"}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* PROPERTY BADGES */}
        <div className="pointer-events-none absolute left-2 right-2 top-2 z-[1] flex flex-wrap gap-1.5">

          {(isNewHome || added) && (
            <span className="rounded-md bg-[#034361] px-2 py-1 text-[9px] font-bold text-white sm:text-[10px]">
              NEW
            </span>
          )}

          {propertyCondition === "NEW" && (
            <span className="rounded-md bg-emerald-600 px-2 py-1 text-[9px] font-bold text-white sm:text-[10px]">
              NEW PROPERTY
            </span>
          )}

          {propertyCondition === "OLD" && (
            <span className="rounded-md bg-slate-600 px-2 py-1 text-[9px] font-bold text-white sm:text-[10px]">
              OLD PROPERTY
            </span>
          )}
          {isQuickSale && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[9px] font-bold text-white sm:text-[10px]">
              <Zap size={11} />
              Quick Sale
            </span>
          )}
        </div>

        {/* DATE ADDED */}
        {displayAdded && (
          <span className="pointer-events-none absolute bottom-2 left-2 z-[1] max-w-[calc(100%-16px)] truncate rounded-md bg-black/65 px-2 py-1 text-[9px] font-medium text-white backdrop-blur-sm sm:text-[10px]">
            {displayAdded}
          </span>
        )}
      </div>

      {/* PROPERTY CONTENT */}
      <div className="flex flex-1 flex-col p-3 sm:p-3.5 lg:p-4">

        {/* LISTING AND PROPERTY TYPE */}
        <div className="mb-1.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">

          {displayListingType && (
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#A88416] sm:text-xs">
              {displayListingType}
            </span>
          )}

          {displayListingType && displayPropertyType && (
            <span className="h-1 w-1 shrink-0 rounded-full bg-gray-300" />
          )}

          {displayPropertyType && (
            <span className="truncate text-[10px] text-gray-400 sm:text-xs">
              {displayPropertyType}
            </span>
          )}
        </div>

        {/* PROPERTY TITLE */}
        <h3 className="line-clamp-2 min-h-[38px] text-[13px] font-bold leading-[1.4] text-gray-900 sm:min-h-[42px] sm:text-[15px] lg:text-base dark:text-white">
          {title || "Untitled property"}
        </h3>

        {/* LOCATION */}
        <div className="mt-1.5 flex min-w-0 items-center gap-1 text-[10px] text-gray-500 sm:text-xs dark:text-gray-400">
          <MapPin
            size={13}
            className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
          />
          <span className="truncate">{location}</span>
        </div>

        {/* PROPERTY FEATURES */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-gray-100 pt-3 text-[10px] text-gray-500 sm:gap-x-3.5 sm:text-xs dark:border-white/10 dark:text-gray-400">

          {displayBeds !== null && displayBeds !== undefined && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <BedDouble
                size={14}
                className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
              />
              {displayBeds} Beds
            </span>
          )}

          {displayBaths !== null && displayBaths !== undefined && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Bath
                size={14}
                className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
              />
              {displayBaths} Baths
            </span>
          )}

          {displayParking !== null && displayParking !== undefined && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Car
                size={14}
                className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
              />
              {displayParking} Parking
            </span>
          )}
        </div>

        {/* PRICE AND ACTION */}
        <div className="mt-auto border-t border-gray-100 pt-3 dark:border-white/10">

          {/* PRICE */}
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">

            <p className="max-w-full text-[14px] font-extrabold leading-tight tracking-tight text-[#034361] sm:text-base lg:text-lg dark:text-[#E5C65B]">
              {displayPrice}
            </p>

            {displayPeriod && (
              <span className="text-[10px] text-gray-400 sm:text-xs">
                / {displayPeriod}
              </span>
            )}
          </div>

          {priceNegotiable && (
            <p className="mt-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
              Negotiable
            </p>
          )}

          {/* VIEW PROPERTY BUTTON */}
          <Link
            href={detailsHref}
            className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#034361] px-2.5 py-2 text-[11px] font-bold text-white transition hover:bg-[#02364e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034361] focus-visible:ring-offset-2 sm:min-h-10 sm:text-xs dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E5C65B]"
          >
            View Property
            <ArrowUpRight size={14} className="shrink-0" />
          </Link>

        </div>
      </div>
    </article>
  );
}
