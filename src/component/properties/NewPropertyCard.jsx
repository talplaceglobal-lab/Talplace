"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Heart,
  BedDouble,
  Bath,
  Car,
  MapPin,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";

import { optimizeCloudinaryImage } from "@/lib/cloudinaryImage";

const PLACEHOLDER_IMAGE = "/images/property-placeholder.jpg";

function getPropertyImage(property) {
  const firstImage = Array.isArray(property?.images)
    ? property.images.find((image) =>
        typeof image === "string"
          ? Boolean(image)
          : Boolean(image?.url)
      )
    : null;

  return (
    property?.image ||
    (typeof firstImage === "string" ? firstImage : firstImage?.url) ||
    PLACEHOLDER_IMAGE
  );
}

function formatPrice(price, currency = "NGN") {
  if (price === null || price === undefined || price === "") {
    return "Price on request";
  }

  if (typeof price === "string" && !Number.isFinite(Number(price))) {
    return price;
  }

  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return "Price on request";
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

export default function NewPropertyCard({
  property,
  saved = false,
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
  } = property;

  const image = getPropertyImage(property);

  const optimizedImage = optimizeCloudinaryImage(image, {
    width: 640,
    quality: "auto",
    format: "auto",
  });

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
      ? `/agent-reposts/${encodeURIComponent(String(id))}`
      : `/properties/${encodeURIComponent(String(property.slug || id))}`;

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition duration-300 hover:shadow-lg dark:border-white/10 dark:bg-[#102033] dark:hover:shadow-black/20 sm:rounded-2xl sm:hover:-translate-y-1">
      {/* IMAGE */}

      <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[4/3]">
        <Link
          href={detailsHref}
          className="absolute inset-0"
          aria-label={`View ${title || "property"} details`}
        >
          <Image
            src={optimizedImage}
            alt={title || "Property"}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* BADGES */}

        <div className="pointer-events-none absolute left-2.5 right-12 top-2.5 flex flex-wrap items-center gap-1.5 sm:left-3 sm:right-14 sm:top-3 sm:gap-2">
          <span className="rounded-md bg-[#034361] px-2.5 py-1.5 text-[10px] font-bold text-white">
            NEW
          </span>

          {verified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1.5 text-[10px] font-semibold text-[#034361] shadow-sm dark:bg-[#102033] dark:text-[#E5C65B]">
              <CheckCircle2 size={12} className="shrink-0" />
              Verified
            </span>
          )}
        </div>

        {/* SAVE */}

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onSave?.(property);
          }}
          aria-label={saved ? "Remove from saved" : "Save property"}
          aria-pressed={saved}
          className="absolute right-2.5 top-2.5 z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034361] dark:bg-[#102033] sm:right-3 sm:top-3 sm:h-10 sm:w-10"
        >
          <Heart
            size={18}
            className={
              saved
                ? "text-red-500"
                : "text-gray-500 dark:text-gray-300"
            }
            fill={saved ? "currentColor" : "none"}
          />
        </button>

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

        {/* TITLE */}

        <h3 className="line-clamp-2 text-base font-bold leading-snug text-gray-900 dark:text-white sm:text-lg lg:text-xl">
          {title || "Untitled property"}
        </h3>

        {/* LOCATION */}

        <div className="mt-2 flex min-w-0 items-start gap-1.5 text-sm text-gray-500 dark:text-gray-400 sm:text-base">
          <MapPin
            size={15}
            className="mt-0.5 shrink-0 text-[#034361] dark:text-[#D4AF37]"
          />

          <span className="line-clamp-2 break-words">{location}</span>
        </div>

        {/* FEATURES */}

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-white/10 dark:text-gray-400 sm:mt-4 sm:gap-x-4 sm:pt-4 sm:text-sm">
          {displayBeds !== null && displayBeds !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <BedDouble
                size={15}
                className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
              />
              <span>{displayBeds} Beds</span>
            </span>
          )}

          {displayBaths !== null && displayBaths !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <Bath
                size={15}
                className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
              />
              <span>{displayBaths} Baths</span>
            </span>
          )}

          {displayParking !== null && displayParking !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <Car
                size={15}
                className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
              />
              <span className="break-words">{displayParking} Parking</span>
            </span>
          )}
        </div>

        {/* PRICE AND ACTION */}

        <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:pt-5">
          <div className="min-w-0">
            <p className="break-words text-lg font-bold text-[#034361] dark:text-[#E5C65B] sm:text-xl">
              {displayPrice}
            </p>

            {displayPeriod && (
              <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
                {displayPeriod}
              </p>
            )}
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
