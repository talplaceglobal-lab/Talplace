
"use client";

import React from "react";
import Link from "next/link";
import {
  Heart,
  BedDouble,
  Bath,
  Car,
  Search,
  MessageSquare,
  CalendarDays,
  KeyRound,
  ShieldCheck,
  MessageCircle,
  LockKeyhole,
  Headphones,
  ArrowUp,
  MapPin,
  ArrowRight,
} from "lucide-react";

import LandingContainer from "../layout/LandingContainer";
import Button from "../ui/Button";

/* =====================================================
   THEME COLORS
===================================================== */

const GOLD = "#C9A227";
const GOLD_DARK = "#A88416";
const GOLD_LIGHT = "#FBF7E8";
const GOLD_BORDER = "#E8D99A";

const LOCATION_STORAGE_KEY = "talplace-selected-location";

function formatListingPrice(price, currency = "NGN") {
  if (price === null || price === undefined || price === "") {
    return "Contact for price";
  }

  const amount = Number(price);
  if (!Number.isFinite(amount)) return String(price);

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || "NGN"} ${amount.toLocaleString("en-NG")}`;
  }
}

function normalizeLandingProperty(property, sourceType = "PROPERTY") {
  const isRepost = sourceType === "AGENT_REPOST";
  const original = property.property || property.sourceProperty || {};
  const media = Array.isArray(property.media) ? property.media : [];
  const images = Array.isArray(property.images) ? property.images : [];

  const firstImage = isRepost
    ? media.find((item) =>
      String(item?.mediaType || "").toUpperCase() !== "VIDEO" && item?.url
    )?.url
    : images.find((item) => typeof item === "string" || item?.url);

  const image = typeof firstImage === "string"
    ? firstImage
    : firstImage?.url || property.image || "";

  const city = property.city || original.city || "";
  const state = property.state || original.state || "";
  const address = property.address || original.address || "";

  const listingType = String(
    property.listingType || original.listingType || ""
  ).toUpperCase();

  const type = listingType === "RENT"
    ? "For Rent"
    : listingType === "SALE"
      ? "For Sale"
      : listingType === "SHORT_LET"
        ? "Short Let"
        : String(
          property.propertyType ||
          property.type ||
          original.propertyType ||
          original.type ||
          "Property"
        ).replace(/_/g, " ");

  return {
    ...property,
    id: property.id,
    sourceType,
    image,
    title: property.title || original.title || "Property listing",
    location: [city, state].filter(Boolean).join(", ") ||
      address || "Location unavailable",
    price: formatListingPrice(
      property.price ?? original.price,
      property.currency || original.currency || "NGN"
    ),
    type,
    beds: property.bedrooms ?? original.bedrooms ?? null,
    baths: property.bathrooms ?? original.bathrooms ?? null,
    cars: property.parkingSpaces ?? original.parkingSpaces ?? null,
    featured: Boolean(property.featured || original.featured),
    createdAt: property.createdAt || original.createdAt || null,
    publishedAt: property.publishedAt || original.publishedAt ||
      property.createdAt || original.createdAt || null,
    time: property.createdAt
      ? new Date(property.createdAt).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
      : "Recently added",
    href: isRepost
      ? `/agent-reposts/${property.id}`
      : `/properties/${encodeURIComponent(String(property.slug || property.id))}`,
  };
}
/* =====================================================
   HOW IT WORKS
===================================================== */

const steps = [
  {
    number: "1",
    title: "Search",
    description: "Find properties that match your needs and budget.",
    icon: Search,
  },
  {
    number: "2",
    title: "Connect",
    description: "Contact owners or agents directly in-app.",
    icon: MessageSquare,
  },
  {
    number: "3",
    title: "Inspect",
    description: "Schedule and inspect properties you're interested in.",
    icon: CalendarDays,
  },
  {
    number: "4",
    title: "Close Deal",
    description: "Complete your deal with confidence.",
    icon: KeyRound,
  },
];

/* =====================================================
   BENEFITS
===================================================== */

const benefits = [
  {
    title: "Verified Listings",
    description: "All properties and agents are verified for your safety.",
    icon: ShieldCheck,
  },
  {
    title: "Direct Communication",
    description: "Talk directly with owners or agents. No middlemen.",
    icon: MessageCircle,
  },
  {
    title: "Secure & Safe",
    description: "Your data and transactions are safe with us.",
    icon: LockKeyhole,
  },
  {
    title: "24/7 Support",
    description: "We're here to help you anytime, every time.",
    icon: Headphones,
  },
];

/* =====================================================
   SECTION HEADER
===================================================== */

function SectionHeader({ title, subtitle }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div >
        <div className="mb-2 flex items-center gap-2">
          <span className="h-px w-7 bg-[#B58F1E]" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B58F1E] sm:text-xs">
            Find your next investment
          </p>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-[#01163F] sm:text-2xl lg:text-3xl">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-2 max-w-md text-xs leading-relaxed text-gray-500 sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      <Link
        href="/verified-properties"
        className="group mb-1 inline-flex shrink-0 items-center gap-2 border-b border-[#B58F1E] pb-1.5 text-xs font-semibold text-[#01163F] transition-colors hover:text-[#B58F1E] sm:text-sm"
      >
        View all Property
        <ArrowRight size={15} />
      </Link>


    </div>
  );
}

/* =====================================================
   RECOMMENDED PROPERTY CARD
===================================================== */

function PropertyCard({ property }) {
  return (
    <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-gray-300 hover:shadow-xl dark:border-white/10 dark:bg-[#102033] dark:hover:border-[#C9A227]/50">
      {/* IMAGE */}
      <div className="relative h-[180px] w-full overflow-hidden bg-gray-100 dark:bg-[#0B1929] sm:h-[220px] lg:h-[245px]">
        <img
          src={property.image}
          alt={property.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* IMAGE GRADIENT */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-black/10" />

        {/* TOP ACTIONS */}
        <div className="absolute inset-x-0 top-0 flex w-full items-center justify-between p-3 sm:p-4">
          {/* FEATURED ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â LEFT */}
          <span
            className={`rounded-md px-2 py-1 text-[8px] font-bold tracking-wide sm:px-3 sm:py-1.5 sm:text-[10px] bg-white text-black`}
          >
            {property.featured ? "Featured" : "Property"}
          </span>

          {/* SAVE ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â RIGHT */}
          <button
            type="button"
            className="relative z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-white/90 text-gray-600 shadow-lg backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-[#C9A227] hover:text-white sm:h-10 sm:w-10"
            aria-label={`Save ${property.title}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Heart
              size={16}
              strokeWidth={2}
              className="sm:h-[18px] sm:w-[18px]"
            />
          </button>
        </div>

        {/* PRICE */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3 sm:bottom-4 sm:left-4 sm:right-4">
          <span className="max-w-[75%] truncate rounded-lg bg-black/70 px-3 py-2 text-sm font-bold text-white shadow-lg backdrop-blur-md sm:text-base">
            {property.price}
          </span>
        </div>
      </div>

      {/* CONTENT */}
      <div className="p-4 sm:p-5">
        <h3 className="truncate text-base font-bold tracking-tight text-[#172344] transition-colors group-hover:text-[#034361] dark:text-gray-100 dark:group-hover:text-[#C9A227] sm:text-lg">
          {property.title}
        </h3>

        {/* LOCATION */}
        <div className="mt-2 flex min-w-0 items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
          <MapPin
            size={15}
            strokeWidth={2}
            className="shrink-0 text-[#C9A227]"
          />

          <span className="truncate">{property.location}</span>
        </div>

        {/* DETAILS */}
        <div className="mt-4 flex min-w-0 items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3.5 text-xs text-gray-500 dark:text-gray-400 sm:gap-4 sm:text-sm">
            {/* BEDROOMS */}
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <BedDouble
                size={16}
                strokeWidth={1.8}
                className="text-[#034361] dark:text-[#C9A227]"
              />

              <span>{property.beds}</span>

              <span className="hidden text-gray-400 dark:text-gray-500 sm:inline">
                Beds
              </span>
            </span>

            {/* BATHROOMS */}
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Bath
                size={16}
                strokeWidth={1.8}
                className="text-[#034361] dark:text-[#C9A227]"
              />

              <span>{property.baths}</span>

              <span className="hidden text-gray-400 dark:text-gray-500 sm:inline">
                Baths
              </span>
            </span>

            {/* PARKING */}
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Car
                size={16}
                strokeWidth={1.8}
                className="text-[#034361] dark:text-[#C9A227]"
              />

              <span>{property.cars}</span>

              <span className="hidden text-gray-400 dark:text-gray-500 sm:inline">
                Cars
              </span>
            </span>
          </div>

          {/* PROPERTY TYPE */}
          <span className="shrink-0 rounded-full bg-[#FBF7E8] px-2.5 py-1 text-[10px] font-bold text-[#A88416] dark:bg-[#C9A227]/15 dark:text-[#E8C66A] sm:px-3 sm:py-1.5 sm:text-xs">
            {property.type}
          </span>
        </div>
      </div>

      {/* LINK TO PROPERTY DETAILS */}
      <Link
        href={property.href}
        aria-label={`View details for ${property.title}`}
        className="absolute inset-0 z-10 rounded-2xl"
      />
    </article>
  );
}

