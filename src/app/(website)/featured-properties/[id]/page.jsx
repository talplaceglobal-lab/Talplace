"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bath,
  BedDouble,
  Calendar,
  Check,
  Heart,
  MapPin,
  Maximize,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { optimizeCloudinaryImage } from "@/lib/cloudinaryImage";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const PROPERTY_PLACEHOLDER = "/images/property-placeholder.jpg";

function formatPropertyPrice(price, currency = "NGN") {
  if (price === null || price === undefined || price === "") {
    return "Price on request";
  }

  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return String(price);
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

function normalizeProperty(data) {
  if (!data || typeof data !== "object") return null;

  const imageList = Array.isArray(data.images)
    ? data.images
        .map((image) =>
          typeof image === "string" ? image : image?.url
        )
        .filter(Boolean)
    : [];

  const mainImage =
    data.image || imageList[0] || PROPERTY_PLACEHOLDER;

  const images = [
    ...new Set([mainImage, ...imageList].filter(Boolean)),
  ];

  const locationParts = [
    data.address,
    data.city,
    data.state,
    data.country,
  ]
    .filter(Boolean)
    .filter(
      (value, index, array) => array.indexOf(value) === index
    );

  const rawListingType = String(data.listingType || "").toUpperCase();

  const listingTypeLabels = {
    SALE: "For Sale",
    RENT: "For Rent",
    SHORT_LET: "Short Let",
  };

  const rawType = data.type || data.propertyType || "";

  const propertyType = String(rawType)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());

  const rawAmenities = data.amenities;

  let amenities = [];

  if (Array.isArray(rawAmenities)) {
    amenities = rawAmenities;
  } else if (typeof rawAmenities === "string") {
    try {
      const parsed = JSON.parse(rawAmenities);
      amenities = Array.isArray(parsed)
        ? parsed
        : rawAmenities.split(",");
    } catch {
      amenities = rawAmenities.split(",");
    }
  }

  amenities = amenities
    .map((item) =>
      typeof item === "string" ? item.trim() : ""
    )
    .filter(Boolean);

  const phone =
    data.agentPhone ||
    data.ownerPhone ||
    data.agent?.phone ||
    data.owner?.phone ||
    "";

  const verifiedAt = data.verifiedAt
    ? new Date(data.verifiedAt)
    : null;

  const verifiedDate =
    verifiedAt && !Number.isNaN(verifiedAt.getTime())
      ? `Verified ${verifiedAt.toLocaleDateString("en-NG")}`
      : "";

  return {
    ...data,
    id: data.id,
    title: data.title || "Property listing",
    description:
      data.description ||
      "No description is available for this property.",
    image: mainImage,
    images,
    location: locationParts.join(", ") || "Location not provided",
    listingType:
      listingTypeLabels[rawListingType] ||
      rawListingType.replaceAll("_", " ") ||
      "Property",
    propertyType: propertyType || "Property",
    price: formatPropertyPrice(
      data.price,
      data.currency || "NGN"
    ),
    pricePeriod: data.pricePeriod || "",
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    size: data.area ?? data.size,
    yearBuilt: data.yearBuilt,
    featured: Boolean(data.featured),
    verified: Boolean(data.verified),
    verifiedDate,
    amenities,
    phone,
  };
}

