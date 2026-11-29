"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bath,
  BedDouble,
  Calendar,
  Car,
  Check,
  Heart,
  MapPin,
  Maximize,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import useSavedProperties from "@/hooks/useSavedProperties";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const NAVY = "#01163f";
const GOLD = "#d4af37";
const GOLD_DARK = "#b8941f";
const PLACEHOLDER_IMAGE = "/images/property-placeholder.jpg";

const PROPERTY_TYPE_LABELS = {
  HOUSE: "House",
  APARTMENT: "Apartment",
  DUPLEX: "Duplex",
  LAND: "Land",
  COMMERCIAL: "Commercial",
  OFFICE: "Office",
  OTHER: "Other",
};

const LISTING_TYPE_LABELS = {
  SALE: "For Sale",
  RENT: "For Rent",
  SHORT_LET: "Short Let",
};

function getPropertyType(property) {
  const type = String(property?.type ?? property?.propertyType ?? "").toUpperCase();
  return PROPERTY_TYPE_LABELS[type] || property?.type || property?.propertyType || "Property";
}

function getListingType(property) {
  const type = String(property?.listingType ?? "").toUpperCase();
  return LISTING_TYPE_LABELS[type] || property?.listingType || "Property";
}

function getPropertyLocation(property) {
  if (property?.location) return property.location;

  return [
    property?.city,
    property?.state,
    property?.country,
  ]
    .filter(Boolean)
    .join(", ") || property?.address || "Nigeria";
}

function getImageUrl(image) {
  if (typeof image === "string") return image;
  return image?.url || image?.imageUrl || "";
}

function getPropertyImages(property) {
  if (!property) return [];

  const repostImages = Array.isArray(property.media)
    ? property.media.filter(
        (item) =>
          String(item?.mediaType || "").toUpperCase() !== "VIDEO"
      )
    : [];

  const imageList = [
    ...(Array.isArray(property.images) ? property.images : []),
    ...repostImages,
    property.image,
  ]
    .map(getImageUrl)
    .filter(Boolean);

  return [...new Set(imageList)];
}