/* =====================================================
   RECENT PROPERTY CARD
===================================================== */

function RecentProperty({ property }) {
  return (
    <article className="group relative min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-2.5 transition duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-[#102033] dark:hover:border-[#C9A227]/40 sm:flex sm:gap-4 sm:p-3">
      {/* IMAGE */}
      <div className="relative h-[120px] w-full shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-[#0B1929] sm:h-[105px] sm:w-[105px]">
        <img
          src={property.image}
          alt={property.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-[#C58B16] px-1.5 py-1 text-[8px] font-bold text-white sm:bottom-2 sm:left-2 sm:px-2 sm:text-[9px]">
          {property.type}
        </span>
      </div>

      {/* CONTENT */}
      <div className="min-w-0 flex-1 pt-2 sm:py-1">
        <h3 className="truncate text-[12px] font-bold text-gray-900 dark:text-gray-100 sm:text-sm">
          {property.title}
        </h3>

        <div className="mt-1 flex min-w-0 items-center gap-1 text-[9px] text-gray-500 dark:text-gray-400 sm:text-xs">
          <MapPin
            size={11}
            className="shrink-0 text-[#C9A227] sm:h-3 sm:w-3"
          />

          <span className="truncate">{property.location}</span>
        </div>

        <p className="mt-1.5 truncate text-[11px] font-bold text-[#C9A227] sm:mt-2 sm:text-sm">
          {property.price}
        </p>

        <div className="mt-1.5 flex items-center gap-2 text-[9px] text-gray-500 dark:text-gray-400 sm:mt-2 sm:gap-3 sm:text-xs">
          {property.beds !== null && (
            <span className="flex items-center gap-1">
              <BedDouble size={11} />
              {property.beds}
            </span>
          )}

          {property.baths !== null && (
            <span className="flex items-center gap-1">
              <Bath size={11} />
              {property.baths}
            </span>
          )}

          {property.cars !== null && (
            <span className="flex items-center gap-1">
              <Car size={11} />
              {property.cars}
            </span>
          )}
        </div>

        <p className="mt-1.5 text-[9px] text-gray-400 dark:text-gray-500 sm:mt-2 sm:text-[11px]">
          {property.time}
        </p>
      </div>
      <Link
        href={property.href}
        aria-label={`View details for ${property.title}`}
        className="absolute inset-0 z-10 rounded-xl"
      />    </article>
  );
}

/* =====================================================
   MAIN COMPONENT
===================================================== */

export default function LandingSections({ onInitialReady }) {
  const [properties, setProperties] = React.useState([]);
  const [selectedLocation, setSelectedLocation] = React.useState(null);
  const [locationReady, setLocationReady] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    const readStoredLocation = () => {
      try {
        const stored = localStorage.getItem(LOCATION_STORAGE_KEY);
        setSelectedLocation(stored ? JSON.parse(stored) : {});
      } catch {
        setSelectedLocation({});
      }
      setLocationReady(true);
    };

    const handleLocationChange = (event) => {
      setSelectedLocation(event.detail || {});
    };

    readStoredLocation();
    window.addEventListener("talplace:location-change", handleLocationChange);

    return () => {
      window.removeEventListener(
        "talplace:location-change",
        handleLocationChange
      );
    };
  }, []);

  React.useEffect(() => {
    if (!locationReady) return undefined;

    const controller = new AbortController();

    const loadProperties = async () => {
      setLoading(true);
      setError("");

      try {
        const apiUrl = (
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
        ).replace(/\/+$/, "");

        const params = new URLSearchParams({
          page: "1",
          limit: "50",
        });

        const [propertyResponse, repostResponse] = await Promise.all([
          fetch(`${apiUrl}/api/properties?${params}`, {
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch(`${apiUrl}/api/agent-reposts/public?${params}`, {
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        const [propertyData, repostData] = await Promise.all([
          propertyResponse.json(),
          repostResponse.json(),
        ]);

        if (!propertyResponse.ok) {
          throw new Error(
            propertyData.message ||
            propertyData.error ||
            "Could not load properties."
          );
        }

        if (!repostResponse.ok) {
          throw new Error(
            repostData.message ||
            repostData.error ||
            "Could not load agent reposts."
          );
        }

        const ordinaryItems = Array.isArray(propertyData)
          ? propertyData
          : propertyData.properties || propertyData.data || [];

        const repostItems = Array.isArray(repostData)
          ? repostData
          : repostData.reposts || repostData.data || [];

        setProperties([
          ...ordinaryItems.map((item) =>
            normalizeLandingProperty(item, "PROPERTY")
          ),
          ...repostItems.map((item) =>
            normalizeLandingProperty(item, "AGENT_REPOST")
          ),
        ].filter((item) => item.id && item.image));
      } catch (loadError) {
        if (loadError.name === "AbortError") return;

        console.error("Landing property feed error:", loadError);
        setError(loadError.message || "Unable to load properties.");
        setProperties([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          onInitialReady?.();
        }
      }
    };

    loadProperties();
    return () => controller.abort();
  }, [locationReady, onInitialReady]);

  const recommendedProperties = React.useMemo(
    () => [...properties]
      .sort((a, b) => {
        if (a.featured !== b.featured) {
          return Number(b.featured) - Number(a.featured);
        }
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      })
      .slice(0, 4),
    [properties]
  );

  const recentProperties = React.useMemo(
    () => [...properties]
      .sort((a, b) =>
        new Date(b.publishedAt || b.createdAt || 0) -
        new Date(a.publishedAt || a.createdAt || 0)
      )
      .slice(0, 4),
    [properties]
  );

  const locationLabel = [
    selectedLocation?.city,
    selectedLocation?.state,
  ].filter(Boolean).join(", ");

  return (
    <div className="w-full bg-white text-gray-900 transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">
      <div className="px-1 lg:px-12">

        {/* =====================================================
                OWNER / AGENT CTA
            ====================================================== */}

        <section className="
                relative mt-16 min-h-[300px] overflow-hidden
                rounded-2xl border border-[#E8D99A]/60
                bg-[#FBF7E8] transition-colors duration-300
                dark:border-white/10 dark:bg-[#102033]
            ">
          <div className="relative z-20 max-w-[520px] px-6 py-10 sm:px-10 sm:py-12">

            <p className="mb-3 text-sm font-bold uppercase tracking-wider text-[#A88416] dark:text-[#E8C66A]">
              Grow with TALPLACE
            </p>

            <h2 className="text-2xl font-bold leading-tight text-gray-900 dark:text-white sm:text-3xl lg:text-4xl">
              Are you a property owner
              <br />
              or an agent?
            </h2>

            <p className="mt-4 max-w-[390px] text-sm leading-6 text-gray-600 dark:text-gray-300 sm:text-base">
              List your property and get discovered by thousands of potential
              buyers and tenants.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">

              <a
                href="/listings/new"
                className="
                                flex shrink-0 items-center gap-2
                                rounded-xl border border-[#092440]
                                bg-[#092440] px-4 py-2.5
                                text-lg font-bold text-white
                                shadow-sm transition
                                hover:border-[#02364e]
                                hover:bg-[#02364e]
                                dark:border-[#C9A227]
                                dark:bg-[#C9A227]
                                dark:text-[#071321]
                                dark:hover:border-[#E8C66A]
                                dark:hover:bg-[#E8C66A]
                            "
              >
                Post Property
              </a>

              <a
                href="/become-agent"
                className="
                                inline-flex items-center gap-2
                                rounded-xl border-2 border-gray-700
                                px-5 py-3 text-sm font-bold
                                text-gray-900 transition
                                hover:bg-[#051329] hover:text-white
                                dark:border-white/30
                                dark:text-gray-100
                                dark:hover:border-[#C9A227]
                                dark:hover:bg-[#C9A227]
                                dark:hover:text-[#071321]
                                lg:px-7 lg:py-3.5 lg:text-base
                            "
              >
                Become an Agent
              </a>

            </div>
          </div>

          <img
            src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85"
            alt="Beautiful modern property"
            className="
                        absolute bottom-0 right-0 h-full w-full
                        object-cover opacity-20
                        sm:w-[58%] sm:opacity-100
                    "
          />

          <div className="
                    absolute inset-0
                    bg-gradient-to-r
                    from-[#FBF7E8] via-[#FBF7E8]/95 to-transparent
                    dark:from-[#102033] dark:via-[#102033]/95 dark:to-transparent
                    sm:w-[65%]
                " />

          {/* Statistics */}
          <div className="absolute bottom-6 right-8 z-30 hidden gap-3 xl:flex">

            <div className="
                        rounded-xl border border-gray-200
                        bg-white/95 px-5 py-3 shadow-lg backdrop-blur
                        dark:border-white/10 dark:bg-[#071321]/95
                    ">
              <p className="text-base font-bold text-gray-900 dark:text-white">
                12,500+
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Properties Listed
              </p>
            </div>

            <div className="
                        rounded-xl border border-gray-200
                        bg-white/95 px-5 py-3 shadow-lg backdrop-blur
                        dark:border-white/10 dark:bg-[#071321]/95
                    ">
              <p className="text-base font-bold text-gray-900 dark:text-white">
                8,400+
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Verified Agents
              </p>
            </div>

            <div className="
                        rounded-xl border border-gray-200
                        bg-white/95 px-5 py-3 shadow-lg backdrop-blur
                        dark:border-white/10 dark:bg-[#071321]/95
                    ">
              <p className="text-base font-bold text-gray-900 dark:text-white">
                25,000+
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Happy Clients
              </p>
            </div>

          </div>
        </section>


        {/* =====================================================
                RECENT PROPERTIES
            ====================================================== */}

        <section className="mt-16 hidden md:block">
          <SectionHeader
            title="Recent Properties"
            subtitle={
              locationLabel
                ? `The latest properties in ${locationLabel}.`
                : "Discover the latest properties added to TALPLACE."
            }
          />

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {recentProperties.map((property) => (
              <RecentProperty
                key={`${property.sourceType}-${property.id}`}
                property={property}
              />
            ))}
          </div>

          {!loading && !error && recentProperties.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              No recent properties are available in this location yet.
            </p>
          )}
        </section>


        {/* =====================================================
                HOW IT WORKS
            ====================================================== */}

        <section className="mt-20">

          <div className="mx-auto max-w-2xl text-center">

            <p className="text-sm font-bold uppercase tracking-wider text-[#C9A227]">
              Simple process
            </p>

            <h2 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              How it works
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400 sm:text-base">
              Finding your perfect property has never been easier.
            </p>

          </div>

          <div className="relative mt-12 grid grid-cols-2 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">

            <div className="
                        absolute left-[12%] right-[12%] top-8
                        hidden border-t border-dashed
                        border-[#E8D99A] dark:border-white/15
                        lg:block
                    " />

            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="relative z-10 flex flex-col items-center text-center"
                >

                  <div className="
                                    relative flex h-16 w-16 items-center
                                    justify-center rounded-full
                                    border-4 border-white
                                    bg-[#FBF7E8] shadow-sm
                                    transition-colors
                                    dark:border-[#071321]
                                    dark:bg-[#102033]
                                ">
                    <Icon
                      size={27}
                      strokeWidth={1.7}
                      className="text-[#C9A227]"
                    />

                    <span className="
                                        absolute -bottom-2 flex h-6 w-6
                                        items-center justify-center
                                        rounded-full border border-white/20
                                        bg-[#0B476E] text-[10px]
                                        font-bold text-white shadow-sm
                                        dark:border-[#C9A227]/40
                                        dark:bg-[#C9A227]
                                        dark:text-[#071321]
                                    ">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-5 text-base font-bold text-gray-900 dark:text-white">
                    {step.title}
                  </h3>

                  <p className="mt-2 max-w-[210px] text-sm leading-6 text-gray-500 dark:text-gray-400">
                    {step.description}
                  </p>

                </div>
              );
            })}

          </div>
        </section>
      </div>


      {/* =====================================================
            WHY CHOOSE TALPLACE
        ====================================================== */}

      <section className="
            relative mt-20 overflow-hidden
            border-t border-gray-100 bg-white
            px-4 py-16 transition-colors duration-300
            dark:border-white/10 dark:bg-[#071321]
            sm:px-8 sm:py-20 lg:py-24
        ">

        {/* Background decoration */}
        <div className="
                pointer-events-none absolute -left-32 -top-32
                h-72 w-72 rounded-full
                bg-[#034361]/5 blur-3xl
                dark:bg-[#034361]/20
            " />

        <div className="
                pointer-events-none absolute -right-32 top-20
                h-80 w-80 rounded-full
                bg-[#C9A227]/5 blur-3xl
                dark:bg-[#C9A227]/10
            " />

        <div className="relative mx-auto max-w-[1500px]">

          {/* Header */}
          <div className="mx-auto max-w-3xl text-center">

            <div className="inline-flex items-center gap-3">
              <span className="h-px w-8 bg-[#C9A227] sm:w-12" />

              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C9A227] sm:text-sm">
                Why TALPLACE?
              </span>

              <span className="h-px w-8 bg-[#C9A227] sm:w-12" />
            </div>

            <h2 className="
                        mt-5 text-3xl font-black tracking-tight
                        text-[#172344] dark:text-white
                        sm:text-4xl lg:text-5xl
                    ">
              Everything you need

              <span className="block text-[#034361] dark:text-[#C9A227]">
                in one place.
              </span>
            </h2>

            <p className="
                        mx-auto mt-4 max-w-2xl
                        text-sm leading-7 text-gray-500
                        dark:text-gray-400
                        sm:text-base lg:text-lg
                    ">
              From discovering your next property to connecting with
              trusted professionals, TALPLACE makes your entire property
              journey simpler.
            </p>

          </div>


          {/* Benefits */}
          <div className="
                    mt-12 grid grid-cols-2 gap-4
                    sm:grid-cols-2
                    lg:mt-16 lg:grid-cols-4 lg:gap-5
                ">

            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <div
                  key={benefit.title}
                  className="
                                    group relative overflow-hidden
                                    rounded-2xl border border-gray-200
                                    bg-white p-6 shadow-sm
                                    transition-all duration-300
                                    hover:-translate-y-2
                                    hover:border-[#034361]/20
                                    hover:shadow-xl
                                    dark:border-white/10
                                    dark:bg-[#102033]
                                    dark:hover:border-[#C9A227]/40
                                    sm:p-7
                                "
                >

                  {/* Top number */}
                  <div className="
                                    absolute right-5 top-5
                                    text-4xl font-black
                                    text-gray-100
                                    transition-colors duration-300
                                    group-hover:text-[#034361]/10
                                    dark:text-white/5
                                    dark:group-hover:text-[#C9A227]/10
                                ">
                    0{index + 1}
                  </div>

                  {/* Icon */}
                  <div className="
                                    relative flex h-14 w-14
                                    items-center justify-center
                                    rounded-2xl bg-[#EFF8F3]
                                    text-[#034361]
                                    transition-all duration-300
                                    group-hover:bg-[#034361]
                                    group-hover:text-white
                                    dark:bg-[#034361]/25
                                    dark:text-[#C9A227]
                                    dark:group-hover:bg-[#C9A227]
                                    dark:group-hover:text-[#071321]
                                ">
                    <Icon size={25} strokeWidth={1.8} />
                  </div>

                  {/* Title */}
                  <h3 className="
                                    mt-6 text-base font-bold
                                    tracking-tight text-[#172344]
                                    transition-colors duration-300
                                    group-hover:text-[#034361]
                                    dark:text-white
                                    dark:group-hover:text-[#C9A227]
                                    sm:text-lg
                                ">
                    {benefit.title}
                  </h3>

                  {/* Description */}
                  <p className="mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400">
                    {benefit.description}
                  </p>

                  {/* Bottom accent */}
                  <div className="mt-6 flex items-center gap-2">

                    <span className="
                                        flex h-8 w-8 items-center
                                        justify-center rounded-full
                                        bg-[#FBF7E8] text-[#C9A227]
                                        transition-all duration-300
                                        group-hover:bg-[#C9A227]
                                        group-hover:text-white
                                        dark:bg-[#C9A227]/15
                                        dark:text-[#E8C66A]
                                        dark:group-hover:bg-[#C9A227]
                                        dark:group-hover:text-[#071321]
                                    ">
                      <ArrowRight size={15} />
                    </span>

                    <span className="
                                        text-[10px] font-bold
                                        uppercase tracking-[0.12em]
                                        text-[#034361] dark:text-gray-300
                                    ">
                      Learn more
                    </span>

                  </div>

                  {/* Hover line */}
                  <div className="
                                    absolute bottom-0 left-0 h-1 w-0
                                    bg-[#C9A227]
                                    transition-all duration-300
                                    group-hover:w-full
                                " />

                </div>
              );
            })}

          </div>


          {/* Bottom trust bar */}
          <div className="
                    mt-10 overflow-hidden rounded-2xl
                    border border-white/10 bg-[#092440]
                    dark:border-[#C9A227]/20 dark:bg-[#102033]
                    sm:mt-12
                ">
            <div className="
                        flex flex-col gap-6 px-6 py-6
                        sm:flex-row sm:items-center
                        sm:justify-between sm:px-8 lg:px-10
                    ">

              <div className="flex items-center gap-4">

                <div className="
                                flex h-11 w-11 shrink-0
                                items-center justify-center
                                rounded-full bg-[#C9A227]
                                text-white dark:text-[#071321]
                            ">
                  <ShieldCheck size={21} />
                </div>

                <div>
                  <p className="text-sm font-bold text-white sm:text-base">
                    Property search made simpler
                  </p>

                  <p className="mt-0.5 text-xs text-white/60 sm:text-sm">
                    Discover, compare and connect with confidence.
                  </p>
                </div>

              </div>

              <div className="
                            flex items-center gap-6
                            border-t border-white/10 pt-5
                            sm:border-l sm:border-t-0
                            sm:pl-8 sm:pt-0
                        ">

                <div>
                  <p className="text-lg font-black text-white">
                    Trusted
                  </p>

                  <p className="text-xs text-white/50">
                    Property platform
                  </p>
                </div>

                <div className="h-8 w-px bg-white/10" />

                <div>
                  <p className="text-lg font-black text-[#C9A227]">
                    Simple
                  </p>

                  <p className="text-xs text-white/50">
                    Property discovery
                  </p>
                </div>

              </div>

            </div>
          </div>

        </div>
      </section>


      {/* =====================================================
            BACK TO TOP
        ====================================================== */}

      <button
        type="button"
        onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: "smooth",
          })
        }
        className="
                fixed bottom-6 right-6 z-50
                flex h-11 w-11 items-center
                justify-center rounded-full
                border border-white/20
                bg-[#034361] text-white shadow-lg
                transition-all duration-300
                hover:-translate-y-1 hover:bg-[#A88416]
                dark:border-[#C9A227]/30
                dark:bg-[#C9A227] dark:text-[#071321]
                dark:hover:bg-[#E8C66A]
            "
        aria-label="Back to top"
      >
        <ArrowUp size={19} />
      </button>

    </div>
  );

}

