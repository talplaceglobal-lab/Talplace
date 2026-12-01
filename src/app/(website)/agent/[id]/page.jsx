
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Star,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";

function StarRating({ rating = 0, size = 16 }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={
            star <= Math.round(Number(rating) || 0)
              ? "fill-[#C9A227] text-[#C9A227]"
              : "text-slate-300"
          }
        />
      ))}
    </div>
  );
}

function formatPrice(property) {
  if (property.price == null || property.price === "") {
    return "Contact Agent";
  }

  const amount = Number(property.price);

  if (!Number.isFinite(amount)) {
    return String(property.price);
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
}

function formatListingType(value) {
  const types = {
    SALE: "For Sale",
    RENT: "For Rent",
    SHORT_LET: "Short Let",
  };

  return types[String(value || "").toUpperCase()] || "Property";
}

function formatPropertyType(value) {
  if (!value) return "Property";

  return String(value)
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatArea(property) {
  if (property.area == null || property.area === "") {
    return "N/A";
  }

  return `${property.area} ${property.areaUnit || "sqm"}`;
}

function getLocation(property) {
  return [
    property.address,
    property.city,
    property.state,
    property.country,
  ]
    .filter(Boolean)
    .join(", ") || "Location not provided";
}

function PropertyCard({ property }) {
  const [showDetails, setShowDetails] = useState(false);

  const image =
    property.image ||
    property.images?.[0]?.url ||
    FALLBACK_IMAGE;

  const propertyHref = property.slug
    ? `/properties/${property.slug}`
    : `/properties/${property.id}`;

  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <a
        href={propertyHref}
        className="relative block h-44 overflow-hidden bg-slate-100 sm:h-56"
      >
        <img
          src={image}
          alt={property.title || "Property"}
          className="h-full w-full object-cover transition duration-500 hover:scale-105"
          loading="lazy"
        />

        <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#081d4b] shadow-sm">
          {formatListingType(property.listingType)}
        </span>
      </a>

      <div className="p-4 sm:p-5">
        <h3 className="line-clamp-2 text-base font-black text-[#172344] sm:text-lg">
          {property.title || "Untitled property"}
        </h3>

        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-500">
          <MapPin size={15} className="mt-0.5 shrink-0" />
          <span>{getLocation(property)}</span>
        </p>

        <p className="mt-4 break-words text-lg font-black text-[#034361] sm:text-xl">
          {formatPrice(property)}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-slate-50 p-2 text-center">
            <p className="font-black text-[#172344]">
              {property.bedrooms ?? "-"}
            </p>
            <p className="mt-1 text-[10px] font-semibold text-slate-400 sm:text-xs">
              Beds
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-2 text-center">
            <p className="font-black text-[#172344]">
              {property.bathrooms ?? "-"}
            </p>
            <p className="mt-1 text-[10px] font-semibold text-slate-400 sm:text-xs">
              Baths
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-2 text-center">
            <p className="truncate font-black text-[#172344]">
              {formatArea(property)}
            </p>
            <p className="mt-1 text-[10px] font-semibold text-slate-400 sm:text-xs">
              Area
            </p>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowDetails((current) => !current)}
            className="flex w-full items-center justify-between gap-2 text-left text-sm font-bold text-[#034361]"
          >
            <span className="flex items-center gap-2">
              <Building2 size={16} />
              More details
            </span>
            {showDetails ? (
              <ChevronUp size={18} />
            ) : (
              <ChevronDown size={18} />
            )}
          </button>

          {showDetails && (
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <p>
                <span className="font-bold text-[#172344]">Type: </span>
                {formatPropertyType(property.type)}
              </p>
              {property.description && (
                <p className="line-clamp-4 leading-6">
                  {property.description}
                </p>
              )}
              <a
                href={propertyHref}
                className="inline-flex items-center gap-2 pt-1 font-bold text-[#034361] hover:underline"
              >
                View property
                <ArrowLeft className="rotate-180" size={15} />
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#034361] text-white">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-400">{label}</p>
        <p className="break-words text-sm font-bold text-[#172344]">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function AgentProfilePage() {
  const params = useParams();
  const router = useRouter();

  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [agent, setAgent] = useState(null);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [callModalOpen, setCallModalOpen] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    async function loadAgent() {
      setLoading(true);
      setError("");
      setAgent(null);
      setProperties([]);

      try {
        const response = await fetch(
          `${API_URL}/api/agents/${encodeURIComponent(id)}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load this agent profile."
          );
        }

        if (!data.agent) {
          throw new Error("Agent profile was not returned by the server.");
        }

        setAgent(data.agent);
        setProperties(
          Array.isArray(data.properties) ? data.properties : []
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAgent();

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    async function loadReviews() {
      setReviewsLoading(true);

      try {
        const response = await fetch(
          `${API_URL}/api/agents/${encodeURIComponent(id)}/reviews`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Unable to load reviews.");
        }

        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Agent reviews loading error:", err);
          setReviews([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setReviewsLoading(false);
        }
      }
    }

    loadReviews();

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    let active = true;

    async function loadCurrentUser() {
      setAuthLoading(true);

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (!active) return;

        if (!response.ok || !data.success) {
          setCurrentUser(null);
        } else {
          setCurrentUser(data.user || null);
        }
      } catch {
        if (active) setCurrentUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    loadCurrentUser();

    return () => {
      active = false;
    };
  }, []);
  const profile = useMemo(() => {
    if (!agent) return null;

    return {
      ...agent,
      name: agent.name || "Real Estate Agent",
      company: agent.agencyName || agent.agency || "Independent Agent",
      image: agent.avatar || agent.image || FALLBACK_IMAGE,
      location:
        [agent.city, agent.state, agent.country]
          .filter(Boolean)
          .join(", ") ||
        agent.location ||
        "Location not provided",
      about:
        agent.description ||
        agent.bio ||
        "Contact this agent to learn more about their services.",
      verified: agent.isVerified === true,
    };
  }, [agent]);

  const handleSubmitReview = async (event) => {
    event.preventDefault();

    setReviewMessage("");
    setReviewError("");

    if (!currentUser) {
      router.push(
        `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`
      );
      return;
    }

    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      setReviewError("Please select a rating between 1 and 5 stars.");
      return;
    }

    const comment = reviewComment.trim();

    if (!comment || comment.length > 2000) {
      setReviewError("Please enter a review of no more than 2,000 characters.");
      return;
    }

    setReviewSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/agents/${encodeURIComponent(id)}/reviews`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            rating: reviewRating,
            comment,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`
        );
        return;
      }

      if (response.status === 409) {
        setReviewError(data.message || "You have already reviewed this agent.");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your review.");
      }

      setReviewMessage(
        data.message || "Your review has been submitted for approval."
      );
      setReviewRating(0);
      setReviewComment("");
    } catch (err) {
      setReviewError(err.message || "Unable to submit your review.");
    } finally {
      setReviewSubmitting(false);
    }
  };
  const handleSendMessage = (event) => {
    event.preventDefault();

    if (!messageText.trim()) return;

    // Messaging needs a backend conversation endpoint.
    // Do not present a local-only message as delivered.
    setMessageModalOpen(false);
    setMessageText("");

    router.push("/messages");
  };

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f6f8fa] px-5">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#034361]" />
          <p className="mt-4 font-semibold text-slate-600">
            Loading agent profile...
          </p>
        </div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f6f8fa] px-5">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
            <Users size={28} />
          </div>
          <h1 className="mt-5 text-3xl font-black text-[#172344]">
            Agent not found
          </h1>
          <p className="mt-3 break-words text-slate-500">
            {error || "This agent profile could not be found."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/agents")}
            className="mt-7 rounded-xl bg-[#081d4b] px-6 py-3 font-bold text-white hover:bg-[#034361]"
          >
            Back to Agents
          </button>
        </div>
      </main>
    );
  }

  const joinedDate = profile.joined
    ? new Date(profile.joined).toLocaleDateString("en-NG", {
      month: "long",
      year: "numeric",
    })
    : null;

  return (

    <main className="min-h-screen w-full overflow-x-hidden bg-[#f6f8fa] pt-6 text-[#172344] transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">
      {/* BACK BUTTON */}
      <section className="bg-[#081d4b]">
        <div className="mx-auto max-w-[1600px] px-3 py-5 sm:px-5 lg:px-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/15"
          >
            <ArrowLeft size={17} />
            Back
          </button>
        </div>
      </section>

      {/* AGENT HERO */}
      <section className="bg-[#081d4b] pb-10 lg:pb-14">
        <div className="mx-auto max-w-[1600px] px-3 sm:px-5 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/10">
            <div className="grid lg:grid-cols-[340px_minmax(0,1fr)]">
              <div className="relative h-72 overflow-hidden bg-slate-200 sm:h-96 lg:h-full lg:min-h-[440px]">
                <img
                  src={profile.image}
                  alt={profile.name}
                  className="absolute inset-0 h-full w-full object-cover"
                />

                {profile.verified && (
                  <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-bold text-[#034361] shadow">
                    <BadgeCheck size={16} />
                    Verified Agent
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-center p-5 text-white sm:p-8 lg:p-10">
                <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#C9A227]/15 px-4 py-2 text-sm font-bold text-[#E5C85C]">
                  <ShieldCheck size={17} />
                  Real Estate Professional
                </div>

                <h1 className="break-words text-3xl font-black tracking-tight sm:text-5xl">
                  {profile.name}
                </h1>

                <p className="mt-3 flex items-center gap-2 break-words text-base font-semibold text-white/75 sm:text-lg">
                  <Building2 size={20} className="shrink-0" />
                  {profile.company}
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold">
                    <MapPin size={16} />
                    {profile.location}
                  </span>

                  {profile.verified && (
                    <Image
                      src="/verify1.png"
                      alt="Verified"
                      width={24}
                      height={24}
                      className="h-6 w-6 shrink-0 object-contain"
                    />
                  )}
                </div>

                <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-2xl font-black">
                      {properties.length}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-white/60">
                      Published properties
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-lg font-black">
                      {joinedDate || "-"}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-white/60">
                      Joined TALPLACE
                    </p>
                  </div>

                  <div className="col-span-2 rounded-2xl border border-white/10 bg-white/5 p-4 sm:col-span-1">
                    <p className="text-2xl font-black">
                      {profile.verified ? "Verified" : "Unverified"}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-white/60">
                      Profile status
                    </p>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  {profile.phone && (
                    <a
                      href={`tel:${profile.phone}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#081d4b] transition hover:bg-slate-100"
                    >
                      <Phone size={18} />
                      Call Agent
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setMessageModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 font-bold text-white hover:bg-white/15"
                  >
                    <MessageCircle size={18} />
                    Message Agent
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="py-8 transition-colors duration-300 dark:bg-[#071321] sm:py-12">
        <div className="mx-auto grid max-w-[1600px] gap-6 px-3 sm:px-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">

          <div className="min-w-0 space-y-6">

            {/* ABOUT AGENT */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-gray-800 dark:bg-[#102033] sm:p-8">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#034361] dark:text-[#E5C45C]">
                About the Agent
              </p>

              <h2 className="mt-2 text-2xl font-black text-[#172344] dark:text-white sm:text-3xl">
                Get to know {profile.name.split(" ")[0]}
              </h2>

              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-gray-300 sm:text-base sm:leading-8">
                {profile.about}
              </p>
            </section>

            {/* PROPERTY LISTINGS */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-gray-800 dark:bg-[#102033] sm:p-8">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-[#034361] dark:text-[#E5C45C]">
                    Property Listings
                  </p>

                  <h2 className="mt-2 text-2xl font-black text-[#172344] dark:text-white sm:text-3xl">
                    Properties by {profile.name.split(" ")[0]}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-gray-400">
                    Browse this agent&apos;s currently published properties.
                  </p>
                </div>

                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#EFF8F3] px-4 py-2 text-sm font-bold text-[#034361] dark:bg-[#C9A227]/15 dark:text-[#E5C45C]">
                  <Building2 size={16} />
                  {properties.length} listings
                </span>
              </div>

              {properties.length === 0 ? (
                <div className="mt-6 rounded-2xl bg-slate-50 px-5 py-10 text-center dark:bg-[#0b1929]">
                  <Building2
                    size={32}
                    className="mx-auto text-slate-300 dark:text-gray-600"
                  />

                  <h3 className="mt-3 font-bold text-[#172344] dark:text-white">
                    No published properties yet
                  </h3>

                  <p className="mt-2 text-sm text-slate-500 dark:text-gray-400">
                    This agent currently has no published listings.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-2">
                  {properties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* REVIEWS */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-gray-800 dark:bg-[#102033] sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-[#034361] dark:text-[#E5C45C]">
                    Client feedback
                  </p>

                  <h2 className="mt-2 text-2xl font-black text-[#172344] dark:text-white sm:text-3xl">
                    Reviews of {profile.name.split(" ")[0]}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-gray-400">
                    Read feedback from people who have reviewed this agent.
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 px-5 py-4 dark:bg-[#0b1929]">
                  <div className="flex items-center gap-2">
                    <StarRating rating={Number(profile.rating || 0)} size={20} />

                    <span className="text-xl font-black text-[#172344] dark:text-white">
                      {Number(profile.reviewsCount ?? reviews.length) > 0
                        ? Number(profile.rating || 0).toFixed(1)
                        : "-"}
                    </span>
                  </div>

                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-gray-400">
                    {Number(profile.reviewsCount ?? reviews.length)} approved reviews
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {reviewsLoading ? (
                  <div className="rounded-2xl bg-slate-50 px-5 py-8 text-center text-sm text-slate-500 dark:bg-[#0b1929] dark:text-gray-400">
                    Loading reviews...
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 px-5 py-8 text-center dark:bg-[#0b1929]">
                    <MessageCircle
                      className="mx-auto text-slate-300 dark:text-gray-600"
                      size={30}
                    />

                    <p className="mt-3 font-bold text-[#172344] dark:text-white">
                      No approved reviews yet
                    </p>

                    <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
                      Be the first to share your experience with this agent.
                    </p>
                  </div>
                ) : (
                  reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-2xl border border-slate-200 p-4 transition-colors dark:border-gray-700 dark:bg-[#0b1929] sm:p-5"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <p className="font-bold text-[#172344] dark:text-white">
                            {review.customerName || "TALPLACE User"}
                          </p>

                          <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">
                            {review.createdAt
                              ? new Date(review.createdAt).toLocaleDateString()
                              : ""}
                          </p>
                        </div>

                        <StarRating
                          rating={Number(review.rating || 0)}
                          size={16}
                        />
                      </div>

                      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-gray-300">
                        {review.comment}
                      </p>
                    </article>
                  ))
                )}
              </div>

              {/* WRITE REVIEW */}
              <div className="mt-8 border-t border-slate-200 pt-6 dark:border-gray-700">
                <h3 className="text-lg font-black text-[#172344] dark:text-white">
                  Write a review of this agent
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-gray-400">
                  Share an honest account of your experience. Reviews are checked
                  before they appear publicly.
                </p>

                {authLoading ? (
                  <p className="mt-4 text-sm text-slate-500 dark:text-gray-400">
                    Checking your sign-in status...
                  </p>
                ) : !currentUser ? (
                  <div className="mt-4 rounded-2xl bg-slate-50 p-5 dark:bg-[#0b1929]">
                    <p className="text-sm text-slate-600 dark:text-gray-300">
                      You need to sign in to rate and review this agent.
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/login?next=${encodeURIComponent(`/agent/${id}`)}`
                        )
                      }
                      className="mt-4 rounded-xl bg-[#081d4b] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#034361]"
                    >
                      Sign in to write a review
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
                    <div>
                      <p className="mb-2 text-sm font-bold text-[#172344] dark:text-gray-200">
                        Your rating
                      </p>

                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setReviewRating(value)}
                            aria-label={`Rate ${value} out of 5 stars`}
                            aria-pressed={reviewRating === value}
                            className="rounded-md p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#034361]"
                          >
                            <Star
                              size={30}
                              className={
                                value <= reviewRating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-slate-300 dark:text-gray-600"
                              }
                            />
                          </button>
                        ))}

                        <span className="ml-2 text-sm text-slate-500 dark:text-gray-400">
                          {reviewRating > 0
                            ? `${reviewRating} out of 5`
                            : "Select a rating"}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="agent-review-comment"
                        className="mb-2 block text-sm font-bold text-[#172344] dark:text-gray-200"
                      >
                        Your review
                      </label>

                      <textarea
                        id="agent-review-comment"
                        value={reviewComment}
                        onChange={(event) => setReviewComment(event.target.value)}
                        placeholder="Tell others about your experience with this agent..."
                        rows={5}
                        maxLength={2000}
                        required
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-[#172344] outline-none transition-colors placeholder:text-slate-400 focus:border-[#034361] focus:bg-white dark:border-gray-700 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#C9A227] dark:focus:bg-[#102033]"
                      />

                      <p className="mt-1 text-right text-xs text-slate-400 dark:text-gray-500">
                        {reviewComment.length}/2000 characters
                      </p>
                    </div>

                    {reviewError && (
                      <p
                        role="alert"
                        className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
                      >
                        {reviewError}
                      </p>
                    )}

                    {reviewMessage && (
                      <p
                        role="status"
                        className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700 dark:bg-green-950/40 dark:text-green-300"
                      >
                        {reviewMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={
                        reviewSubmitting ||
                        reviewRating < 1 ||
                        !reviewComment.trim()
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#081d4b] px-5 py-3.5 font-bold text-white transition hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Send size={17} />
                      {reviewSubmitting ? "Submitting..." : "Submit review"}
                    </button>
                  </form>
                )}
              </div>
            </section>

            {/* TRUST AND TRANSPARENCY */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-gray-800 dark:bg-[#102033] sm:p-8">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#034361] dark:text-[#E5C45C]">
                Trust and Transparency
              </p>

              <h2 className="mt-2 text-2xl font-black text-[#172344] dark:text-white">
                Agent information
              </h2>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <InfoCard
                  icon={ShieldCheck}
                  label="Verification"
                  value={profile.verified ? "Verified agent" : "Not verified"}
                />

                <InfoCard
                  icon={Building2}
                  label="Published listings"
                  value={`${properties.length} properties`}
                />

                <InfoCard
                  icon={CalendarDays}
                  label="Joined TALPLACE"
                  value={joinedDate || "Not available"}
                />

                <InfoCard
                  icon={Users}
                  label="Client reviews"
                  value={`${Number(profile.reviewsCount ?? reviews.length)} approved reviews`}
                />
              </div>
            </section>
          </div>

          {/* CONTACT SIDEBAR */}
          <aside className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-gray-800 dark:bg-[#102033] sm:p-6 lg:sticky lg:top-6">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#034361] dark:text-[#E5C45C]">
                Contact
              </p>

              <h2 className="mt-2 text-2xl font-black text-[#172344] dark:text-white">
                Get in touch
              </h2>

              <div className="mt-5 space-y-3">
                {profile.phone && (
                  <InfoCard
                    icon={Phone}
                    label="Phone"
                    value={profile.phone}
                  />
                )}

                {profile.email && (
                  <InfoCard
                    icon={Mail}
                    label="Email"
                    value={profile.email}
                  />
                )}

                <InfoCard
                  icon={MapPin}
                  label="Location"
                  value={profile.location}
                />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3">
                {profile.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-4 py-3.5 font-bold text-[#081d4b] transition hover:bg-[#E0B52F]"
                  >
                    <Phone size={17} />
                    Call Agent
                  </a>
                )}

                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#081d4b] px-4 py-3.5 font-bold text-white transition hover:bg-[#034361]"
                  >
                    <Mail size={17} />
                    Send Email
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setMessageModalOpen(true)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3.5 font-bold text-[#172344] transition-colors hover:bg-slate-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <MessageCircle size={17} />
                  Message Agent
                </button>
              </div>
            </section>
          </aside>
        </div>
      </section>

      {/* MESSAGE MODAL */}
      {messageModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setMessageModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="agent-message-title"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-transparent bg-white shadow-2xl dark:border-gray-700 dark:bg-[#102033]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#081d4b] p-5 text-white">
              <div>
                <h3
                  id="agent-message-title"
                  className="font-black"
                >
                  Contact {profile.name}
                </h3>

                <p className="mt-1 text-xs text-white/60">
                  Choose an available contact method.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMessageModalOpen(false)}
                aria-label="Close contact dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-3 p-5">
              {profile.phone && (
                <a
                  href={`tel:${profile.phone}`}
                  className="flex items-center gap-3 rounded-xl bg-[#EFF8F3] p-4 font-bold text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#E5C45C]"
                >
                  <Phone size={19} />
                  Call {profile.name.split(" ")[0]}
                </a>
              )}

              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 font-bold text-[#172344] dark:bg-[#0b1929] dark:text-gray-200"
                >
                  <Mail size={19} />
                  Send an email
                </a>
              )}

              <form onSubmit={handleSendMessage} className="space-y-3">
                <label
                  htmlFor="agent-message"
                  className="block text-sm font-bold text-[#172344] dark:text-gray-200"
                >
                  Draft a message
                </label>

                <textarea
                  id="agent-message"
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  placeholder="I'm interested in your property listings..."
                  rows={4}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-[#172344] outline-none transition-colors placeholder:text-slate-400 focus:border-[#034361] focus:bg-white dark:border-gray-700 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#C9A227] dark:focus:bg-[#102033]"
                />

                <p className="text-xs leading-5 text-slate-500 dark:text-gray-400">
                  Sending and saving messages requires the TALPLACE messaging
                  API. This draft will take you to your messages page.
                </p>

                <button
                  type="submit"
                  disabled={!messageText.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#081d4b] px-4 py-3.5 font-bold text-white transition hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send size={17} />
                  Continue to Messages
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