function formatPrice(property) {
  if (property?.price === null || property?.price === undefined) {
    return "Price on request";
  }

  const rawPrice = property.price;

  if (typeof rawPrice === "string" && /[â‚¦$â‚¬Â£,]/.test(rawPrice)) {
    return rawPrice;
  }

  const amount = Number(String(rawPrice).replace(/[^\d.-]/g, ""));

  if (!Number.isFinite(amount)) {
    return String(rawPrice);
  }

  const currency = property.currency || "NGN";
  const locale = currency === "NGN" ? "en-NG" : undefined;

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function formatPeriod(property) {
  if (property?.period) return property.period;

  switch (String(property?.listingType ?? "").toUpperCase()) {
    case "RENT":
      return "year";
    case "SHORT_LET":
      return "night";
    default:
      return "";
  }
}

function formatArea(property) {
  const area = property?.size ?? property?.area;

  if (area === null || area === undefined || area === "") {
    return null;
  }

  const unit = property?.areaUnit || "sqm";
  return `${area} ${unit}`;
}

function formatDate(value) {
  if (!value) return "â€”";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "â€”";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getAmenities(property) {
  const amenities = Array.isArray(property?.amenities)
    ? property.amenities
    : [];

  return amenities.filter(
    (amenity) => typeof amenity === "string" && amenity.trim()
  );
}

function getContactPhone(property) {
  return (
    property?.agentPhone ||
    property?.ownerPhone ||
    property?.contactPhone ||
    property?.phone ||
    ""
  );
}

function getWhatsAppNumber(phone) {
  return String(phone || "").replace(/\D/g, "");
}

export default function NewListingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAgentRepost = searchParams.get("source") === "AGENT_REPOST";


  

  const propertyId = Array.isArray(params?.id)
    ? params.id[0]
    : params?.id;

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [shareMessage, setShareMessage] = useState("");

  const thumbnailRef = useRef(null);

  const savedProperties = useSavedProperties();
  const isSaved = savedProperties?.isSaved ?? (() => false);
  const toggleSave = savedProperties?.toggleSave ?? (() => {});

  const fetchProperty = useCallback(async (signal) => {
    if (!propertyId) {
      setError("The property link is invalid.");
      setProperty(null);
      setLoading(false);
      return;
    }

    const isOrdinaryProperty = !isAgentRepost;
    const endpoint = isOrdinaryProperty
      ? `${API_URL}/api/properties/${encodeURIComponent(propertyId)}`
      : `${API_URL}/api/agent-reposts/public/${encodeURIComponent(propertyId)}`;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal,
      });

      if (response.status === 404) {
        throw new Error(
          "This property could not be found or is no longer available."
        );
      }

      if (!response.ok) {
        throw new Error("Unable to load this property. Please try again.");
      }

      const data = await response.json();

      const result = isOrdinaryProperty
        ? data?.property ?? data?.data ?? data
        : data?.repost ?? data?.data?.repost ?? data?.data;

      if (!result || result.id === undefined) {
        throw new Error("The server returned an invalid property response.");
      }

      setProperty({
        ...result,
        sourceType: isOrdinaryProperty ? "PROPERTY" : "AGENT_REPOST",
      });
      setActiveImageIndex(0);
    } catch (err) {
      if (err.name !== "AbortError") {
        setProperty(null);
        setError(
          err.message || "Something went wrong while loading the property."
        );
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [propertyId, isAgentRepost]);

  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchProperty(controller.signal);
      }
    });

    return () => controller.abort();
  }, [fetchProperty]);

  const propertyImages = useMemo(
    () => getPropertyImages(property),
    [property]
  );

  const activeImage =
    propertyImages[activeImageIndex] ||
    PLACEHOLDER_IMAGE;

  const location = getPropertyLocation(property);
  const price = formatPrice(property);
  const period = formatPeriod(property);
  const propertyType = getPropertyType(property);
  const listingType = getListingType(property);
  const amenities = getAmenities(property);
  const area = formatArea(property);
  const saved = property ? isSaved(property.id) : false;
  const contactPhone = getContactPhone(property);
  const whatsappNumber = getWhatsAppNumber(contactPhone);

  const handlePreviousImage = () => {
    if (propertyImages.length <= 1) return;

    setActiveImageIndex((current) =>
      current === 0 ? propertyImages.length - 1 : current - 1
    );
  };

  const handleNextImage = () => {
    if (propertyImages.length <= 1) return;

    setActiveImageIndex((current) =>
      current === propertyImages.length - 1 ? 0 : current + 1
    );
  };

  const scrollThumbnails = (direction) => {
    thumbnailRef.current?.scrollBy({
      left: direction === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  const handleShare = async () => {
    if (!property || typeof window === "undefined") return;

    const shareData = {
      title: property.title || "Property on TALPLACE",
      text: `Check out this property on TALPLACE: ${property.title || ""}`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setShareMessage("Property link copied.");
      } else {
        setShareMessage("Copy the property link from your browser address bar.");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setShareMessage("Unable to share this link. Please try again.");
      }
    }
  };

  const handleWhatsApp = () => {
    if (!property || typeof window === "undefined") return;

    const message = [
      `Hello, I'm interested in this property on TALPLACE:`,
      "",
      property.title || "Property listing",
      `Location: ${location}`,
      `Price: ${price}${period ? ` per ${period}` : ""}`,
      "",
      `Property link: ${window.location.href}`,
    ].join("\n");

    const url = whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSave = () => {
    if (!property) return;
    toggleSave(property.id);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f8fa] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-[1600px] animate-pulse">
          <div className="mb-5 h-11 w-24 rounded-xl bg-slate-200" />
          <div className="h-[300px] rounded-2xl bg-slate-200 sm:h-[430px] lg:h-[560px]" />
          <div className="mt-5 h-36 rounded-2xl bg-slate-200" />
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-5">
              <div className="h-52 rounded-2xl bg-slate-200" />
              <div className="h-48 rounded-2xl bg-slate-200" />
            </div>
            <div className="h-72 rounded-2xl bg-slate-200" />
          </div>
          <p className="mt-5 text-center text-sm text-slate-500">
            Loading property details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !property) {
    return (
      <main className="min-h-screen w-full bg-[#f6f8fa] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex min-h-[60vh] max-w-[1600px] items-center justify-center">
          <div className="w-full max-w-md text-center">
            <div
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: NAVY }}
            >
              <MapPin size={28} />
            </div>

            <h1 className="text-2xl font-black sm:text-3xl" style={{ color: NAVY }}>
              {error.includes("invalid") ? "Invalid property link" : "Property unavailable"}
            </h1>

            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              {error || "This property may have been removed or is no longer published."}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => fetchProperty()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold transition hover:bg-slate-50"
                style={{ color: NAVY }}
              >
                <RefreshCw size={16} />
                Try again
              </button>

              <Link
                href="/new-listings"
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
                style={{ backgroundColor: NAVY }}
              >
                <ArrowLeft size={17} />
                Back to new listings
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f6f8fa]">
      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-3 pt-12 py-4 sm:px-5 lg:px-7 xl:px-10">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold transition hover:bg-slate-50 sm:text-base"
            style={{ color: NAVY }}
          >
            <ArrowLeft size={18} />
            Back
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share property"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:bg-slate-50"
              style={{ color: NAVY }}
            >
              <Share2 size={19} />
            </button>

            <button
              type="button"
              onClick={handleSave}
              aria-label={saved ? "Remove saved property" : "Save property"}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                saved
                  ? "border-red-200 bg-red-50 text-red-500"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
              style={!saved ? { color: NAVY } : undefined}
            >
              <Heart size={20} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        </div>

        {shareMessage && (
          <div className="mx-auto max-w-[1600px] px-3 pb-3 text-right text-sm text-slate-600 sm:px-5 lg:px-7 xl:px-10">
            {shareMessage}
            <button
              type="button"
              onClick={() => setShareMessage("")}
              className="ml-2 font-semibold text-[#034361] underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </header>

      <div className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-5 sm:py-6 lg:px-7 xl:px-10">
        {/* GALLERY */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="relative h-[300px] overflow-hidden bg-slate-100 sm:h-[430px] lg:h-[560px]">
            <img
              src={activeImage}
              alt={property.title || "Property image"}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = PLACEHOLDER_IMAGE;
              }}
              className="h-full w-full object-cover transition duration-500"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />

            <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-6 sm:top-6">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-black shadow-lg sm:text-sm"
                style={{ backgroundColor: GOLD, color: NAVY }}
              >
                <Sparkles size={14} />
                New Listing
              </span>

              {property.verified && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-black shadow-lg sm:text-sm" style={{ color: NAVY }}>
                  <ShieldCheck size={14} style={{ color: GOLD_DARK }} />
                  Verified
                </span>
              )}
            </div>

            {propertyImages.length > 1 && (
              <div className="absolute right-4 top-4 rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white backdrop-blur sm:right-6 sm:top-6 sm:text-sm">
                {activeImageIndex + 1} / {propertyImages.length}
              </div>
            )}

            {propertyImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePreviousImage}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70 sm:left-5"
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70 sm:right-5"
                >
                  <ArrowRight size={20} />
                </button>
              </>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 lg:p-8">
              <div className="max-w-4xl text-white">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold sm:text-base">
                  <MapPin size={17} />
                  {location}
                </div>
                <h1 className="text-2xl font-black leading-tight sm:text-3xl lg:text-5xl">
                  {property.title || "Property listing"}
                </h1>
              </div>
            </div>
          </div>

          {propertyImages.length > 1 && (
            <div className="relative border-t border-slate-200 bg-white p-3 sm:p-4">
              <button
                type="button"
                onClick={() => scrollThumbnails("left")}
                aria-label="Scroll thumbnails left"
                className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white shadow-md transition hover:bg-slate-50"
                style={{ color: NAVY }}
              >
                <ArrowLeft size={17} />
              </button>

              <div
                ref={thumbnailRef}
                className="flex gap-3 overflow-x-auto scroll-smooth px-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {propertyImages.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`View image ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-36 ${
                      activeImageIndex === index
                        ? "border-[#d4af37] ring-2 ring-[#d4af37]/20"
                        : "border-transparent hover:border-slate-300"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${property.title || "Property"} ${index + 1}`}
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollThumbnails("right")}
                aria-label="Scroll thumbnails right"
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white shadow-md transition hover:bg-slate-50"
                style={{ color: NAVY }}
              >
                <ArrowRight size={17} />
              </button>
            </div>
          )}
        </section>

        {/* PRICE AND QUICK INFO */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold sm:text-sm"
                  style={{ backgroundColor: "rgba(1, 22, 63, 0.06)", color: NAVY }}
                >
                  {listingType}
                </span>
                {property.verified && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold sm:text-sm"
                    style={{ backgroundColor: "rgba(212, 175, 55, 0.12)", color: GOLD_DARK }}
                  >
                    <ShieldCheck size={14} />
                    Verified Property
                  </span>
                )}
              </div>

              <div className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl" style={{ color: NAVY }}>
                {price}
              </div>

              {period && (
                <p className="mt-1 text-sm font-medium text-slate-500 sm:text-base">
                  per {period}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <InfoPill icon={<BedDouble size={18} />} label="Bedrooms" value={property.bedrooms ?? property.beds} />
              <InfoPill icon={<Bath size={18} />} label="Bathrooms" value={property.bathrooms ?? property.baths} />
              <InfoPill icon={<Maximize size={18} />} label="Size" value={area || property.size} />
              <InfoPill icon={<Calendar size={18} />} label="Listed" value={formatDate(property.publishedAt || property.createdAt)} />
            </div>
          </div>
        </section>

        {/* MAIN CONTENT */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="min-w-0 space-y-5">
            {property.verified && (
              <section
                className="rounded-2xl p-5 sm:p-6"
                style={{ border: "1px solid rgba(212, 175, 55, 0.30)", backgroundColor: "rgba(212, 175, 55, 0.08)" }}
              >
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: "rgba(212, 175, 55, 0.16)", color: GOLD_DARK }}>
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <h2 className="text-base font-black sm:text-lg" style={{ color: NAVY }}>
                      Verified Property
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-slate-600 sm:text-base">
                      This property has been marked as verified on TALPLACE.
                      Confirm the details with the agent before making any payment.
                    </p>
                  </div>
                </div>
              </section>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-7">
              <h2 className="text-xl font-black sm:text-2xl" style={{ color: NAVY }}>
                Property Overview
              </h2>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <PropertyDetail icon={<BedDouble size={19} />} label="Bedrooms" value={property.bedrooms ?? property.beds} />
                <PropertyDetail icon={<Bath size={19} />} label="Bathrooms" value={property.bathrooms ?? property.baths} />
                <PropertyDetail icon={<Maximize size={19} />} label="Property Size" value={area || property.size} />
                <PropertyDetail icon={<Calendar size={19} />} label="Year Built" value={property.yearBuilt} />
                <PropertyDetail icon={<ArrowUpRight size={19} />} label="Property Type" value={propertyType} />
                <PropertyDetail icon={<MapPin size={19} />} label="Location" value={location} />
                <PropertyDetail icon={<Car size={19} />} label="Parking" value={property.parkingSpaces ?? property.parking} />
                <PropertyDetail icon={<Check size={19} />} label="Toilets" value={property.toilets} />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-7">
              <h2 className="text-xl font-black sm:text-2xl" style={{ color: NAVY }}>
                About this property
              </h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
                {property.description || "No property description has been provided yet."}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-7">
              <h2 className="text-xl font-black sm:text-2xl" style={{ color: NAVY }}>
                Amenities & Features
              </h2>

              {amenities.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {amenities.map((amenity) => (
                    <div key={amenity} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: "rgba(212, 175, 55, 0.14)", color: GOLD_DARK }}>
                        <Check size={16} />
                      </div>
                      <span className="text-sm font-semibold text-slate-700 sm:text-base">
                        {amenity}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-slate-500">
                  No amenities have been added to this listing.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:p-7">
              <h2 className="text-xl font-black sm:text-2xl" style={{ color: NAVY }}>
                Location
              </h2>
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: NAVY }}>
                  <MapPin size={19} />
                </div>
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold sm:text-base" style={{ color: NAVY }}>
                    {location}
                  </p>
                  <p className="mt-1 break-words text-xs text-slate-500 sm:text-sm">
                    {property.address || [property.city, property.state, property.country].filter(Boolean).join(", ") || "Contact the agent for the full address."}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-amber-100 bg-amber-50 p-5 sm:p-6">
              <div className="flex gap-4">
                <ShieldCheck size={23} className="mt-0.5 shrink-0 text-amber-600" />
                <div>
                  <h2 className="font-black sm:text-lg" style={{ color: NAVY }}>
                    Stay safe
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Never send money before viewing the property and confirming
                    the agent and property details. Verify all payment instructions
                    independently.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* CONTACT SIDEBAR */}
          <aside id="contact" className="space-y-5 lg:sticky lg:top-5 lg:self-start">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full text-white" style={{ backgroundColor: NAVY }}>
                  <Sparkles size={23} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    New Listing
                  </p>
                  <h3 className="text-lg font-black" style={{ color: NAVY }}>
                    Interested in this property?
                  </h3>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f6faf7] px-4 py-3.5 text-sm font-black text-black transition hover:bg-[#e5e6e5] sm:text-base"
                >
                  <Image
                    src="/whatsapp-logo.png"
                    alt="WhatsApp"
                    width={28}
                    height={28}
                    className="h-7 w-7 object-contain"
                  />
                  WhatsApp Agent
                </button>

                {contactPhone ? (
                  <a
                    href={`tel:${contactPhone}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-black transition hover:bg-slate-50 sm:text-base"
                    style={{ color: NAVY }}
                  >
                    <Phone size={18} />
                    Call Agent
                  </a>
                ) : (
                  <p className="rounded-xl bg-slate-50 px-4 py-3 text-center text-xs leading-5 text-slate-500">
                    No direct phone number is available for this listing. You can
                    still send an enquiry through WhatsApp.
                  </p>
                )}
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-xs leading-5 text-slate-500">
                  Confirm the property details and arrange a viewing before making
                  any payment.
                </p>
              </div>
            </section>

            <section className="rounded-2xl p-5 text-white shadow-sm sm:p-6" style={{ backgroundColor: NAVY }}>
              <p className="text-xs font-bold uppercase tracking-wide text-white/60">
                Property Price
              </p>
              <p className="mt-2 break-words text-2xl font-black sm:text-3xl">
                {price}
              </p>
              {period && <p className="mt-1 text-sm text-white/60">per {period}</p>}

              <button
                type="button"
                onClick={handleWhatsApp}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-black transition hover:brightness-95 sm:text-base"
                style={{ backgroundColor: GOLD, color: NAVY }}
              >
                <MessageCircle size={18} />
                Enquire About Property
              </button>
            </section>

            <section className="rounded-2xl p-5 shadow-sm sm:p-6" style={{ border: "1px solid rgba(212, 175, 55, 0.40)", backgroundColor: "rgba(212, 175, 55, 0.07)" }}>
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 shrink-0" style={{ color: GOLD_DARK }} />
                <div>
                  <h3 className="font-black" style={{ color: NAVY }}>
                    New on TALPLACE
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Contact the listing agent to confirm availability, viewing
                    arrangements and the latest price.
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl p-5 text-white sm:p-6" style={{ backgroundColor: NAVY }}>
              <h3 className="text-lg font-black">
                Looking for another property?
              </h3>
              <p className="mt-2 text-sm leading-6 text-white/70">
                Browse more newly listed properties available on TALPLACE.
              </p>
              <Link
                href="/new-listings"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black transition hover:bg-slate-100"
                style={{ color: NAVY }}
              >
                View new listings
                <ArrowUpRight size={17} />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function InfoPill({ icon, label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3">
      <div className="flex items-center gap-2" style={{ color: GOLD_DARK }}>
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:text-[11px]">
          {label}
        </span>
      </div>
      <p className="mt-1 break-words text-sm font-black sm:text-base" style={{ color: NAVY }}>
        {value ?? "â€”"}
      </p>
    </div>
  );
}

function PropertyDetail({ icon, label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div style={{ color: GOLD_DARK }}>{icon}</div>
      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-black sm:text-base" style={{ color: NAVY }}>
        {value ?? "â€”"}
      </p>
    </div>
  );
}
