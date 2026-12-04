
"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  MapPin,
  Maximize,
  MessageCircle,
  Phone,
  Play,
  LockKeyhole,
  Share2,
  Star,
  ShieldCheck,
  Zap,
  Handshake,
  Sparkles,
  Trees,
  Copy,
  X,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  Clock3,
  Users,
} from "lucide-react";
import {
  SiFacebook,
  SiWhatsapp,
  SiX,
  SiTelegram,

  SiReddit,
} from "react-icons/si";
import { optimizeCloudinaryImage } from "@/lib/cloudinaryImage";
import PropertyVideo from "@/component/properties/PropertyVideo";


const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const NAVY = "#034361";

// =====================================================
// NORMALIZE PROPERTY MEDIA
// =====================================================

function normalizePropertyMedia(data) {
  const isVideoUrl = (url = "") =>
    /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url);

  const getUrl = (item) =>
    typeof item === "string" ? item : item?.url || "";

  const imageItems = Array.isArray(data.images)
    ? data.images
      .map(getUrl)
      .filter((url) => url && !isVideoUrl(url))
    : [];

  const videoItems = [
    ...(Array.isArray(data.videos) ? data.videos : []),
    ...(data.video ? [data.video] : []),
    ...(Array.isArray(data.propertyVideos) ? data.propertyVideos : []),
  ];

  const mediaItems = Array.isArray(data.media) ? data.media : [];

  const gallery = [
    ...imageItems.map((url) => ({ url, type: "image" })),

    ...videoItems.map((item) => ({
      url: getUrl(item),
      type: "video",
    })),

    ...mediaItems.map((item) => {
      const url = getUrl(item);

      const type =
        typeof item === "object" &&
          (item?.type === "video" ||
            item?.mediaType === "video" ||
            item?.mimeType?.startsWith("video/"))
          ? "video"
          : isVideoUrl(url)
            ? "video"
            : "image";

      return { url, type };
    }),
  ].filter((item) => item.url);

  const uniqueGallery = gallery.filter(
    (item, index, array) =>
      array.findIndex((other) => other.url === item.url) === index
  );

  return {
    image: imageItems[0] || null,
    images: imageItems,
    videos: uniqueGallery
      .filter((item) => item.type === "video")
      .map((item) => item.url),
    gallery: uniqueGallery,
  };
}


// =====================================================
// NORMALIZE PROPERTY
// =====================================================

function normalizeProperty(data) {
  const media = normalizePropertyMedia(data);

  const locationParts = [
    data.address,
    data.city,
    data.state,
    data.country,
  ].filter(Boolean);

  const location = [...new Set(locationParts)].join(", ");

  return {
    ...data,

    ...media,

    location: location || "Location not specified",

    propertyType: data.propertyType || data.type || "Property",

    listingType: String(data.listingType || "")
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),

    price: Number(data.price || 0),
    currency: data.currency || "NGN",
    pricePeriod: data.pricePeriod || null,

    priceNegotiable: data.priceNegotiable === true,
    isQuickSale: data.isQuickSale === true,

    size: data.size ?? data.area ?? null,
    areaUnit: data.areaUnit || "sqm",

    bedrooms: data.bedrooms ?? null,
    bathrooms: data.bathrooms ?? null,
    toilets: data.toilets ?? null,
    parkingSpaces: data.parkingSpaces ?? null,
    yearBuilt: data.yearBuilt ?? null,
    propertyCondition: data.propertyCondition ?? null,
    furnished: data.furnished === true,

    verified: data.verified === true,
    featured: data.featured === true,
    isNewHome: data.isNewHome === true,

    amenities: Array.isArray(data.amenities)
      ? data.amenities
      : [],

    owner: data.owner || null,
    agent: data.agent || null,

    description:
      data.description || "No property description is available yet.",
  };
}


function formatPrice(price, currency = "NGN") {
  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return "Price on request";
  }

  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currency || "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}



// =====================================================
// CONTACT PHONE
// =====================================================

function getContactPhone(property) {
  const possibleNumbers = [
    property?.agentPhone,
    property?.ownerPhone,
    property?.contactPhone,
    property?.phone,
    property?.agentPhoneNumber,
    property?.ownerPhoneNumber,

    property?.agent?.phone,
    property?.agent?.phoneNumber,
    property?.agent?.user?.phone,
    property?.agent?.user?.phoneNumber,

    property?.owner?.phone,
    property?.owner?.phoneNumber,
    property?.owner?.user?.phone,
    property?.owner?.user?.phoneNumber,

    property?.contact?.phone,
  ];

  return (
    possibleNumbers.find(
      (number) =>
        typeof number === "string" || typeof number === "number"
    ) || ""
  );
}

// =====================================================
// FORMAT PHONE FOR WHATSAPP
// =====================================================

function getWhatsAppNumber(phone) {
  let number = String(phone || "").replace(/\D/g, "");

  if (number.startsWith("0") && number.length === 11) {
    number = `234${number.slice(1)}`;
  } else if (number.length === 10) {
    number = `234${number}`;
  }

  return number;
}



function formatListingType(value) {
  const listingType = String(value || "").toUpperCase();

  if (listingType === "SALE") return "For Sale";
  if (listingType === "RENT") return "For Rent";
  if (listingType === "SHORT_LET") return "Short Let";

  return value || "Property";
}

function InfoPill({ icon: Icon, label, value }) {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#034361]/10 text-[#034361]">
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
}

function PropertyDetail({ label, value }) {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-b-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-900">
        {value}
      </span>
    </div>
  );
}

function GallerySkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-[300px] rounded-2xl bg-slate-200 sm:h-[430px] lg:h-[560px]" />
      <div className="flex gap-3">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-20 w-28 shrink-0 rounded-xl bg-slate-200"
          />
        ))}
      </div>
      <div className="h-8 w-2/3 rounded bg-slate-200" />
      <div className="h-4 w-full rounded bg-slate-200" />
      <div className="h-4 w-4/5 rounded bg-slate-200" />
    </div>
  );
}

export default function VerifiedPropertyDetailsPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const thumbnailContainerRef = useRef(null);

  const [property, setProperty] = useState(null);
  const propertyId = property?.id;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [showContactMessage, setShowContactMessage] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState("");
  const contactPhone = getContactPhone(property);
  const whatsappNumber = getWhatsAppNumber(contactPhone);
  const [showShareModal, setShowShareModal] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // LOGGED-IN USER
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // PROPERTY REVIEWS
  const [propertyReviews, setPropertyReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState({
    reviewCount: 0,
    averageRating: 0,
  });
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitError, setReviewSubmitError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  // AGENT REPRESENTATION REQUEST
  const [showRepresentationModal, setShowRepresentationModal] = useState(false);
  const [representationSubmitting, setRepresentationSubmitting] = useState(false);
  const [representationError, setRepresentationError] = useState("");
  const [representationSuccess, setRepresentationSuccess] = useState("");
  // VISITOR VIRTUAL TOUR
  const [showVirtualTourModal, setShowVirtualTourModal] = useState(false);
  const [virtualTourPin, setVirtualTourPin] = useState("");
  const [virtualTourSubmitting, setVirtualTourSubmitting] = useState(false);
  const [virtualTourError, setVirtualTourError] = useState("");
  const [virtualTourUrl, setVirtualTourUrl] = useState("");
  const [virtualTourType, setVirtualTourType] = useState("");

  const [representationForm, setRepresentationForm] = useState({
    proposedCommission: "",
    message: "",
  });

  // =====================================================
  // OWNER REPRESENTATION REQUESTS
  // =====================================================

  const [representationRequests, setRepresentationRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsAccess, setRequestsAccess] = useState(false);
  const [requestsError, setRequestsError] = useState("");

  const [requestActionLoading, setRequestActionLoading] = useState("");
  const [requestActionError, setRequestActionError] = useState("");
  const [requestActionMessage, setRequestActionMessage] = useState("");

  const [negotiatingRequest, setNegotiatingRequest] = useState(null);
  const [negotiationSubmitting, setNegotiationSubmitting] = useState(false);
  const [agreementDetails, setAgreementDetails] = useState({});
  const [agreementLoading, setAgreementLoading] = useState({});
  const attemptedAgreementIdsRef = useRef(new Set());
  const [agreementActionLoading, setAgreementActionLoading] = useState("");
  const [agreementActionError, setAgreementActionError] = useState("");
  const [agreementActionMessage, setAgreementActionMessage] = useState("");
  const [agreementResponseNotes, setAgreementResponseNotes] = useState({});

  const [negotiationForm, setNegotiationForm] = useState({
    commissionPercent: "",
    commissionBasis: "SALE_PRICE",
    durationDays: "90",
    exclusivity: false,
    paymentCondition: "AFTER_COMPLETION",
    paymentNotes: "",
    terms: "",
  });




  // =====================================================
  // REDEEM VISITOR VIRTUAL TOUR PIN
  // =====================================================

  const handleRedeemVirtualTour = async (event) => {
    event.preventDefault();

    if (!propertyId || virtualTourPin.length !== 6) {
      setVirtualTourError("Enter the six-digit virtual-tour PIN.");
      return;
    }

    setVirtualTourSubmitting(true);
    setVirtualTourError("");

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${encodeURIComponent(propertyId)}/virtual-tour/redeem`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ pin: virtualTourPin }),
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success || !data.session?.token) {
        throw new Error(data.message || "Unable to verify this PIN.");
      }

      const session = data.session;

      if (session.tourType === "MARZIPANO" || session.tourType === "PANORAMA") {
        const viewerBase = (
          process.env.NEXT_PUBLIC_TOUR_VIEWER_URL || "http://localhost:5001"
        ).replace(/\/+$/, "");

        const exchangeResponse = await fetch(
          `${viewerBase}/session/${encodeURIComponent(propertyId)}`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${session.token}`,
            },
            cache: "no-store",
          }
        );

        const exchangeData = await exchangeResponse.json().catch(() => ({}));

        if (!exchangeResponse.ok || !exchangeData.success) {
          throw new Error(
            exchangeData.message || "Unable to open the virtual-tour viewer."
          );
        }

        setVirtualTourType(session.tourType);
        setVirtualTourUrl(
          session.tourType === "PANORAMA"
            ? `${viewerBase}/tour/${encodeURIComponent(propertyId)}/panorama/`
            : `${viewerBase}/tour/${encodeURIComponent(propertyId)}/`
        );
      } else if (session.tourType === "MATTERPORT") {
        if (!session.matterportUrl) {
          throw new Error("The Matterport tour URL is unavailable.");
        }

        setVirtualTourType("MATTERPORT");
        setVirtualTourUrl(session.matterportUrl);
      } else {
        throw new Error("The returned virtual-tour type is not supported.");
      }
    } catch (error) {
      console.error("Visitor virtual-tour error:", error);
      setVirtualTourError(
        error.message || "Unable to open the virtual tour. Please try again."
      );
    } finally {
      setVirtualTourSubmitting(false);
    }
  };

  // GET LOGGED-IN USER
  const loadCurrentUser = useCallback(async () => {
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setCurrentUser(null);
        return;
      }

      setCurrentUser(data.user || null);
    } catch (error) {
      console.error("Error loading current user:", error);
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadCurrentUser());

    const handleAuthChange = () => {
      loadCurrentUser();
    };

    window.addEventListener("authChanged", handleAuthChange);

    return () => {
      window.removeEventListener("authChanged", handleAuthChange);
    };
  }, [loadCurrentUser]);


  // Load only approved reviews for this property.
  useEffect(() => {
    if (!propertyId) return;

    const controller = new AbortController();
    let cancelled = false;

    Promise.resolve().then(async () => {
      if (cancelled) return;

      setReviewsLoading(true);
      setReviewsError("");
      setPropertyReviews([]);
      setReviewSummary({
        reviewCount: 0,
        averageRating: 0,
      });

      try {
        const response = await fetch(
          `${API_URL}/api/property-reviews/${encodeURIComponent(propertyId)}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.success === false) {
          throw new Error(
            data.message || "Unable to load property reviews."
          );
        }

        if (!cancelled) {
          setPropertyReviews(
            Array.isArray(data.reviews) ? data.reviews : []
          );

          setReviewSummary({
            reviewCount: Number(data.summary?.reviewCount || 0),
            averageRating: Number(data.summary?.averageRating || 0),
          });
        }
      } catch (error) {
        if (!cancelled && error.name !== "AbortError") {
          setReviewsError(
            error.message || "Unable to load property reviews."
          );
        }
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [propertyId]);

  async function handlePropertyReviewSubmit(event) {
    event.preventDefault();

    if (!currentUser) {
      setReviewSubmitError("Please sign in to submit a review.");
      return;
    }

    const comment = reviewComment.trim();

    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      setReviewSubmitError("Please select a rating between 1 and 5 stars.");
      return;
    }

    if (!comment) {
      setReviewSubmitError("Please write a comment before submitting.");
      return;
    }

    if (comment.length > 2000) {
      setReviewSubmitError("Your review cannot exceed 2,000 characters.");
      return;
    }

    setReviewSubmitting(true);
    setReviewSubmitError("");
    setReviewSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/property-reviews/${encodeURIComponent(propertyId)}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rating: reviewRating,
            comment,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to submit your review."
        );
      }

      setReviewComment("");
      setReviewRating(5);
      setReviewSuccess(
        data.message ||
        "Your review has been submitted and is awaiting admin approval."
      );
    } catch (error) {
      setReviewSubmitError(
        error.message || "Unable to submit your review."
      );
    } finally {
      setReviewSubmitting(false);
    }
  }

  const loadRepresentationRequests = useCallback(async () => {
    if (!propertyId) return;

    setRequestsLoading(true);
    setRequestsError("");

    try {
      const response = await fetch(
        `${API_URL}/api/representations/requests/received?propertyId=${encodeURIComponent(propertyId)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      // A non-owner will not see the owner-only panel.
      if ([401, 403, 404].includes(response.status)) {
        setRequestsAccess(false);
        setRepresentationRequests([]);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load representation requests."
        );
      }

      setRequestsAccess(true);
      setRepresentationRequests(
        Array.isArray(data.requests) ? data.requests : []
      );
    } catch (error) {
      setRequestsError(
        error.message || "Unable to load representation requests."
      );
    } finally {
      setRequestsLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    if (propertyId) {
      Promise.resolve().then(() => loadRepresentationRequests());
    }
  }, [propertyId, loadRepresentationRequests]);


  const loadAgreement = useCallback(async (agreementId) => {
    if (!agreementId) return;

    setAgreementLoading((previous) => ({
      ...previous,
      [agreementId]: true,
    }));

    try {
      const response = await fetch(
        `${API_URL}/api/representations/agreements/${encodeURIComponent(agreementId)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load agreement.");
      }

      setAgreementDetails((previous) => ({
        ...previous,
        [agreementId]: {
          agreement: data.agreement,
          negotiationHistory: data.negotiationHistory || [],
        },
      }));

      return data;
    } catch (error) {
      console.error("Load agreement error:", error);
      setAgreementActionError(error.message);
      return null;
    } finally {
      setAgreementLoading((previous) => ({
        ...previous,
        [agreementId]: false,
      }));
    }
  }, []);



  useEffect(() => {
    if (!representationRequests.length) return;

    representationRequests.forEach((request) => {
      const agreementId = request.agreementId;

      if (
        !agreementId ||
        agreementDetails[agreementId] ||
        agreementLoading[agreementId] ||
        attemptedAgreementIdsRef.current.has(agreementId)
      ) {
        return;
      }

      attemptedAgreementIdsRef.current.add(agreementId);
      Promise.resolve().then(() => loadAgreement(agreementId));
    });
  }, [representationRequests, agreementDetails, agreementLoading, loadAgreement]);


  useEffect(() => {
    const controller = new AbortController();

    async function fetchProperty() {
      setLoading(true);
      setError("");
      setProperty(null);
      setActiveImageIndex(0);

      try {
        const url = `${API_URL}/api/properties/${encodeURIComponent(id)}`;

        console.log("Fetching property:", url);
        console.log("Property ID:", id);

        const response = await fetch(url, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
          cache: "no-store",
        });

        const responseText = await response.text();

        console.log("Property API status:", response.status);
        console.log("Property API response:", responseText);

        let result;

        try {
          result = JSON.parse(responseText);
        } catch {
          throw new Error(
            `The server returned an invalid response. HTTP ${response.status}`
          );
        }

        if (response.status === 404) {
          throw new Error(
            result.message || "This property could not be found or is no longer published."
          );
        }

        if (!response.ok) {
          throw new Error(
            result.message || `Unable to load property. HTTP ${response.status}`
          );
        }

        const propertyData = result.property || result.data || result;

        if (!propertyData || !propertyData.id) {
          throw new Error("The server returned invalid property information.");
        }

        setProperty(normalizeProperty(propertyData));
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("FETCH PROPERTY ERROR:", err);

          setError(
            err.message || "Something went wrong while loading this property."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchProperty();
    return () => controller.abort();
  }, [id]);

  const propertyGallery = useMemo(
    () => property?.gallery || [],
    [property]
  );




  const activeMedia = propertyGallery[activeImageIndex] || null;

  const propertyImages = propertyGallery;

  const formattedPrice = property
    ? formatPrice(property.price, property.currency)
    : "";

  const listingLabel = property
    ? formatListingType(property.listingType)
    : "";

  function showPreviousImage() {
    if (propertyImages.length < 2) return;

    setActiveImageIndex((current) =>
      current === 0 ? propertyImages.length - 1 : current - 1
    );
  }


  const handleProposalResponse = async (
    agreementId,
    termsVersion,
    action
  ) => {
    const actionLabel = action === "ACCEPT" ? "accept" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} this negotiation proposal?`
    );

    if (!confirmed) return;

    setAgreementActionLoading(`${agreementId}-${action}`);
    setAgreementActionError("");
    setAgreementActionMessage("");

    try {
      const response = await fetch(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/respond-proposal`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            action,
            termsVersion,
            responseNote: agreementResponseNotes[agreementId] || "",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to respond to proposal.");
      }

      setAgreementActionMessage(data.message);

      await loadAgreement(agreementId);
      await loadRepresentationRequests();
    } catch (error) {
      setAgreementActionError(error.message);
    } finally {
      setAgreementActionLoading("");
    }
  };



  const handleAcceptOriginalAgreement = async (agreementId, termsVersion) => {
    const confirmed = window.confirm(
      "Do you agree to the original representation agreement terms?"
    );

    if (!confirmed) return;

    setAgreementActionLoading(`${agreementId}-ACCEPT`);
    setAgreementActionError("");
    setAgreementActionMessage("");

    try {
      const response = await fetch(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/accept`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ termsVersion }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to accept agreement.");
      }

      setAgreementActionMessage(data.message);

      await loadAgreement(agreementId);
      await loadRepresentationRequests();
    } catch (error) {
      setAgreementActionError(error.message);
    } finally {
      setAgreementActionLoading("");
    }
  };




  const handleEndNegotiation = async (agreementId) => {
    const reason = window.prompt(
      "Why are you ending this negotiation? (Optional)"
    );

    if (reason === null) return;

    if (reason.trim().length > 3000) {
      setAgreementActionError(
        "Your reason cannot exceed 3000 characters."
      );
      return;
    }

    const confirmed = window.confirm(
      "This will permanently end the negotiation. You cannot submit further proposals under this agreement. Continue?"
    );

    if (!confirmed) return;

    setAgreementActionLoading(`${agreementId}-END`);
    setAgreementActionError("");
    setAgreementActionMessage("");

    try {
      const response = await fetch(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/end-negotiation`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            reason: reason.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to end negotiation.");
      }

      setAgreementActionMessage(data.message);

      await loadAgreement(agreementId);
      await loadRepresentationRequests();
    } catch (error) {
      setAgreementActionError(error.message);
    } finally {
      setAgreementActionLoading("");
    }
  };



  const handleRevokeAgreement = async (agreementId) => {
    const confirmed = window.confirm(
      "Are you sure you want to revoke this representation agreement? The agent will immediately lose authorization to market this property."
    );

    if (!confirmed) return;

    setAgreementActionLoading(`${agreementId}-REVOKE`);
    setAgreementActionError("");
    setAgreementActionMessage("");

    try {
      const response = await fetch(
        `/api/representations/agreements/${encodeURIComponent(
          agreementId
        )}/revoke`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to revoke agreement.");
      }

      setAgreementActionMessage(data.message);

      await loadAgreement(agreementId);
      await loadRepresentationRequests();
    } catch (error) {
      setAgreementActionError(error.message);
    } finally {
      setAgreementActionLoading("");
    }
  };

  function showNextImage() {
    if (propertyImages.length < 2) return;

    setActiveImageIndex((current) =>
      current === propertyImages.length - 1 ? 0 : current + 1
    );
  }

  function selectImage(index) {
    setActiveImageIndex(index);
  }

  function handleShare() {
    setLinkCopied(false);
    setShowShareModal(true);
  }

  const shareUrl =
    typeof window !== "undefined" ? window.location.href : "";

  const shareTitle = property?.title || "Property on TALPLACE";

  const shareText = `Check out this property on TALPLACE: ${shareTitle}`;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);

      setLinkCopied(true);

      window.setTimeout(() => {
        setLinkCopied(false);
      }, 2500);
    } catch {
      setShareMessage("Unable to copy property link.");

      window.setTimeout(() => {
        setShareMessage("");
      }, 2500);
    }
  }

  async function handleMessageAgent() {
    if (!property || startingChat) return;

    setStartingChat(true);
    setChatError("");

    try {
      const response = await fetch(`${API_URL}/api/messages/start`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId: property.id,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        const returnTo =
          window.location.pathname + window.location.search;

        router.push(`/login?next=${encodeURIComponent(returnTo)}`);
        return;
      }

      if (!response.ok || !data.success || !data.conversationId) {
        throw new Error(
          data.message || "Unable to start a conversation. Please try again."
        );
      }

      router.push(
        `/messages/${encodeURIComponent(data.conversationId)}`
      );
    } catch (err) {
      setChatError(
        err.message || "Unable to start a conversation. Please try again."
      );
    } finally {
      setStartingChat(false);
    }
  }



  // SUBMIT AGENT REPRESENTATION REQUEST
  const handleSubmitRepresentationRequest = async (event) => {
    event.preventDefault();

    setRepresentationError("");
    setRepresentationSuccess("");

    if (!currentUser) {
      router.push("/login");
      return;
    }

    if (currentUser.role !== "AGENT") {
      setRepresentationError("Only registered agents can request to market properties.");
      return;
    }

    if (!currentUser.isAgentVerified) {
      setRepresentationError(
        "Your agent account must be verified before you can request to market properties."
      );
      return;
    }

    if (currentUser.id === property.ownerId) {
      setRepresentationError(
        "You cannot request representation for your own property."
      );
      return;
    }

    const commission = Number(representationForm.proposedCommission);
    const message = representationForm.message.trim();

    if (!Number.isFinite(commission) || commission <= 0 || commission > 100) {
      setRepresentationError(
        "Enter a valid commission percentage greater than 0 and not more than 100."
      );
      return;
    }

    if (!message) {
      setRepresentationError("Please introduce yourself and explain your request.");
      return;
    }

    if (message.length > 2000) {
      setRepresentationError("Your message cannot exceed 2,000 characters.");
      return;
    }

    setRepresentationSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/representations/requests`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            propertyId: property.id,
            proposedCommission: commission,
            message,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to submit your representation request."
        );
      }

      setRepresentationSuccess(
        "Your request has been sent successfully. The property owner will be notified and can review or negotiate your proposed commission."
      );

      setShowRepresentationModal(false);

      setRepresentationForm({
        proposedCommission: "",
        message: "",
      });
    } catch (error) {
      console.error("Representation request error:", error);

      setRepresentationError(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setRepresentationSubmitting(false);
    }
  };

  function handleWhatsApp() {
    if (!contactPhone) {
      setShowContactMessage(true);
      return;
    }

    const phone = getWhatsAppNumber(contactPhone);

    if (!phone) {
      setShowContactMessage(true);
      return;
    }

    const message = encodeURIComponent(
      `Hello, I am interested in this property: ${property.title}. ${window.location.href}`
    );

    window.open(
      `https://wa.me/${phone}?text=${message}`,
      "_blank",
      "noopener,noreferrer"
    );
  }



  async function handleCopyPhone() {
    if (!contactPhone) return;

    try {
      await navigator.clipboard.writeText(String(contactPhone));
      setShareMessage("Phone number copied!");
      window.setTimeout(() => setShareMessage(""), 2500);
    } catch {
      setShareMessage("Unable to copy phone number.");
      window.setTimeout(() => setShareMessage(""), 2500);
    }
  }



  function handleCallAgent() {
    if (!contactPhone) {
      setShowContactMessage(true);
      return;
    }

    window.location.href = `tel:${String(contactPhone).replace(/[^\d+]/g, "")}`;
  }

  function handleSave() {
    // Temporary component state. Connect to your saved-properties endpoint
    // to persist saved properties across sessions.
    setSaved((current) => !current);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 h-5 w-40 animate-pulse rounded bg-slate-200" />
          <GallerySkeleton />
        </div>
      </main>
    );
  }


  async function handleRepresentationResponse(request, action) {
    if (!request?.id || requestActionLoading) return;

    const actionLabel = action === "ACCEPT" ? "accept" : "reject";

    const confirmed = window.confirm(
      action === "ACCEPT"
        ? "Accept this agent's representation request? An agreement will be created for both parties to review and negotiate."
        : "Are you sure you want to reject this representation request?"
    );

    if (!confirmed) return;

    setRequestActionLoading(request.id);
    setRequestActionError("");
    setRequestActionMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/representations/requests/${encodeURIComponent(request.id)}/respond`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        const returnTo =
          window.location.pathname + window.location.search;

        router.push(`/login?next=${encodeURIComponent(returnTo)}`);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Unable to ${actionLabel} this request.`
        );
      }

      setRequestActionMessage(
        action === "ACCEPT"
          ? "Request accepted. The agreement has been created and is ready for negotiation."
          : "Representation request rejected."
      );

      await loadRepresentationRequests();
    } catch (error) {
      setRequestActionError(
        error.message || `Unable to ${actionLabel} this request.`
      );
    } finally {
      setRequestActionLoading("");
    }
  }

  if (error || !property) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-4 py-12">


        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Building2 size={27} />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            Property unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error || "We could not find this property."}
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Go back
            </button>

            <Link
              href="/properties"
              className="rounded-xl bg-[#034361] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#02334a]"
            >
              Browse properties
            </Link>
          </div>
        </div>
      </main>
    );
  }



  function openNegotiation(request) {
    setRequestActionError("");
    setRequestActionMessage("");

    setNegotiatingRequest(request);

    setNegotiationForm({
      commissionPercent: String(request.proposedCommission ?? ""),
      commissionBasis: "SALE_PRICE",
      durationDays: "90",
      exclusivity: false,
      paymentCondition: "AFTER_COMPLETION",
      paymentNotes: "",
      terms:
        "The agent is authorized to market and facilitate transactions for this property for the agreed duration. The owner retains ownership of the property. Commission is payable according to the agreed payment conditions.",
    });
  }

  function closeNegotiation() {
    if (negotiationSubmitting) return;

    setNegotiatingRequest(null);
  }

  async function handleSubmitNegotiation(event) {
    event.preventDefault();

    if (!negotiatingRequest || negotiationSubmitting) return;

    const commissionPercent = Number(
      negotiationForm.commissionPercent
    );

    const durationDays = Number(negotiationForm.durationDays);

    if (
      !Number.isFinite(commissionPercent) ||
      commissionPercent <= 0 ||
      commissionPercent > 100
    ) {
      setRequestActionError(
        "Enter a commission percentage greater than 0 and not more than 100."
      );
      return;
    }

    if (
      !Number.isInteger(durationDays) ||
      durationDays < 1 ||
      durationDays > 3650
    ) {
      setRequestActionError(
        "Agreement duration must be between 1 and 3650 days."
      );
      return;
    }

    if (negotiationForm.terms.trim().length < 10) {
      setRequestActionError(
        "Please provide agreement terms of at least 10 characters."
      );
      return;
    }

    setNegotiationSubmitting(true);
    setRequestActionError("");

    try {
      let agreementId = negotiatingRequest.agreementId;

      // A pending request must first be accepted to create its agreement.
      if (
        !agreementId &&
        negotiatingRequest.status === "PENDING"
      ) {
        const acceptResponse = await fetch(
          `${API_URL}/api/representations/requests/${encodeURIComponent(negotiatingRequest.id)}/respond`,
          {
            method: "PATCH",
            credentials: "include",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ action: "ACCEPT" }),
          }
        );

        const acceptData = await acceptResponse.json().catch(() => ({}));

        if (acceptResponse.status === 401) {
          const returnTo =
            window.location.pathname + window.location.search;

          router.push(`/login?next=${encodeURIComponent(returnTo)}`);
          return;
        }

        if (!acceptResponse.ok || !acceptData.success) {
          throw new Error(
            acceptData.message ||
            "Unable to accept the request and create its agreement."
          );
        }

        agreementId = acceptData.agreement?.id;
      }

      if (!agreementId) {
        throw new Error(
          "The agreement could not be identified. Refresh the requests and try again."
        );
      }

      const negotiationResponse = await fetch(
        `${API_URL}/api/representations/agreements/${encodeURIComponent(agreementId)}/negotiate`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            commissionPercent,
            commissionBasis: negotiationForm.commissionBasis,
            durationDays,
            exclusivity: negotiationForm.exclusivity,
            paymentCondition: negotiationForm.paymentCondition,
            paymentNotes: negotiationForm.paymentNotes.trim() || null,
            terms: negotiationForm.terms.trim(),
          }),
        }
      );

      const negotiationData = await negotiationResponse
        .json()
        .catch(() => ({}));

      if (!negotiationResponse.ok || !negotiationData.success) {
        throw new Error(
          negotiationData.message ||
          "The agreement was created, but your counterproposal could not be submitted."
        );
      }

      setNegotiatingRequest(null);
      setRequestActionMessage(
        "Your agreement proposal has been submitted. The agent must review and accept the current terms."
      );

      await loadRepresentationRequests();
    } catch (error) {
      setRequestActionError(
        error.message || "Unable to submit the agreement proposal."
      );

      // Refresh because the request may already have been accepted
      // before a negotiation submission error occurred.
      await loadRepresentationRequests();
    } finally {
      setNegotiationSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 py-12">



      {/* SHARE PROPERTY MODAL */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowShareModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-property-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2
                id="share-property-title"
                className="text-lg font-bold text-slate-900"
              >
                Share
              </h2>

              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                aria-label="Close share modal"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <X size={21} />
              </button>
            </div>

            <div className="p-5">
              {/* Property preview */}
              <p className="mb-3 text-xs text-slate-500">
                Share this property with someone
              </p>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="relative h-40 bg-slate-100">
                  {property?.images?.[0] ? (
                    <Image
                      src={optimizeCloudinaryImage(
                        property.images[0],
                        {
                          width: 700,
                          quality: "auto",
                          format: "auto",
                        }
                      )}
                      alt={property.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 400px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      TALPLACE
                    </div>
                  )}
                </div>

                <div className="bg-white p-3">
                  <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                    {property.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {property.location}
                  </p>

                  <p className="mt-2 text-sm font-bold text-[#034361]">
                    {formattedPrice}
                  </p>

                  <p className="mt-1 text-[11px] font-medium text-slate-400">
                    talplace.com
                  </p>
                </div>
              </div>

              {/* Shareable link */}
              <div className="mt-4 flex items-center gap-2 rounded-full border border-slate-200 p-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Property share link"
                  className="min-w-0 flex-1 bg-transparent px-3 text-xs text-slate-700 outline-none"
                />

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200"
                >
                  {linkCopied ? <Check size={15} /> : <Copy size={15} />}
                  {linkCopied ? "Copied" : "Copy link"}
                </button>
              </div>

              {/* Sharing platforms */}
              <div className="mt-6 grid grid-cols-4 gap-x-3 gap-y-5">
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2] transition hover:bg-[#1877F2]/20">
                    <SiFacebook size={21} />
                  </span>
                  <span className="text-xs text-slate-600">Facebook</span>
                </a>

                <a
                  href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366]/10 text-[#25D366] transition hover:bg-[#25D366]/20">
                    <SiWhatsapp size={21} />
                  </span>
                  <span className="text-xs text-slate-600">WhatsApp</span>
                </a>

                <a
                  href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-black transition hover:bg-slate-200">
                    <SiX size={19} />
                  </span>
                  <span className="text-xs text-slate-600">X</span>
                </a>

                <a
                  href={`mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodedText}%0A${encodedUrl}`}
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-500 transition hover:bg-red-100">
                    <icon-placeholder />
                  </span>
                  <span className="text-xs text-slate-600">Email</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#229ED9]/10 text-[#229ED9] transition hover:bg-[#229ED9]/20">
                    <SiTelegram size={21} />
                  </span>
                  <span className="text-xs text-slate-600">Telegram</span>
                </a>

                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2"
                >
                  <span className="text-xl font-extrabold">in</span>
                  <span className="text-xs text-slate-600">LinkedIn</span>
                </a>

                <a
                  href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FF4500]/10 text-[#FF4500] transition hover:bg-[#FF4500]/20">
                    <SiReddit size={21} />
                  </span>
                  <span className="text-xs text-slate-600">Reddit</span>
                </a>

                <a
                  href={`sms:?body=${encodedText}%20${encodedUrl}`}
                  className="flex flex-col items-center gap-2"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#034361]/10 text-[#034361] transition hover:bg-[#034361]/20">
                    <MessageCircle size={21} />
                  </span>
                  <span className="text-xs text-slate-600">Messages</span>
                </a>
              </div>

              <p className="mt-6 text-center text-[11px] text-slate-400">
                Sharing a property from TALPLACE
              </p>
            </div>
          </div>
        </div>
      )}


      {/* OWNER NEGOTIATION MODAL */}
      {negotiatingRequest && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={closeNegotiation}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="representation-negotiation-title"
            onClick={(event) => event.stopPropagation()}
            className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="representation-negotiation-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Negotiate representation terms
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  With {negotiatingRequest.agentName || "the agent"}
                </p>
              </div>

              <button
                type="button"
                onClick={closeNegotiation}
                disabled={negotiationSubmitting}
                aria-label="Close negotiation modal"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitNegotiation}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-6"
            >
              {negotiatingRequest.status === "PENDING" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-800">
                  Submitting your counterproposal will accept the agent&apos;s
                  application and create a pending agreement. The agent will
                  still need to accept the terms before the agreement becomes active.
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Commission percentage
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    required
                    value={negotiationForm.commissionPercent}
                    onChange={(event) =>
                      setNegotiationForm((current) => ({
                        ...current,
                        commissionPercent: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10"
                    placeholder="e.g. 5"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Commission basis
                  </label>
                  <select
                    value={negotiationForm.commissionBasis}
                    onChange={(event) =>
                      setNegotiationForm((current) => ({
                        ...current,
                        commissionBasis: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#034361]"
                  >
                    <option value="SALE_PRICE">Sale price</option>
                    <option value="RENTAL_VALUE">Rental value</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Agreement duration (days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="3650"
                    step="1"
                    required
                    value={negotiationForm.durationDays}
                    onChange={(event) =>
                      setNegotiationForm((current) => ({
                        ...current,
                        durationDays: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#034361]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Payment condition
                  </label>
                  <select
                    value={negotiationForm.paymentCondition}
                    onChange={(event) =>
                      setNegotiationForm((current) => ({
                        ...current,
                        paymentCondition: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#034361]"
                  >
                    <option value="AFTER_COMPLETION">After completion</option>
                    <option value="UPFRONT">Upfront</option>
                    <option value="MILESTONE">Milestone-based</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  checked={negotiationForm.exclusivity}
                  onChange={(event) =>
                    setNegotiationForm((current) => ({
                      ...current,
                      exclusivity: event.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-[#034361]"
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">
                    Exclusive representation
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                    The agent will have exclusive marketing rights for the
                    agreed duration, subject to the final agreement.
                  </span>
                </span>
              </label>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Payment notes
                </label>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={negotiationForm.paymentNotes}
                  onChange={(event) =>
                    setNegotiationForm((current) => ({
                      ...current,
                      paymentNotes: event.target.value,
                    }))
                  }
                  placeholder="Explain any additional payment conditions..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#034361]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Agreement terms
                </label>
                <textarea
                  rows={6}
                  minLength={10}
                  maxLength={10000}
                  required
                  value={negotiationForm.terms}
                  onChange={(event) =>
                    setNegotiationForm((current) => ({
                      ...current,
                      terms: event.target.value,
                    }))
                  }
                  placeholder="Describe the agent's responsibilities, marketing authorization, commission arrangements, and other agreed conditions..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-[#034361]"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {negotiationForm.terms.length}/10,000 characters
                </p>
              </div>

              {requestActionError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {requestActionError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeNegotiation}
                  disabled={negotiationSubmitting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={negotiationSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02334a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {negotiationSubmitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      Submit counterproposal
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumbs */}
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link href="/" className="transition hover:text-[#034361]">
            Home
          </Link>
          <ChevronRight size={15} />
          <Link href="/properties" className="transition hover:text-[#034361]">
            Properties
          </Link>
          <ChevronRight size={15} />
          <span className="max-w-[220px] truncate font-medium text-slate-800">
            {property.title}
          </span>
        </div>

        {/* Heading and actions */}
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#034361]/10 px-3 py-1 text-xs font-semibold text-[#034361]">
                {listingLabel}
              </span>



            </div>

            {/* LOGGED-IN ACCOUNT INFORMATION */}
            <div className="  ">
              {property.authorizedCompany?.slug && (
                <div className="mt-8 ">



                  <div className="flex min-w-0 items-center gap-3">


                    {/* Company Information */}
                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/companies/${property.authorizedCompany.slug}`}
                          className="truncate text-sm font-bold text-[#034361] hover:underline dark:text-white"
                        >
                          {property.authorizedCompany.name}
                        </Link>

                        <Image
                          src="/badge1.png"
                          alt="Verified"
                          width={24}
                          height={24}
                          className="h-9 w-9 shrink-0 object-cover"
                        />
                      </div>




                    </div>
                  </div>
                </div>
              )}

            </div>

            <h1 className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl lg:text-4xl">
              {property.title}
            </h1>

            <p className="mt-3 flex items-start gap-2 text-sm text-slate-500 sm:text-base">
              <MapPin size={19} className="mt-0.5 shrink-0 text-[#034361]" />
              <span>{property.location}</span>
            </p>

            {property.authorizedCompany?.slug && (
              <Link
                href={`/companies/${property.authorizedCompany.slug}`}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#034361] hover:underline dark:text-[#E5C65B]"
              >
                View company profile
                <ArrowUpRight size={12} />
              </Link>
            )}


          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#034361] hover:text-[#034361]"
            >
              <Share2 size={17} />
              Share
            </button>

            <button
              type="button"
              onClick={handleSave}
              aria-pressed={saved}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${saved
                ? "border-red-200 bg-red-50 text-red-600"
                : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:text-red-600"
                }`}
            >
              <Heart size={17} fill={saved ? "currentColor" : "none"} />
              {saved ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        {shareMessage && (
          <p role="status" className="mb-4 text-sm font-medium text-[#034361]">
            {shareMessage}
          </p>
        )}

        {/* Image gallery */}
        <section aria-label="Property photos" className="mb-8">
          <div className="relative overflow-hidden rounded-2xl bg-slate-200">
            <div className="relative h-[300px] sm:h-[430px] lg:h-[560px]">
              {activeMedia ? (
                activeMedia.type === "video" ? (
                  <PropertyVideo
                    src={activeMedia.url}
                    title={property.title}
                  />
                ) : (
                  <Image
                    src={optimizeCloudinaryImage(activeMedia.url, {
                      width: 1600,
                      quality: "auto",
                      format: "auto",
                    })}
                    alt={property.title}
                    fill
                    priority
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1280px"
                    className="object-cover"
                  />
                )
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  No property images or videos available
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10" />

              <button
                type="button"
                onClick={showPreviousImage}
                disabled={propertyImages.length < 2}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#101a2b]/90 dark:text-white dark:hover:bg-[#18263a] sm:left-5 sm:h-12 sm:w-12"
              >
                <ChevronLeft size={24} />
              </button>

              <button
                type="button"
                onClick={showNextImage}
                disabled={propertyImages.length < 2}
                aria-label="Next image"
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#101a2b]/90 dark:text-white dark:hover:bg-[#18263a] sm:right-5 sm:h-12 sm:w-12"
              >
                <ChevronRight size={24} />
              </button>

              {propertyImages.length > 0 && (
                <div className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white sm:bottom-5 sm:right-5 sm:text-sm">
                  {activeImageIndex + 1} / {propertyImages.length}
                </div>
              )}
            </div>
          </div>

          {propertyImages.length > 1 && (
            <div
              ref={thumbnailContainerRef}
              className="mt-3 flex gap-3 overflow-x-auto pb-2"
            >
              {propertyImages.map((image, index) => (
                <button
                  type="button"
                  key={`${image.url}-${index}`}
                  onClick={() => selectImage(index)}
                  aria-label={`View property ${image.type} ${index + 1}`}
                  aria-pressed={activeImageIndex === index}
                  className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-36 ${activeImageIndex === index
                    ? "border-[#034361] ring-2 ring-[#034361]/20"
                    : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                >
                  {image.type === "video" ? (
                    <div className="flex h-full w-full items-center justify-center bg-slate-900 text-white">
                      <span className="text-xs font-bold">VIDEO</span>
                    </div>
                  ) : (
                    <Image
                      src={optimizeCloudinaryImage(image.url, {
                        width: 240,
                        quality: "auto",
                        format: "auto",
                      })}
                      alt={`${property.title} media ${index + 1}`}
                      fill
                      sizes="144px"
                      className="object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </section>


        {property.hasVirtualTour === true && (
          <section className="mb-8 rounded-2xl border border-[#034361]/15 bg-gradient-to-r from-[#034361]/5 to-white p-5 dark:border-[#65C4E5]/20 dark:from-[#101a2b] dark:to-[#18263a] sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Explore this property virtually
                </h2>

                <p className="mt-1 text-sm text-slate-600 dark:text-gray-400">
                  Enter your virtual-tour PIN to explore the property remotely.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setVirtualTourPin("");
                  setVirtualTourError("");
                  setVirtualTourUrl("");
                  setVirtualTourType("");
                  setShowVirtualTourModal(true);
                }}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#02334a] dark:bg-[#08769a] dark:hover:bg-[#096486]"
              >
                <Play size={18} />
                Take virtual tour
              </button>
            </div>
          </section>
        )}

        {/* Main content and contact sidebar */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            {/* Overview */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                Property overview
              </h2>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <InfoPill icon={BedDouble} label="Bedrooms" value={property.bedrooms} />
                <InfoPill icon={Bath} label="Bathrooms" value={property.bathrooms} />
                <InfoPill
                  icon={Maximize}
                  label="Property size"
                  value={
                    property.size
                      ? `${Number(property.size).toLocaleString()} ${property.areaUnit || "sqm"}`
                      : null
                  }
                />
                <InfoPill icon={Building2} label="Property type" value={property.propertyType} />
                <InfoPill
                  icon={Building2}
                  label="Property condition"
                  value={
                    property.propertyCondition === "NEW"
                      ? "New Property"
                      : property.propertyCondition === "OLD"
                        ? "Old Property"
                        : null
                  }
                />
                <InfoPill icon={Users} label="Toilets" value={property.toilets} />
                <InfoPill icon={Trees} label="Parking spaces" value={property.parkingSpaces} />
              </div>
            </section>

            {/* Description */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                About this property
              </h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
                {property.description}
              </p>
            </section>

            {/* Amenities */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                Amenities and features
              </h2>

              {property.amenities.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {property.amenities.map((amenity, index) => {
                    const label =
                      typeof amenity === "string"
                        ? amenity
                        : amenity?.name || amenity?.label;

                    if (!label) return null;

                    return (
                      <div
                        key={`${label}-${index}`}
                        className="flex items-center gap-3 text-sm text-slate-700"
                      >
                        <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                        {label}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-slate-500">
                  Amenities have not been added for this property yet.
                </p>
              )}
            </section>

            {/* Location */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                Property location
              </h2>

              <div className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                <MapPin size={21} className="mt-0.5 shrink-0 text-[#034361]" />
                <div>
                  <p className="font-semibold text-slate-900">{property.location}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Contact the agent for further directions and viewing arrangements.
                  </p>
                </div>
              </div>
            </section>

            {/* Property details */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-slate-900">
                Property details
              </h2>

              <div className="mt-4">
                <PropertyDetail label="Property ID" value={property.id} />
                <PropertyDetail label="Listing type" value={listingLabel} />
                <PropertyDetail label="Property type" value={property.propertyType} />
                <PropertyDetail
                  label="Furnished"
                  value={
                    property.furnished === true
                      ? "Yes"
                      : property.furnished === false
                        ? "No"
                        : null
                  }
                />
                <PropertyDetail label="Year built" value={property.yearBuilt} />
                <PropertyDetail
                  label="Date listed"
                  value={
                    property.createdAt
                      ? new Date(property.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                      : null
                  }
                />
              </div>
            </section>


            {/* OWNER REPRESENTATION REQUESTS */}
            {requestsAccess && (
              <section
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361]">
                        <Handshake size={21} />
                      </div>

                      <div>
                        <h2 className="text-xl font-bold text-slate-900">
                          Agent representation requests
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                          Manage agents who want authorization to market this property.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={loadRepresentationRequests}
                    disabled={requestsLoading}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#034361] hover:text-[#034361] disabled:opacity-50"
                  >
                    <RefreshCw
                      size={15}
                      className={requestsLoading ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>

                {requestActionMessage && (
                  <div
                    role="status"
                    className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                  >
                    {requestActionMessage}
                  </div>
                )}

                {requestActionError && (
                  <div
                    role="alert"
                    className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {requestActionError}
                  </div>
                )}

                {requestsError && (
                  <div
                    role="alert"
                    className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {requestsError}
                    <button
                      type="button"
                      onClick={loadRepresentationRequests}
                      className="ml-2 font-semibold underline"
                    >
                      Try again
                    </button>
                  </div>
                )}


                {agreementActionMessage && (
                  <div
                    role="status"
                    className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                  >
                    {agreementActionMessage}
                  </div>
                )}

                {agreementActionError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {agreementActionError}
                  </div>
                )}

                {requestsLoading ? (
                  <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
                    <Loader2 size={20} className="animate-spin text-[#034361]" />
                    Loading representation requests...
                  </div>
                ) : representationRequests.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                    <FileText
                      size={30}
                      className="mx-auto text-slate-400"
                    />
                    <h3 className="mt-3 font-semibold text-slate-800">
                      No representation requests yet
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Agent applications for this property will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    {representationRequests.map((request) => {
                      const isPending = request.status === "PENDING";
                      const isAccepted = request.status === "ACCEPTED";
                      const isRejected = request.status === "REJECTED";

                      const statusStyle = isPending
                        ? "bg-amber-50 text-amber-700"
                        : isAccepted
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600";

                      return (
                        <article
                          key={request.id}
                          className="rounded-xl border border-slate-200 p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="font-bold text-slate-900">
                                {request.agentName || "Agent"}
                              </h3>

                              <p className="mt-1 break-all text-sm text-slate-500">
                                {request.agentEmail || "No email provided"}
                              </p>

                              {request.agencyName && (
                                <p className="mt-1 text-sm text-slate-600">
                                  {request.agencyName}
                                </p>
                              )}
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle}`}
                            >
                              {String(request.status || "PENDING").replaceAll("_", " ")}
                            </span>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            {request.isVerified ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                <ShieldCheck size={14} />
                                Verified agent
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                                Verification not confirmed
                              </span>
                            )}

                            <span className="rounded-full bg-[#034361]/10 px-3 py-1 text-xs font-semibold text-[#034361]">
                              Proposed commission: {request.proposedCommission}%
                            </span>
                          </div>

                          {request.message && (
                            <div className="mt-4 rounded-lg bg-slate-50 p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Agent&apos;s message
                              </p>
                              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
                                {request.message}
                              </p>
                            </div>
                          )}

                          {request.ownerResponse && (
                            <div className="mt-3 rounded-lg border border-slate-200 p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Your response
                              </p>
                              <p className="mt-1 text-sm text-slate-700">
                                {request.ownerResponse}
                              </p>
                            </div>
                          )}


                          {/* REPRESENTATION AGREEMENT AND NEGOTIATION */}
                          {isAccepted && request.agreementId && (() => {
                            const agreementData = agreementDetails[request.agreementId];
                            const agreement = agreementData?.agreement;
                            const history = agreementData?.negotiationHistory || [];

                            if (agreementLoading[request.agreementId] || !agreement) {
                              return (
                                <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                                  <Loader2 size={17} className="animate-spin text-[#034361]" />
                                  Loading agreement and negotiation history...
                                </div>
                              );
                            }

                            const currentVersion = Number(agreement.termsVersion || 1);

                            const latestProposal = history.find(
                              (item) => Number(item.termsVersion) === currentVersion
                            );

                            const isPendingAgreement =
                              agreement.status === "PENDING_ACCEPTANCE";

                            const isActiveAgreement = agreement.status === "ACTIVE";

                            const isCurrentProposal =
                              latestProposal?.status === "PROPOSED";

                            const canRespond =
                              isPendingAgreement &&
                              isCurrentProposal &&
                              latestProposal.proposerId !== currentUser?.id;

                            const ownerAccepted =
                              Number(agreement.ownerAcceptedVersion) === currentVersion;

                            const agentAccepted =
                              Number(agreement.agentAcceptedVersion) === currentVersion;

                            const busy = Boolean(agreementActionLoading);

                            return (
                              <div className="mt-5 rounded-xl border border-[#034361]/20 bg-[#034361]/[0.025] p-4 sm:p-5">

                                {/* AGREEMENT HEADER */}
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex items-center gap-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#034361]/10 text-[#034361]">
                                      <FileText size={19} />
                                    </div>

                                    <div>
                                      <h4 className="font-bold text-slate-900">
                                        Representation agreement
                                      </h4>

                                      <p className="text-xs text-slate-500">
                                        Version {currentVersion}
                                      </p>
                                    </div>
                                  </div>

                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${isActiveAgreement
                                      ? "bg-emerald-50 text-emerald-700"
                                      : agreement.status === "REVOKED"
                                        ? "bg-red-50 text-red-700"
                                        : agreement.status === "REJECTED"
                                          ? "bg-slate-200 text-slate-700"
                                          : agreement.status === "EXPIRED"
                                            ? "bg-orange-50 text-orange-700"
                                            : "bg-amber-50 text-amber-700"
                                      }`}
                                  >
                                    {String(agreement.status).replaceAll("_", " ")}
                                  </span>
                                </div>

                                {/* CURRENT AGREED TERMS */}
                                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                                  <h5 className="text-sm font-bold text-slate-800">
                                    Current agreement terms
                                  </h5>

                                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <div>
                                      <p className="text-xs text-slate-500">Commission</p>
                                      <p className="mt-1 font-bold text-slate-900">
                                        {agreement.commissionPercent}%
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-slate-500">Commission basis</p>
                                      <p className="mt-1 text-sm font-semibold text-slate-800">
                                        {agreement.commissionBasis === "SALE_PRICE"
                                          ? "Sale price"
                                          : "Rental value"}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-slate-500">Duration</p>
                                      <p className="mt-1 text-sm font-semibold text-slate-800">
                                        {agreement.durationDays} days
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-slate-500">Exclusivity</p>
                                      <p className="mt-1 text-sm font-semibold text-slate-800">
                                        {agreement.exclusivity ? "Exclusive" : "Non-exclusive"}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-slate-500">Payment condition</p>
                                      <p className="mt-1 text-sm font-semibold text-slate-800">
                                        {String(agreement.paymentCondition || "").replaceAll("_", " ")}
                                      </p>
                                    </div>
                                  </div>

                                  {agreement.paymentNotes && (
                                    <div className="mt-3">
                                      <p className="text-xs text-slate-500">Payment notes</p>
                                      <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                                        {agreement.paymentNotes}
                                      </p>
                                    </div>
                                  )}

                                  {agreement.terms && (
                                    <div className="mt-3 border-t border-slate-100 pt-3">
                                      <p className="text-xs font-semibold text-slate-500">
                                        Additional terms
                                      </p>
                                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
                                        {agreement.terms}
                                      </p>
                                    </div>
                                  )}
                                </div>

                                {/* ACCEPTANCE STATUS */}
                                <div className="mt-4 rounded-xl bg-white p-4">
                                  <h5 className="text-sm font-bold text-slate-800">
                                    Acceptance status Ã¢â‚¬â€ Version {currentVersion}
                                  </h5>

                                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="flex items-center gap-2">
                                      {ownerAccepted ? (
                                        <CheckCircle2 size={18} className="text-emerald-600" />
                                      ) : (
                                        <Clock3 size={18} className="text-amber-500" />
                                      )}

                                      <div>
                                        <p className="text-sm font-semibold text-slate-800">
                                          Property owner
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {ownerAccepted ? "Accepted this version" : "Awaiting acceptance"}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      {agentAccepted ? (
                                        <CheckCircle2 size={18} className="text-emerald-600" />
                                      ) : (
                                        <Clock3 size={18} className="text-amber-500" />
                                      )}

                                      <div>
                                        <p className="text-sm font-semibold text-slate-800">
                                          Agent
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {agentAccepted ? "Accepted this version" : "Awaiting acceptance"}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* CURRENT PROPOSAL RESPONSE */}
                                {isPendingAgreement && isCurrentProposal && (
                                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                                    <p className="text-sm font-bold text-amber-900">
                                      Proposal awaiting response
                                    </p>

                                    <p className="mt-1 text-sm text-amber-800">
                                      Proposed by {latestProposal.proposerName || "A party"}.
                                    </p>

                                    {latestProposal.proposerId === currentUser?.id ? (
                                      <p className="mt-2 text-xs text-amber-800">
                                        You submitted this proposal. Your acceptance has already been
                                        recorded. You are waiting for the other party.
                                      </p>
                                    ) : (
                                      <p className="mt-2 text-xs text-amber-800">
                                        The other party has submitted a proposal. Review the terms
                                        and choose whether to accept or reject it.
                                      </p>
                                    )}
                                  </div>
                                )}

                                {/* ORIGINAL VERSION 1 ACCEPTANCE */}
                                {isPendingAgreement &&
                                  currentVersion === 1 &&
                                  !latestProposal &&
                                  !ownerAccepted && (
                                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                                      <p className="text-sm font-semibold text-amber-900">
                                        Your acceptance is required
                                      </p>

                                      <p className="mt-1 text-xs leading-5 text-amber-800">
                                        Review the original agreement terms and accept them if you agree.
                                      </p>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleAcceptOriginalAgreement(
                                            request.agreementId,
                                            currentVersion
                                          )
                                        }
                                        disabled={busy}
                                        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#02334a] disabled:opacity-50"
                                      >
                                        {agreementActionLoading === `${request.agreementId}-ACCEPT` ? (
                                          <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Processing...
                                          </>
                                        ) : (
                                          <>
                                            <Check size={16} />
                                            Accept original terms
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  )}

                                {/* ACCEPT / REJECT CURRENT PROPOSAL */}
                                {canRespond && (
                                  <div className="mt-4 space-y-3">
                                    <div>
                                      <label
                                        htmlFor={`response-note-${request.agreementId}`}
                                        className="mb-2 block text-sm font-semibold text-slate-700"
                                      >
                                        Response note (optional)
                                      </label>

                                      <textarea
                                        id={`response-note-${request.agreementId}`}
                                        rows={3}
                                        maxLength={3000}
                                        value={agreementResponseNotes[request.agreementId] || ""}
                                        onChange={(event) =>
                                          setAgreementResponseNotes((previous) => ({
                                            ...previous,
                                            [request.agreementId]: event.target.value,
                                          }))
                                        }
                                        placeholder="Add a note about your decision..."
                                        disabled={busy}
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10"
                                      />
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleProposalResponse(
                                            request.agreementId,
                                            currentVersion,
                                            "REJECT"
                                          )
                                        }
                                        disabled={busy}
                                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                      >
                                        {agreementActionLoading === `${request.agreementId}-REJECT` ? (
                                          <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                          <X size={16} />
                                        )}
                                        Reject proposal
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleProposalResponse(
                                            request.agreementId,
                                            currentVersion,
                                            "ACCEPT"
                                          )
                                        }
                                        disabled={busy}
                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#02334a] disabled:opacity-50"
                                      >
                                        {agreementActionLoading === `${request.agreementId}-ACCEPT` ? (
                                          <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                          <Check size={16} />
                                        )}
                                        Accept proposal
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* PROPOSAL HISTORY */}
                                <div className="mt-5">
                                  <h5 className="text-sm font-bold text-slate-900">
                                    Negotiation history
                                  </h5>

                                  {history.length === 0 ? (
                                    <p className="mt-2 text-sm text-slate-500">
                                      No counterproposals have been submitted yet.
                                    </p>
                                  ) : (
                                    <div className="mt-3 space-y-3">
                                      {history.map((proposal) => {
                                        const proposalStatusStyle =
                                          proposal.status === "ACCEPTED"
                                            ? "bg-emerald-50 text-emerald-700"
                                            : proposal.status === "REJECTED"
                                              ? "bg-red-50 text-red-700"
                                              : proposal.status === "SUPERSEDED"
                                                ? "bg-slate-100 text-slate-600"
                                                : "bg-amber-50 text-amber-700";

                                        return (
                                          <article
                                            key={proposal.id}
                                            className="rounded-xl border border-slate-200 bg-white p-4"
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <div>
                                                <p className="text-sm font-bold text-slate-800">
                                                  Proposal version {proposal.termsVersion}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                  Proposed by {proposal.proposerName || "Unknown"}
                                                </p>
                                              </div>

                                              <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${proposalStatusStyle}`}
                                              >
                                                {proposal.status}
                                              </span>
                                            </div>

                                            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                              <div>
                                                <p className="text-xs text-slate-500">Commission</p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                  {proposal.commissionPercent}%
                                                </p>
                                              </div>

                                              <div>
                                                <p className="text-xs text-slate-500">Duration</p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                  {proposal.durationDays} days
                                                </p>
                                              </div>

                                              <div>
                                                <p className="text-xs text-slate-500">Basis</p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                  {proposal.commissionBasis === "SALE_PRICE"
                                                    ? "Sale price"
                                                    : "Rental value"}
                                                </p>
                                              </div>
                                            </div>

                                            <div className="mt-3">
                                              <p className="text-xs font-semibold text-slate-500">
                                                Terms
                                              </p>
                                              <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-700">
                                                {proposal.terms}
                                              </p>
                                            </div>

                                            {proposal.responseNote && (
                                              <div className="mt-3 rounded-lg bg-slate-50 p-3">
                                                <p className="text-xs font-semibold text-slate-500">
                                                  Response note
                                                </p>
                                                <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                                                  {proposal.responseNote}
                                                </p>
                                              </div>
                                            )}

                                            <p className="mt-3 text-xs text-slate-400">
                                              {proposal.createdAt
                                                ? new Date(proposal.createdAt).toLocaleString("en-NG")
                                                : "Date unavailable"}
                                            </p>
                                          </article>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>

                                {/* AGREEMENT ACTIONS */}
                                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
                                  {isPendingAgreement && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openNegotiation(request)}
                                        disabled={busy}
                                        className="inline-flex items-center gap-2 rounded-lg border border-[#C9A227] px-4 py-2.5 text-sm font-semibold text-[#806208] transition hover:bg-amber-50 disabled:opacity-50"
                                      >
                                        <Send size={15} />
                                        Submit counterproposal
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleEndNegotiation(request.agreementId)}
                                        disabled={busy}
                                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                      >
                                        <X size={15} />
                                        End negotiation
                                      </button>
                                    </>
                                  )}

                                  {isActiveAgreement && currentUser?.id === agreement.ownerId && (
                                    <button
                                      type="button"
                                      onClick={() => handleRevokeAgreement(request.agreementId)}
                                      disabled={busy}
                                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                    >
                                      <X size={15} />
                                      Revoke agreement
                                    </button>
                                  )}

                                  {isActiveAgreement && (
                                    <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                                      <CheckCircle2 size={17} />
                                      Both parties have accepted. Agreement is active.
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-slate-400">
                              Submitted{" "}
                              {request.createdAt
                                ? new Date(request.createdAt).toLocaleDateString(
                                  "en-NG",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )
                                : "Date unavailable"}
                            </p>

                            <div className="flex flex-wrap gap-2">
                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRepresentationResponse(request, "REJECT")
                                    }
                                    disabled={Boolean(requestActionLoading)}
                                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                  >
                                    Reject
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRepresentationResponse(request, "ACCEPT")
                                    }
                                    disabled={Boolean(requestActionLoading)}
                                    className="rounded-lg bg-[#034361] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#02334a] disabled:opacity-50"
                                  >
                                    {requestActionLoading === request.id
                                      ? "Processing..."
                                      : "Accept request"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openNegotiation(request)}
                                    disabled={Boolean(requestActionLoading)}
                                    className="rounded-lg border border-[#C9A227] px-3 py-2 text-sm font-semibold text-[#8a6b0b] transition hover:bg-amber-50 disabled:opacity-50"
                                  >
                                    Negotiate terms
                                  </button>
                                </>
                              )}

                              {isAccepted &&
                                request.agreementId &&
                                request.agreementStatus === "PENDING_ACCEPTANCE" && (
                                  <button
                                    type="button"
                                    onClick={() => openNegotiation(request)}
                                    className="rounded-lg border border-[#C9A227] px-3 py-2 text-sm font-semibold text-[#8a6b0b] transition hover:bg-amber-50"
                                  >
                                    <span className="inline-flex items-center gap-2">
                                      <FileText size={15} />
                                      Negotiate agreement
                                    </span>
                                  </button>
                                )}

                              {isAccepted &&
                                request.agreementStatus === "ACTIVE" && (
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                                    <CheckCircle2 size={15} />
                                    Agreement active
                                  </span>
                                )}

                              {isRejected && (
                                <span className="text-xs text-slate-500">
                                  This request has been rejected.
                                </span>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Safety information */}
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-[#101a2b] sm:p-7">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                  <ShieldCheck size={24} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Stay safe when viewing properties
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-gray-400">
                    Arrange a physical inspection before making payments.
                    Confirm property ownership and verify the relevant documents independently.
                  </p>
                </div>
              </div>
            </section>

            {/* Report listing */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Something not right?
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Report suspicious or inaccurate property information.
                </p>
              </div>

              <Link
                href={`/report-property?propertyId=${encodeURIComponent(property.id)}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-600"
              >
                <Flag size={16} />
                Report property
              </Link>
            </div>
          </div>

          {/* Contact and price sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-sm font-medium text-slate-500">{listingLabel}</p>

              <p className="mt-2 break-words text-2xl font-bold text-[#034361] sm:text-3xl">
                {formattedPrice}
              </p>

              {(property.isQuickSale || property.priceNegotiable) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {property.isQuickSale && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                      <Zap size={14} />
                      Quick Sale
                    </span>
                  )}

                  {property.priceNegotiable && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                      <Handshake size={14} />
                      Negotiable
                    </span>
                  )}
                </div>
              )}

              {property.pricePeriod && (
                <p className="mt-1 text-sm text-slate-500">
                  {property.pricePeriod}
                </p>
              )}

              <div className="my-5 border-t border-slate-100" />

              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 text-[#034361]">
                  <Building2 size={23} />
                </div>

                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {property.agentName || property.ownerName || "Property Agent"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {property.verified ? "Verified property" : "Property contact"}
                  </p>
                </div>

                {property.verified && (
                  <ShieldCheck size={21} className="ml-auto shrink-0 text-emerald-600" />
                )}
              </div>

              {property.verified && (
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                  <Check size={17} className="mt-0.5 shrink-0" />
                  <p>
                    This listing is marked as verified. Independently confirm
                    ownership and documents before paying.
                  </p>
                </div>
              )}



              {/* AGENT REQUEST TO MARKET PROPERTY */}
              {!authLoading &&
                currentUser?.role === "AGENT" &&
                currentUser?.id !== property.ownerId &&
                property.status === "PUBLISHED" && (
                  <div className="mb-5">
                    {currentUser.isAgentVerified ? (
                      <button
                        type="button"
                        onClick={() => {
                          setRepresentationError("");
                          setRepresentationSuccess("");
                          setShowRepresentationModal(true);
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#C9A227] bg-amber-50 px-4 py-3.5 text-sm font-bold text-[#806208] transition hover:bg-amber-100"
                      >
                        <Handshake size={19} />
                        Request to Market This Property
                      </button>
                    ) : (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                          <ShieldCheck size={18} />
                          Agent verification required
                        </div>

                        <p className="mt-1 text-xs leading-5 text-amber-700">
                          Your agent account must be verified before you can request
                          authorization to market this property.
                        </p>
                      </div>
                    )}
                  </div>
                )}


              {representationSuccess && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-6 text-emerald-800"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                    <p>{representationSuccess}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRepresentationSuccess("")}
                    className="mt-2 text-xs font-semibold underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* User-to-user messaging */}
              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={handleMessageAgent}
                  disabled={startingChat}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#02334a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <MessageCircle size={19} />
                  {startingChat ? "Opening conversation..." : "Message Agent"}
                </button>

                {chatError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {chatError}
                  </div>
                )}

                {/* WHATSAPP */}
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  disabled={!contactPhone}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f6faf7] px-4 py-3.5 text-sm font-bold text-black transition hover:bg-[#e5e6e5] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                >
                  <Image
                    src="/whatsapp-logo.png"
                    alt="WhatsApp"
                    width={28}
                    height={28}
                    className="h-7 w-7 object-contain"
                  />
                  Chat on WhatsApp
                </button>

                {/* PHONE NUMBER AND CALL */}
                {contactPhone ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Contact phone number
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <p className="break-all text-base font-bold text-slate-900">
                        {contactPhone}
                      </p>

                      <button
                        type="button"
                        onClick={handleCopyPhone}
                        title="Copy phone number"
                        aria-label="Copy phone number"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-[#034361] transition hover:border-[#034361] hover:bg-[#034361]/5"
                      >
                        <Copy size={17} />
                      </button>
                    </div>

                    <a
                      href={`tel:${String(contactPhone).replace(/[^\d+]/g, "")}`}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#02334a]"
                    >
                      <Phone size={18} />
                      Call Agent
                    </a>
                  </div>
                ) : (
                  <p className="rounded-xl bg-slate-50 px-4 py-3 text-center text-xs leading-5 text-slate-500">
                    No direct phone number is available for this listing. Please use
                    the Message Agent option to make an enquiry.
                  </p>
                )}

                {showContactMessage && (
                  <div
                    role="status"
                    className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-800"
                  >
                    The agent&apos;s phone number has not been provided for this
                    listing yet. Please check back later or contact the property
                    support team.
                    <button
                      type="button"
                      onClick={() => setShowContactMessage(false)}
                      className="ml-2 font-semibold underline"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <CalendarDays size={20} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Interested in this property?
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Contact the agent to discuss the price and arrange an inspection.
                  </p>
                </div>
              </div>
            </section>

            <Link
              href="/properties"
              className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[#034361] transition hover:bg-[#034361]/5"
            >
              <ArrowLeft size={17} />
              Browse more properties
              <ArrowUpRight size={16} />
            </Link>
          </aside>
        </div>

        {/* Property reviews */}
        <section
          id="property-reviews"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Property reviews
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
                Read feedback from people who have reviewed this property.
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 px-4 py-3 dark:bg-[#18263a]">
              <div className="flex items-center gap-2">
                <Star
                  size={20}
                  className="fill-amber-400 text-amber-400"
                />

                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {reviewSummary.averageRating.toFixed(1)}
                </span>

                <span className="text-sm text-slate-500 dark:text-gray-400">
                  / 5
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-600 dark:text-gray-400">
                {reviewSummary.reviewCount} approved{" "}
                {reviewSummary.reviewCount === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>

          {reviewsError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {reviewsError}
            </div>
          )}

          {reviewsLoading ? (
            <div className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin" />
              Loading property reviews...
            </div>
          ) : propertyReviews.length > 0 ? (
            <div className="mt-6 divide-y divide-slate-100">
              {propertyReviews.map((review) => (
                <article key={review.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {review.reviewerName || "TalPlace user"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {review.createdAt
                          ? new Date(review.createdAt).toLocaleDateString(
                            undefined,
                            {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            }
                          )
                          : ""}
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={16}
                          className={
                            star <= Number(review.rating)
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            !reviewsError && (
              <div className="mt-6 rounded-xl bg-slate-50 px-4 py-7 text-center">
                <MessageCircle
                  size={25}
                  className="mx-auto text-slate-400"
                />
                <p className="mt-3 font-semibold text-slate-800">
                  No reviews yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Be the first to share your experience with this property.
                </p>
              </div>
            )
          )}

          <div className="mt-7 border-t border-slate-100 pt-6">
            <h3 className="text-lg font-bold text-slate-900">
              Write a review
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Your review will be checked by our team before it appears publicly.
            </p>

            {authLoading ? (
              <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 size={17} className="animate-spin" />
                Checking your sign-in status...
              </div>
            ) : currentUser ? (
              <form
                onSubmit={handlePropertyReviewSubmit}
                className="mt-5 space-y-4"
              >
                <div>
                  <label className="block text-sm font-semibold text-slate-700">
                    Your rating
                  </label>

                  <div className="mt-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={reviewRating === star}
                        className="rounded-md p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        <Star
                          size={28}
                          className={
                            star <= reviewRating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm text-slate-600">
                      {reviewRating} out of 5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="property-review-comment"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Your comments
                  </label>
                  <textarea
                    id="property-review-comment"
                    value={reviewComment}
                    onChange={(event) =>
                      setReviewComment(event.target.value)
                    }
                    maxLength={2000}
                    rows={5}
                    placeholder="Share your thoughts about this property..."
                    required
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10"
                  />
                  <p className="mt-1 text-right text-xs text-slate-400">
                    {reviewComment.length}/2000
                  </p>
                </div>

                {reviewSubmitError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                  >
                    {reviewSubmitError}
                  </div>
                )}

                {reviewSuccess && (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                  >
                    {reviewSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reviewSubmitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      Submit review
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-600">
                  You must be signed in to submit a property review.
                </p>
                <Link
                  href="/login"
                  className="mt-3 inline-flex items-center rounded-lg bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#02344b]"
                >
                  Sign in to write a review
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* AGENT REPRESENTATION REQUEST MODAL */}
        {showRepresentationModal && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !representationSubmitting) {
                setShowRepresentationModal(false);
                setRepresentationError("");
              }
            }}
          >
            <div className="relative my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
              <button
                type="button"
                onClick={() => {
                  if (representationSubmitting) return;

                  setShowRepresentationModal(false);
                  setRepresentationError("");
                }}
                disabled={representationSubmitting}
                aria-label="Close modal"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <X size={19} />
              </button>

              <div className="pr-10">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361]">
                  <Handshake size={25} />
                </div>

                <h2 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">
                  Request to Market Property
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Introduce yourself to the property owner and propose your
                  commission for marketing this property.
                </p>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Property
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {property.title}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {property.location}
                </p>

                <p className="mt-2 text-sm font-semibold text-[#034361]">
                  {listingLabel}
                </p>
              </div>

              {representationError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {representationError}
                </div>
              )}

              <form
                onSubmit={handleSubmitRepresentationRequest}
                className="mt-5 space-y-5"
              >
                <div>
                  <label
                    htmlFor="proposedCommission"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Proposed commission (%)
                  </label>

                  <div className="relative">
                    <input
                      id="proposedCommission"
                      type="number"
                      min="0.01"
                      max="100"
                      step="0.01"
                      required
                      value={representationForm.proposedCommission}
                      onChange={(event) =>
                        setRepresentationForm((previous) => ({
                          ...previous,
                          proposedCommission: event.target.value,
                        }))
                      }
                      placeholder="e.g. 5"
                      disabled={representationSubmitting}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-sm text-slate-900 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 disabled:bg-slate-100"
                    />

                    <span className="absolute right-4 top-1/2 -translate-y-1/2 font-semibold text-slate-500">
                      %
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    The owner can accept this commission or negotiate a different
                    percentage before the agreement is finalized.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="representationMessage"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Message to property owner
                  </label>

                  <textarea
                    id="representationMessage"
                    rows={5}
                    required
                    maxLength={2000}
                    value={representationForm.message}
                    onChange={(event) =>
                      setRepresentationForm((previous) => ({
                        ...previous,
                        message: event.target.value,
                      }))
                    }
                    placeholder="Introduce yourself, describe your experience, and explain how you intend to market this property..."
                    disabled={representationSubmitting}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 disabled:bg-slate-100"
                  />

                  <p className="mt-1 text-right text-xs text-slate-400">
                    {representationForm.message.length}/2000
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs leading-5 text-amber-800">
                    Sending this request does not authorize you to advertise or
                    market the property. You must wait for the owner&apos;s approval
                    and activation of the representation agreement.
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      if (representationSubmitting) return;

                      setShowRepresentationModal(false);
                      setRepresentationError("");
                    }}
                    disabled={representationSubmitting}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:flex-1"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={representationSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#02334a] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-1"
                  >
                    {representationSubmitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Sending request...
                      </>
                    ) : (
                      <>
                        <Send size={17} />
                        Submit request
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}


        {showVirtualTourModal && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020817]/90 p-2 backdrop-blur-md sm:p-5"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setShowVirtualTourModal(false);
                setVirtualTourUrl("");
                setVirtualTourType("");
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="virtual-tour-title"
              className="relative flex max-h-[96vh] w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#071426] shadow-[0_25px_100px_rgba(0,0,0,0.65)] sm:rounded-3xl"
            >
              {/* Header */}
              <div className="relative z-10 flex shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-[#071426] via-[#0b2037] to-[#102d45] px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d5b34b]/30 bg-[#d5b34b]/10">
                    <LockKeyhole size={19} className="text-[#e5c45d]" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id="virtual-tour-title"
                        className="text-sm font-bold tracking-wide text-white sm:text-base"
                      >
                        Virtual Property Tour
                      </h2>

                      <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                        Secure experience
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">
                      Explore this property in immersive 360°
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Close virtual tour"
                  onClick={() => {
                    setShowVirtualTourModal(false);
                    setVirtualTourUrl("");
                    setVirtualTourType("");
                    setVirtualTourError("");
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-red-400/30 hover:bg-red-500/15 hover:text-red-300"
                >
                  <X size={19} />
                </button>
              </div>

              {virtualTourUrl ? (
                /* Virtual tour viewer */
                <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
                  <iframe
                    key={`${virtualTourType}-${virtualTourUrl}`}
                    src={virtualTourUrl}
                    title="Property virtual tour"
                    allow="fullscreen; autoplay; accelerometer; gyroscope"
                    allowFullScreen
                    className="h-[72vh] min-h-[400px] w-full border-0 bg-black sm:h-[82vh] sm:min-h-[550px]"
                  />

                  <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 text-[10px] font-medium text-white/70 backdrop-blur-md">
                    TALPLACE · IMMERSIVE PROPERTY EXPERIENCE
                  </div>
                </div>
              ) : (
                /* PIN authentication */
                <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_top,_#153653_0%,_#0a1c30_45%,_#06101f_100%)] px-4 py-8 sm:px-8">
                  <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-[#c9a227]/10 blur-[100px]" />
                  <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-sky-500/10 blur-[100px]" />

                  <form
                    onSubmit={handleRedeemVirtualTour}
                    className="relative z-10 w-full max-w-md"
                  >
                    <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
                      <div className="text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d5b34b]/30 bg-[#d5b34b]/10 shadow-lg shadow-[#c9a227]/10">
                          <LockKeyhole size={27} className="text-[#e5c45d]" />
                        </div>

                        <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.25em] text-[#e5c45d]">
                          Exclusive access
                        </p>

                        <h3 className="mt-2 text-xl font-bold text-white sm:text-2xl">
                          Unlock the experience
                        </h3>

                        <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-slate-400">
                          Enter your six-digit access PIN to explore this property in
                          immersive 360°.
                        </p>
                      </div>

                      <div className="mt-8">
                        <label
                          htmlFor="visitorVirtualTourPin"
                          className="mb-3 block text-xs font-bold uppercase tracking-wider text-slate-300"
                        >
                          Your access PIN
                        </label>

                        <input
                          id="visitorVirtualTourPin"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          required
                          value={virtualTourPin}
                          onChange={(event) => {
                            setVirtualTourPin(
                              event.target.value.replace(/\D/g, "").slice(0, 6)
                            );
                            setVirtualTourError("");
                          }}
                          placeholder="000000"
                          disabled={virtualTourSubmitting}
                          className="w-full rounded-2xl border border-white/15 bg-[#030c19]/70 px-4 py-5 text-center text-3xl font-bold tracking-[0.55em] text-white outline-none transition placeholder:text-slate-700 focus:border-[#d5b34b] focus:ring-4 focus:ring-[#d5b34b]/10 disabled:opacity-50"
                        />
                      </div>

                      {virtualTourError && (
                        <p
                          role="alert"
                          className="mt-4 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300"
                        >
                          {virtualTourError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={
                          virtualTourSubmitting || virtualTourPin.length !== 6
                        }
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#c9a227] to-[#e5c45d] px-5 py-4 text-sm font-extrabold text-[#071426] shadow-lg shadow-[#c9a227]/15 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#c9a227]/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                      >
                        {virtualTourSubmitting ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            Verifying access...
                          </>
                        ) : (
                          <>
                            Unlock virtual tour
                            <span className="text-lg">→</span>
                          </>
                        )}
                      </button>

                      <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/10 pt-5">
                        <LockKeyhole size={12} className="text-[#d5b34b]" />
                        <p className="text-center text-[10px] leading-5 text-slate-500">
                          Each PIN can be used once and provides access for a limited
                          period.
                        </p>
                      </div>
                    </div>

                    <p className="mt-5 text-center text-[10px] font-semibold tracking-[0.2em] text-slate-600">
                      TALPLACE · DISCOVER PROPERTIES DIFFERENTLY
                    </p>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}