export default function FeaturedPropertiesDetailsPage({ params }) {
  const { id } = use(params);
  const router = useRouter();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [saved, setSaved] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const thumbnailRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProperty() {
      setLoading(true);
      setError("");
      setProperty(null);
      setActiveImageIndex(0);

      try {
        const response = await fetch(
          `${API_URL}/api/properties/${encodeURIComponent(id)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            result?.message ||
              (response.status === 404
                ? "This property could not be found or is no longer published."
                : "Unable to load this property.")
          );
        }

        const data =
          result?.property ||
          result?.data?.property ||
          result?.data ||
          result;

        if (!data || data.id === undefined || data.id === null) {
          throw new Error("The server returned invalid property data.");
        }

        const normalized = normalizeProperty(data);

        if (!normalized) {
          throw new Error("Unable to read the property details.");
        }

        setProperty(normalized);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message ||
              "Something went wrong while loading this property."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (id !== undefined && id !== null && id !== "") {
      fetchProperty();
    }

    return () => controller.abort();
  }, [id]);

  const propertyImages = useMemo(() => {
    if (!property) return [];

    return [
      ...new Set(
        [property.image, ...(property.images || [])].filter(Boolean)
      ),
    ];
  }, [property]);

  const activeImage =
    propertyImages[activeImageIndex] || property?.image;

  const handlePreviousImage = () => {
    if (propertyImages.length <= 1) return;

    setActiveImageIndex((current) =>
      current === 0
        ? propertyImages.length - 1
        : current - 1
    );
  };

  const handleNextImage = () => {
    if (propertyImages.length <= 1) return;

    setActiveImageIndex((current) =>
      current === propertyImages.length - 1
        ? 0
        : current + 1
    );
  };

  const handleImageChange = (index) => {
    setActiveImageIndex(index);
  };

  const scrollThumbnails = (direction) => {
    if (!thumbnailRef.current) return;

    thumbnailRef.current.scrollBy({
      left: direction === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  const handleShare = async () => {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: property?.title || "Property listing",
          text: `Check out this property: ${property?.title || ""}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Property link copied.");
      }
    } catch {
      // Sharing was cancelled or unavailable.
    }
  };

  const handleWhatsApp = () => {
    if (!property) return;

    const message = encodeURIComponent(
      `Hello, I'm interested in this property:\n\n` +
        `${property.title}\n` +
        `${property.location}\n` +
        `${property.price}\n\n` +
        `Property link: ${window.location.href}`
    );

    const phone = String(property.phone || "").replace(/\D/g, "");

    const whatsappUrl = phone
      ? `https://wa.me/${phone}?text=${message}`
      : `https://wa.me/?text=${message}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  if (loading && id) {
    return (
      <main className="min-h-screen bg-[#f6f8fa] px-4 py-10 dark:bg-[#071321] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px] animate-pulse space-y-5">
          <div className="h-10 w-28 rounded-xl bg-slate-200 dark:bg-white/10" />
          <div className="h-[300px] rounded-2xl bg-slate-200 dark:bg-white/10 sm:h-[430px] lg:h-[560px]" />
          <div className="h-36 rounded-2xl bg-slate-200 dark:bg-white/10" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="h-72 rounded-2xl bg-slate-200 dark:bg-white/10" />
            <div className="h-72 rounded-2xl bg-slate-200 dark:bg-white/10" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !property || !id) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8fa] px-4 py-10 dark:bg-[#071321]">
        <div className="max-w-lg text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#01163F] text-white dark:bg-[#102033] dark:text-[#D4AF37]">
            <MapPin size={28} />
          </div>

          <h1 className="text-2xl font-black text-[#01163F] dark:text-gray-100 sm:text-3xl">
            Property not found
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-gray-400 sm:text-base">
            {error ||
              "This property may have been removed or is no longer published."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-[#01163F] dark:border-white/10 dark:text-gray-100"
            >
              <ArrowLeft size={17} />
              Go back
            </button>

            <Link
              href="/featured-properties"
              className="inline-flex items-center gap-2 rounded-xl bg-[#01163F] px-5 py-3 text-sm font-bold text-white dark:bg-[#D4AF37] dark:text-[#01163F]"
            >
              Browse properties
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f6f8fa] transition-colors duration-300 dark:bg-[#071321]">
      {/* TOP NAV */}
      <header className="border-b border-slate-200 bg-white transition-colors dark:border-white/10 dark:bg-[#0B1929]">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-3 py-4 pt-12 sm:px-5 lg:px-7 xl:px-10">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#01163F] transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#102033] dark:text-gray-100 dark:hover:bg-white/10 sm:text-base"
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#01163F] transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#102033] dark:text-gray-200 dark:hover:bg-white/10"
              aria-label="Share property"
            >
              <Share2 size={19} />
            </button>

            <button
              type="button"
              onClick={() => setSaved((value) => !value)}
              aria-label={saved ? "Remove saved property" : "Save property"}
              aria-pressed={saved}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                saved
                  ? "border-red-200 bg-red-50 text-red-500 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-400"
                  : "border-slate-200 bg-white text-[#01163F] hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#102033] dark:text-gray-200 dark:hover:bg-white/10"
              }`}
            >
              <Heart
                size={20}
                fill={saved ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>
      </header>

      {/* PAGE CONTENT */}
      <div className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-5 sm:py-6 lg:px-7 xl:px-10">
        {/* HERO / GALLERY */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033]">
          <div className="relative h-[300px] overflow-hidden sm:h-[430px] lg:h-[560px]">
            <Image
              src={optimizeCloudinaryImage(activeImage, {
                width: 1600,
                quality: "auto",
                format: "auto",
              })}
              alt={property.title}
              fill
              priority
              sizes="100vw"
              className="object-cover transition duration-500"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />

            {/* BADGES */}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-6 sm:top-6">
              {property.featured && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1.5 text-xs font-black text-[#01163F] shadow-lg sm:text-sm">
                  <Sparkles size={14} />
                  Featured
                </span>
              )}

              {property.verified && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-black text-[#01163F] shadow-lg sm:text-sm">
                  <BadgeCheck size={14} className="text-[#D4AF37]" />
                  Verified
                </span>
              )}
            </div>

            {/* IMAGE COUNTER */}
            {propertyImages.length > 1 && (
              <div className="absolute right-4 top-4 rounded-full bg-black/60 px-3 py-1.5 text-xs font-bold text-white backdrop-blur sm:right-6 sm:top-6 sm:text-sm">
                {activeImageIndex + 1} / {propertyImages.length}
              </div>
            )}

            {/* PREVIOUS */}
            {propertyImages.length > 1 && (
              <button
                type="button"
                onClick={handlePreviousImage}
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70 sm:left-5"
                aria-label="Previous image"
              >
                <ArrowLeft size={20} />
              </button>
            )}

            {/* NEXT */}
            {propertyImages.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70 sm:right-5"
                aria-label="Next image"
              >
                <ArrowRight size={20} />
              </button>
            )}

            {/* HERO TITLE */}
            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 lg:p-8">
              <div className="max-w-4xl text-white">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold sm:text-base">
                  <MapPin size={17} />
                  {property.location}
                </div>

                <h1 className="text-2xl font-black leading-tight sm:text-3xl lg:text-5xl">
                  {property.title}
                </h1>
              </div>
            </div>
          </div>

          {/* THUMBNAILS */}
          {propertyImages.length > 1 && (
            <div className="relative border-t border-slate-200 bg-white p-3 transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-4">
              <button
                type="button"
                onClick={() => scrollThumbnails("left")}
                className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#01163F] shadow-md transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-100 dark:hover:bg-white/10"
                aria-label="Scroll thumbnails left"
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
                    onClick={() => handleImageChange(index)}
                    aria-label={`View property image ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-36 ${
                      activeImageIndex === index
                        ? "border-[#D4AF37] ring-2 ring-[#D4AF37]/20"
                        : "border-transparent hover:border-slate-300 dark:hover:border-white/30"
                    }`}
                  >
                    <Image
                      src={optimizeCloudinaryImage(image, {
                        width: 240,
                        quality: "auto",
                        format: "auto",
                      })}
                      alt={`${property.title} ${index + 1}`}
                      fill
                      sizes="144px"
                      className="object-cover"
                    />

                    {activeImageIndex === index && (
                      <div className="absolute inset-0 bg-[#D4AF37]/10" />
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollThumbnails("right")}
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#01163F] shadow-md transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-100 dark:hover:bg-white/10"
                aria-label="Scroll thumbnails right"
              >
                <ArrowRight size={17} />
              </button>
            </div>
          )}
        </section>

        {/* PRICE + QUICK INFO */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#01163F]/5 px-3 py-1 text-xs font-bold text-[#01163F] dark:bg-white/10 dark:text-gray-200 sm:text-sm">
                  {property.listingType}
                </span>

                {property.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F1D8] px-3 py-1 text-xs font-bold text-[#8B6F16] dark:bg-[#D4AF37]/10 dark:text-[#E4C75A] sm:text-sm">
                    <BadgeCheck size={14} />
                    Verified Property
                  </span>
                )}
              </div>

              <div className="text-3xl font-black tracking-tight text-[#01163F] dark:text-gray-100 sm:text-4xl lg:text-5xl">
                {property.price}
              </div>

              {property.pricePeriod && (
                <p className="mt-1 text-sm font-medium text-slate-500 dark:text-gray-400 sm:text-base">
                  per {property.pricePeriod}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <InfoPill
                icon={<BedDouble size={18} />}
                label="Bedrooms"
                value={property.bedrooms}
              />

              <InfoPill
                icon={<Bath size={18} />}
                label="Bathrooms"
                value={property.bathrooms}
              />

              <InfoPill
                icon={<Maximize size={18} />}
                label="Size"
                value={
                  property.size !== null &&
                  property.size !== undefined &&
                  property.size !== ""
                    ? `${property.size} sqm`
                    : "—"
                }
              />

              <InfoPill
                icon={<Calendar size={18} />}
                label="Built"
                value={property.yearBuilt}
              />
            </div>
          </div>
        </section>

        {/* MAIN CONTENT + SIDEBAR */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
          {/* LEFT CONTENT */}
          <div className="space-y-5">
            {/* VERIFIED NOTICE */}
            {property.verified && (
              <section className="rounded-2xl border border-[#D4AF37]/30 bg-[#F8F1D8] p-5 dark:bg-[#282715] sm:p-6">
                <div className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#01163F] dark:text-[#E4C75A]">
                    <ShieldCheck size={22} />
                  </div>

                  <div>
                    <h2 className="text-base font-black text-[#01163F] dark:text-gray-100 sm:text-lg">
                      Verified Property
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-300 sm:text-base">
                      This property has been reviewed and verified by
                      TalPlace. Information and listing details are
                      checked before being displayed.
                    </p>

                    {property.verifiedDate && (
                      <p className="mt-2 text-xs font-bold text-[#8B6F16] dark:text-[#E4C75A] sm:text-sm">
                        {property.verifiedDate}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* PROPERTY OVERVIEW */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
              <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                Property Overview
              </h2>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <PropertyDetail
                  icon={<BedDouble size={19} />}
                  label="Bedrooms"
                  value={property.bedrooms}
                />

                <PropertyDetail
                  icon={<Bath size={19} />}
                  label="Bathrooms"
                  value={property.bathrooms}
                />

                <PropertyDetail
                  icon={<Maximize size={19} />}
                  label="Property Size"
                  value={
                    property.size !== null &&
                    property.size !== undefined &&
                    property.size !== ""
                      ? `${property.size} sqm`
                      : undefined
                  }
                />

                <PropertyDetail
                  icon={<Calendar size={19} />}
                  label="Year Built"
                  value={property.yearBuilt}
                />

                <PropertyDetail
                  icon={<ArrowUpRight size={19} />}
                  label="Property Type"
                  value={property.propertyType}
                />

                <PropertyDetail
                  icon={<MapPin size={19} />}
                  label="Location"
                  value={property.location}
                />
              </div>
            </section>

            {/* DESCRIPTION */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
              <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                About this property
              </h2>

              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-gray-300 sm:text-base lg:text-lg">
                {property.description}
              </p>
            </section>

            {/* AMENITIES */}
            {property.amenities.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
                <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                  Amenities & Features
                </h2>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {property.amenities.map((amenity, index) => (
                    <div
                      key={`${amenity}-${index}`}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-[#0B1929]"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8F1D8] text-[#8B6F16] dark:bg-[#D4AF37]/10 dark:text-[#E4C75A]">
                        <Check size={16} />
                      </div>

                      <span className="text-sm font-semibold text-slate-700 dark:text-gray-200 sm:text-base">
                        {amenity}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* LOCATION */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
              <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                Location
              </h2>

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0B1929]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#01163F] text-white dark:bg-[#D4AF37] dark:text-[#01163F]">
                  <MapPin size={19} />
                </div>

                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-[#01163F] dark:text-gray-100 sm:text-base">
                    {property.location}
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                    Property location
                  </p>
                </div>
              </div>
            </section>

            {/* SAFETY */}
            <section className="rounded-2xl border border-amber-100 bg-amber-50 p-5 transition-colors dark:border-amber-400/20 dark:bg-[#261F14] sm:p-6">
              <div className="flex gap-4">
                <ShieldCheck
                  size={23}
                  className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                />

                <div>
                  <h2 className="font-black text-[#01163F] dark:text-gray-100 sm:text-lg">
                    Stay safe
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-300">
                    Never send money before viewing the property and
                    confirming the agent and property details. Use
                    TalPlace verified channels whenever possible.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT SIDEBAR */}
          <aside
            id="contact"
            className="space-y-5 lg:sticky lg:top-5 lg:self-start"
          >
            {/* AGENT CARD */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#01163F] text-white dark:bg-[#D4AF37] dark:text-[#01163F]">
                  <BadgeCheck size={23} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                    Listing Agent
                  </p>

                  <h3 className="text-lg font-black text-[#01163F] dark:text-gray-100">
                    {property.agent?.name ||
                      property.agentName ||
                      property.owner?.name ||
                      property.ownerName ||
                      "TalPlace Property Contact"}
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
                    width={35}
                    height={35}
                    className="h-7 w-7 object-contain"
                  />
                  WhatsApp Agent
                </button>

                {property.phone ? (
                  <a
                    href={`tel:${String(property.phone).replace(/[^\d+]/g, "")}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-black text-[#01163F] transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-100 dark:hover:bg-white/10 sm:text-base"
                  >
                    <Phone size={18} />
                    Call Agent
                  </a>
                ) : (
                  <p className="rounded-xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-500 dark:bg-[#0B1929] dark:text-gray-400">
                    Phone number is not available yet.
                  </p>
                )}
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-[#0B1929]">
                <p className="text-xs leading-5 text-slate-500 dark:text-gray-400">
                  For your safety, confirm the property details and
                  arrange a viewing before making any payment.
                </p>
              </div>
            </section>

            {/* PRICE CARD */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                Property Price
              </p>

              <p className="mt-2 break-words text-2xl font-black text-[#01163F] dark:text-gray-100 sm:text-3xl">
                {property.price}
              </p>

              {property.pricePeriod && (
                <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
                  per {property.pricePeriod}
                </p>
              )}

              <button
                type="button"
                onClick={handleWhatsApp}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#01163F] px-4 py-3.5 text-sm font-black text-white transition hover:bg-[#022B6D] dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E4C75A] sm:text-base"
              >
                <MessageCircle size={18} />
                Enquire About Property
              </button>
            </section>

            {/* VERIFIED CARD */}
            {property.verified && (
              <section className="rounded-2xl border border-[#D4AF37]/30 bg-[#F8F1D8] p-5 transition-colors dark:bg-[#282715] sm:p-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 shrink-0 text-[#8B6F16] dark:text-[#E4C75A]" />

                  <div>
                    <h3 className="font-black text-[#01163F] dark:text-gray-100">
                      Verified by TalPlace
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-300">
                      This listing has passed TalPlace verification
                      checks.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* HELP CARD */}
            <section className="rounded-2xl bg-[#01163F] p-5 text-white sm:p-6">
              <h3 className="text-lg font-black">
                Need help finding a property?
              </h3>

              <p className="mt-2 text-sm leading-6 text-white/70">
                Browse more featured properties available on TalPlace.
              </p>

              <Link
                href="/featured-properties"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-black text-[#01163F] transition hover:bg-[#B8962E]"
              >
                View properties
                <ArrowUpRight size={17} />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

/* INFO PILL */

function InfoPill({ icon, label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3 transition-colors dark:border-white/10 dark:bg-[#0B1929]">
      <div className="flex items-center gap-2 text-[#D4AF37]">
        {icon}

        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400">
          {label}
        </span>
      </div>

      <p className="mt-1 break-words text-sm font-black text-[#01163F] dark:text-gray-100 sm:text-base">
        {value !== null && value !== undefined && value !== ""
          ? value
          : "—"}
      </p>
    </div>
  );
}

/* PROPERTY DETAIL */

function PropertyDetail({ icon, label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-4 transition-colors dark:border-white/10 dark:bg-[#0B1929]">
      <div className="text-[#D4AF37]">{icon}</div>

      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-black text-[#01163F] dark:text-gray-100 sm:text-base">
        {value !== null && value !== undefined && value !== ""
          ? value
          : "—"}
      </p>
    </div>
  );
}
