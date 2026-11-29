
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const PLACEHOLDER_IMAGE = "/images/property-placeholder.jpg";

export default function VerifiedPropertyDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const id = params?.id;

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [saved, setSaved] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const thumbnailRef = useRef(null);

  const fetchProperty = useCallback(
    async (signal) => {
      if (!id || !/^\d+$/.test(String(id))) {
        setProperty(null);
        setFetchError("The property ID is invalid.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setFetchError("");

        const response = await fetch(
          `${API_URL}/api/properties/${encodeURIComponent(id)}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal,
          }
        );

        if (response.status === 404) {
          setProperty(null);
          setFetchError("");
          return;
        }

        if (!response.ok) {
          throw new Error(
            `Unable to load this property (${response.status}).`
          );
        }

        const data = await response.json();

        const result =
          data.property ??
          data.data?.property ??
          data.data ??
          data;

        if (!result || typeof result !== "object" || !result.id) {
          throw new Error("The server returned invalid property data.");
        }

        // Never display an ordinary published property as verified.
        if (
          result.verified !== true &&
          result.isVerified !== true
        ) {
          setProperty(null);
          setFetchError("");
          return;
        }

        setProperty(result);
        setActiveImageIndex(0);
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Failed to load verified property:", error);
        setFetchError(
          error.message || "Something went wrong loading this property."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();

    fetchProperty(controller.signal);

    return () => controller.abort();
  }, [fetchProperty]);

  const propertyImages = useMemo(() => {
    if (!property) return [PLACEHOLDER_IMAGE];

    const rawImages = [
      ...(Array.isArray(property.images) ? property.images : []),
      property.image,
    ];

    const urls = rawImages
      .map((item) => {
        if (typeof item === "string") return item;
        return item?.url || item?.secureUrl || "";
      })
      .filter(Boolean);

    return urls.length ? [...new Set(urls)] : [PLACEHOLDER_IMAGE];
  }, [property]);

  const activeImage =
    propertyImages[activeImageIndex] || PLACEHOLDER_IMAGE;

  const location = useMemo(() => {
    if (!property) return "";

    return (
      property.location ||
      [
        property.address,
        property.city,
        property.state,
        property.country,
      ]
        .filter(Boolean)
        .filter((value, index, array) => array.indexOf(value) === index)
        .join(", ") ||
      "Location not provided"
    );
  }, [property]);

  const price = useMemo(() => {
    if (!property) return "";

    const amount = Number(property.price);

    if (!Number.isFinite(amount)) {
      return String(property.price ?? "Price on request");
    }

    const currency = property.currency || "NGN";

    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString("en-NG")}`;
    }
  }, [property]);

  const listingType = useMemo(() => {
    const value = String(property?.listingType || "").toUpperCase();

    const labels = {
      SALE: "For Sale",
      RENT: "For Rent",
      SHORT_LET: "Short Let",
      SHORTLET: "Short Let",
    };

    return labels[value] || property?.listingType || "Property";
  }, [property]);

  const propertyType = useMemo(() => {
    const value = String(
      property?.propertyType || property?.type || ""
    ).toUpperCase();

    const labels = {
      HOUSE: "House",
      APARTMENT: "Apartment",
      DUPLEX: "Duplex",
      LAND: "Land",
      COMMERCIAL: "Commercial",
      OFFICE: "Office",
      OTHER: "Other",
    };

    return labels[value] || property?.propertyType || property?.type || "—";
  }, [property]);

  const pricePeriod = useMemo(() => {
    if (!property) return "";

    if (property.pricePeriod || property.period) {
      return property.pricePeriod || property.period;
    }

    const type = String(property.listingType || "").toUpperCase();

    if (type === "RENT") return "year";
    if (type === "SHORT_LET" || type === "SHORTLET") return "night";

    return "";
  }, [property]);

  const amenities = useMemo(() => {
    if (!Array.isArray(property?.amenities)) return [];

    return property.amenities
      .map((item) =>
        typeof item === "string" ? item : item?.name || item?.title
      )
      .filter(Boolean);
  }, [property]);

  const bedrooms = property?.bedrooms;
  const bathrooms = property?.bathrooms;
  const area = property?.area ?? property?.size;
  const areaUnit = property?.areaUnit || "sqm";
  const yearBuilt = property?.yearBuilt;

  const agentName =
    property?.agentName ||
    property?.ownerName ||
    property?.agent?.name ||
    "Property Representative";

  const agentPhone =
    property?.agentPhone ||
    property?.ownerPhone ||
    property?.phone ||
    property?.agent?.phone ||
    "";

  const agentWhatsApp =
    property?.whatsappNumber ||
    property?.agentWhatsApp ||
    property?.agent?.whatsappNumber ||
    agentPhone;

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
    const shareData = {
      title: property?.title || "Verified Property",
      text: `Check out this property: ${property?.title || ""}`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        window.alert("Property link copied.");
      } else {
        window.prompt("Copy this property link:", window.location.href);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Unable to share property:", error);
      }
    }
  };

  const handleWhatsApp = () => {
    const message = encodeURIComponent(
      `Hello, I'm interested in this property:\n\n` +
        `${property?.title || "Verified Property"}\n` +
        `${location}\n` +
        `${price}${pricePeriod ? ` / ${pricePeriod}` : ""}\n\n` +
        `Property link: ${window.location.href}`
    );

    const digits = String(agentWhatsApp).replace(/\D/g, "");

    // If no agent number is provided, open WhatsApp with the enquiry
    // prepared, allowing the user to choose a recipient.
    const whatsappUrl = digits
      ? `https://wa.me/${digits}?text=${message}`
      : `https://wa.me/?text=${message}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const isLoading = loading;

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8fa] px-4 dark:bg-[#071321]">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#D4AF37]" />
          <p className="mt-4 font-semibold text-[#01163F] dark:text-gray-100">
            Loading verified property...
          </p>
        </div>
      </main>
    );
  }

  if (fetchError || !property) {
    return (
      <main className="min-h-screen w-full bg-[#f6f8fa] px-4 py-10 transition-colors dark:bg-[#071321] sm:px-6 lg:px-8">
        <div className="mx-auto flex min-h-[60vh] max-w-[1600px] items-center justify-center">
          <div className="max-w-xl text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#01163F] text-white dark:bg-[#102033] dark:text-[#D4AF37]">
              <MapPin size={28} />
            </div>

            <h1 className="text-2xl font-black text-[#01163F] dark:text-gray-100 sm:text-3xl">
              {fetchError
                ? "Unable to load property"
                : "Property not found"}
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-gray-400 sm:text-base">
              {fetchError ||
                "This property may have been removed, is not verified, or the link may be incorrect."}
            </p>

            {fetchError && (
              <button
                type="button"
                onClick={() => fetchProperty()}
                className="mt-5 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-[#01163F] dark:border-white/10 dark:text-white"
              >
                Try again
              </button>
            )}

            <Link
              href="/verified-properties"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#01163F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#022B6D] dark:bg-[#D4AF37] dark:text-[#01163F] dark:hover:bg-[#E4C75A]"
            >
              <ArrowLeft size={17} />
              Back to verified properties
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
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-3 py-4 sm:px-5 lg:px-7 xl:px-10">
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
              aria-label="Share property"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#01163F] transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#102033] dark:text-gray-200 dark:hover:bg-white/10"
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
              <Heart size={20} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
      </header>

      {/* PAGE CONTENT */}
      <div className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-5 sm:py-6 lg:px-7 xl:px-10">
        {/* GALLERY */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033]">
          <div className="relative h-[300px] overflow-hidden bg-slate-100 sm:h-[430px] lg:h-[560px] dark:bg-[#0B1929]">
            <img
              src={activeImage}
              alt={property.title || "Property image"}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = PLACEHOLDER_IMAGE;
              }}
              className="h-full w-full object-cover transition duration-500"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />

            <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-6 sm:top-6">
              {property.featured && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1.5 text-xs font-black text-[#01163F] shadow-lg sm:text-sm">
                  <Sparkles size={14} />
                  Featured
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-black text-[#01163F] shadow-lg sm:text-sm">
                <BadgeCheck size={14} className="text-[#D4AF37]" />
                Verified
              </span>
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
                aria-label="Scroll thumbnails left"
                className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#01163F] shadow-md transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-100 dark:hover:bg-white/10"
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
                    aria-label={`View property image ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                    className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-36 ${
                      activeImageIndex === index
                        ? "border-[#D4AF37] ring-2 ring-[#D4AF37]/20"
                        : "border-transparent hover:border-slate-300 dark:hover:border-white/30"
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

                    {activeImageIndex === index && (
                      <div className="absolute inset-0 bg-[#D4AF37]/10" />
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollThumbnails("right")}
                aria-label="Scroll thumbnails right"
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#01163F] shadow-md transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-100 dark:hover:bg-white/10"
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
                  {listingType}
                </span>

                <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F1D8] px-3 py-1 text-xs font-bold text-[#8B6F16] dark:bg-[#D4AF37]/10 dark:text-[#E4C75A] sm:text-sm">
                  <BadgeCheck size={14} />
                  Verified Property
                </span>
              </div>

              <div className="text-3xl font-black tracking-tight text-[#01163F] dark:text-gray-100 sm:text-4xl lg:text-5xl">
                {price}
              </div>

              {pricePeriod && (
                <p className="mt-1 text-sm font-medium text-slate-500 dark:text-gray-400 sm:text-base">
                  per {pricePeriod}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <InfoPill
                icon={<BedDouble size={18} />}
                label="Bedrooms"
                value={bedrooms}
              />
              <InfoPill
                icon={<Bath size={18} />}
                label="Bathrooms"
                value={bathrooms}
              />
              <InfoPill
                icon={<Maximize size={18} />}
                label="Size"
                value={area != null ? `${area} ${areaUnit}` : null}
              />
              <InfoPill
                icon={<Calendar size={18} />}
                label="Built"
                value={yearBuilt}
              />
            </div>
          </div>
        </section>

        {/* MAIN CONTENT + SIDEBAR */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="space-y-5">
            {/* VERIFICATION NOTICE */}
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
                    This listing is marked as verified by TALPLACE.
                    Always confirm the property details and arrange a
                    viewing before making any payment.
                  </p>

                  {property.verifiedDate && (
                    <p className="mt-2 text-xs font-bold text-[#8B6F16] dark:text-[#E4C75A] sm:text-sm">
                      Last verified: {property.verifiedDate}
                    </p>
                  )}

                  {property.verifiedAt && (
                    <p className="mt-2 text-xs font-bold text-[#8B6F16] dark:text-[#E4C75A] sm:text-sm">
                      Last verified:{" "}
                      {new Date(property.verifiedAt).toLocaleDateString(
                        "en-NG",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* PROPERTY OVERVIEW */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
              <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                Property Overview
              </h2>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <PropertyDetail
                  icon={<BedDouble size={19} />}
                  label="Bedrooms"
                  value={bedrooms}
                />
                <PropertyDetail
                  icon={<Bath size={19} />}
                  label="Bathrooms"
                  value={bathrooms}
                />
                <PropertyDetail
                  icon={<Maximize size={19} />}
                  label="Property Size"
                  value={area != null ? `${area} ${areaUnit}` : null}
                />
                <PropertyDetail
                  icon={<Calendar size={19} />}
                  label="Year Built"
                  value={yearBuilt}
                />
                <PropertyDetail
                  icon={<ArrowUpRight size={19} />}
                  label="Property Type"
                  value={propertyType}
                />
                <PropertyDetail
                  icon={<MapPin size={19} />}
                  label="Location"
                  value={location}
                />
              </div>
            </section>

            {/* DESCRIPTION */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
              <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                About this property
              </h2>

              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-gray-300 sm:text-base lg:text-lg">
                {property.description || "No description is available for this property yet."}
              </p>
            </section>

            {/* AMENITIES */}
            {amenities.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7">
                <h2 className="text-xl font-black text-[#01163F] dark:text-gray-100 sm:text-2xl">
                  Amenities & Features
                </h2>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {amenities.map((amenity, index) => (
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

                <div>
                  <p className="text-sm font-bold text-[#01163F] dark:text-gray-100 sm:text-base">
                    {location}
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
                    confirming the agent and property details. Contact
                    the listing representative to arrange a viewing.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* SIDEBAR */}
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
                    Listing Representative
                  </p>

                  <h3 className="break-words text-lg font-black text-[#01163F] dark:text-gray-100">
                    {agentName}
                  </h3>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f6faf7] px-4 py-3.5 text-sm font-black text-black transition hover:bg-[#e5e6e5] sm:text-base"
                >
                  <img
                    src="/whatsapp-logo.png"
                    alt=""
                    className="h-7 w-7 object-contain"
                  />
                  WhatsApp Agent
                </button>

                {agentPhone ? (
                  <a
                    href={`tel:${String(agentPhone).replace(/[^\d+*#]/g, "")}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-black text-[#01163F] transition hover:bg-[#F8F1D8] dark:border-white/10 dark:bg-[#0B1929] dark:text-gray-100 dark:hover:bg-white/10 sm:text-base"
                  >
                    <Phone size={18} />
                    Call Agent
                  </a>
                ) : (
                  <p className="rounded-xl border border-slate-200 px-4 py-3 text-center text-xs text-slate-500 dark:border-white/10 dark:text-gray-400">
                    A phone number has not been provided for this listing.
                  </p>
                )}
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-[#0B1929]">
                <p className="text-xs leading-5 text-slate-500 dark:text-gray-400">
                  Confirm the property details and arrange a viewing
                  before making any payment.
                </p>
              </div>
            </section>

            {/* PRICE CARD */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                Property Price
              </p>

              <p className="mt-2 break-words text-2xl font-black text-[#01163F] dark:text-gray-100 sm:text-3xl">
                {price}
              </p>

              {pricePeriod && (
                <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
                  per {pricePeriod}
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
            <section className="rounded-2xl border border-[#D4AF37]/30 bg-[#F8F1D8] p-5 transition-colors dark:bg-[#282715] sm:p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 shrink-0 text-[#8B6F16] dark:text-[#E4C75A]" />

                <div>
                  <h3 className="font-black text-[#01163F] dark:text-gray-100">
                    Verified by TALPLACE
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-300">
                    This listing is marked as verified by TALPLACE.
                  </p>
                </div>
              </div>
            </section>

            {/* HELP CARD */}
            <section className="rounded-2xl bg-[#01163F] p-5 text-white sm:p-6">
              <h3 className="text-lg font-black">
                Need help finding a property?
              </h3>

              <p className="mt-2 text-sm leading-6 text-white/70">
                Browse more verified properties available on TALPLACE.
              </p>

              <Link
                href="/verified-properties"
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
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 transition-colors dark:border-white/10 dark:bg-[#0B1929]">
      <div className="flex items-center gap-2 text-[#D4AF37]">
        {icon}

        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400">
          {label}
        </span>
      </div>

      <p className="mt-1 break-words text-sm font-black text-[#01163F] dark:text-gray-100 sm:text-base">
        {value ?? "—"}
      </p>
    </div>
  );
}

/* PROPERTY DETAIL */

function PropertyDetail({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 transition-colors dark:border-white/10 dark:bg-[#0B1929]">
      <div className="text-[#D4AF37]">{icon}</div>

      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-black text-[#01163F] dark:text-gray-100 sm:text-base">
        {value ?? "—"}
      </p>
    </div>
  );
}
