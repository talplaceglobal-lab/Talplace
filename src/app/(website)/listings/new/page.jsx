"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Calendar,
  Check,
  ChevronDown,
  ImagePlus,
  MapPin,
  Maximize,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const propertyTypes = [
  "Apartment",
  "Detached House",
  "Semi-Detached House",
  "Terraced House",
  "Duplex",
  "Bungalow",
  "Land",
  "Office",
  "Shop",
  "Warehouse",
  "Other",
];

const amenities = [
  "24/7 Electricity",
  "Generator",
  "Water Supply",
  "Security",
  "CCTV",
  "Swimming Pool",
  "Gym",
  "Parking",
  "Serviced",
  "Furnished",
  "Air Conditioning",
  "Internet",
  "BQ",
  "Elevator",
  "Gated Estate",
];

const steps = [
  ["1", "Basic Information"],
  ["2", "Property Details"],
  ["3", "Location & Media"],
  ["4", "Preview"],
];

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm transition-colors dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7";

const headingClass =
  "text-xl font-black text-[#01163f] dark:text-gray-100 sm:text-2xl";

const descriptionClass =
  "mt-2 text-sm leading-6 text-slate-500 dark:text-gray-400 sm:text-base";

const labelClass =
  "text-sm font-bold text-slate-700 dark:text-gray-200 sm:text-base";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500 sm:text-base";

const inactiveButtonClass =
  "border-slate-200 bg-white text-slate-600 hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-300 dark:hover:bg-[#172c40]";

export default function NewListingPage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authCheckError, setAuthCheckError] = useState("");
  const [authCheckAttempt, setAuthCheckAttempt] = useState(0);

  const [currentStep, setCurrentStep] = useState(1);

  const [formData, setFormData] = useState({
    listingType: "rent",
    title: "",
    propertyType: "",
    description: "",
    price: "",
    pricePeriod: "",
    bedrooms: "",
    priceNegotiable: false,
    isQuickSale: false,
    bathrooms: "",
    toilets: "",
    parkingSpaces: "",
    propertySize: "",
    yearBuilt: "",
    propertyCondition: "",
    state: "",
    city: "",
    area: "",
    postalCode: "",
    address: "",
  });

  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [images, setImages] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function verifyAuthentication() {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 401 || response.status === 403) {
          router.replace(`/login?redirect=${encodeURIComponent("/listings/new")}`);
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify your login.");
        }

        const data = await response.json();

        if (!data?.success || !data?.user?.id) {
          router.replace(`/login?redirect=${encodeURIComponent("/listings/new")}`);
          return;
        }

        setIsAuthenticated(true);
        setAuthCheckError("");
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error("Listing authentication check failed:", error);
        setAuthCheckError("We couldn't verify your login. Please check your connection and try again.");
      } finally {
        if (!controller.signal.aborted) setAuthChecking(false);
      }
    }

    verifyAuthentication();
    return () => controller.abort();
  }, [router, authCheckAttempt]);


  const updateField = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));

    setSubmitError("");
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((current) =>
      current.includes(amenity)
        ? current.filter((item) => item !== amenity)
        : [...current, amenity]
    );
  };

  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files || []);
    const remainingSlots = 20 - images.length;

    if (remainingSlots <= 0) {
      setSubmitError("You can upload a maximum of 20 photos.");
      event.target.value = "";
      return;
    }

    const acceptedFiles = files.slice(0, remainingSlots);
    const validFiles = [];

    for (const file of acceptedFiles) {
      if (!file.type.startsWith("image/")) {
        setSubmitError("Please select image files only.");
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        setSubmitError(`${file.name} exceeds the 10MB image limit.`);
        continue;
      }

      validFiles.push({
        file,
        url: URL.createObjectURL(file),
      });
    }

    setImages((current) => [...current, ...validFiles]);
    event.target.value = "";
  };

  const removeImage = (index) => {
    setImages((current) => {
      const imageToRemove = current[index];

      if (imageToRemove?.url) {
        URL.revokeObjectURL(imageToRemove.url);
      }

      return current.filter((_, imageIndex) => imageIndex !== index);
    });
  };

  const handleVideoUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("video/")) {
      setSubmitError("Please select a valid video file.");
      event.target.value = "";
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setSubmitError("The video must not exceed 100MB.");
      event.target.value = "";
      return;
    }

    setVideoFile(file);
    setSubmitError("");
    event.target.value = "";
  };

  const nextStep = () => {
    setSubmitError("");

    if (currentStep === 1) {
      if (
        !formData.title.trim() ||
        !formData.propertyType ||
        !formData.description.trim()
      ) {
        setSubmitError(
          "Enter the property title, select a property type, and provide a description."
        );
        return;
      }
    }

    if (currentStep === 2) {
      const price = Number(formData.price.replace(/,/g, ""));

      if (!formData.price || !Number.isFinite(price) || price <= 0) {
        setSubmitError("Enter a valid property price.");
        return;
      }
    }

    if (currentStep === 3) {
      if (
        !formData.state.trim() ||
        !formData.city.trim() ||
        !formData.address.trim()
      ) {
        setSubmitError(
          "Enter the property state, city, and full address."
        );
        return;
      }

      if (images.length === 0) {
        setSubmitError("Upload at least one property photo.");
        return;
      }
    }

    setCurrentStep((step) => Math.min(step + 1, 4));
  };

  const previousStep = () => {
    setSubmitError("");
    setCurrentStep((step) => Math.max(step - 1, 1));
  };

  const handleAIAssist = async () => {
    setAiError("");
    setAiSuggestions(null);

    if (!formData.title.trim() && !formData.propertyType) {
      setAiError("Enter a property title or select a property type first.");
      return;
    }

    setAiLoading(true);

    try {
      const body = new FormData();

      body.append(
        "details",
        JSON.stringify({
          ...formData,
          amenities: selectedAmenities,
        })
      );

      images.slice(0, 4).forEach(({ file }) => {
        if (file) body.append("images", file);
      });

      const response = await fetch(`${API_URL}/api/properties/ai-assist`, {
        method: "POST",
        credentials: "include",
        body,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to generate suggestions.");
      }

      if (!data.suggestions) {
        throw new Error("The response did not contain listing suggestions.");
      }

      setAiSuggestions(data.suggestions);
    } catch (error) {
      setAiError(error.message || "Suggestion generation failed. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const addSuggestedAmenities = () => {
    const supportedSuggestions = (aiSuggestions?.suggestedAmenities || [])
      .filter((item) => amenities.includes(item));

    setSelectedAmenities((current) => [
      ...new Set([...current, ...supportedSuggestions]),
    ]);
  };

  const handleSubmit = async () => {
    setSubmitError("");
    setSubmitSuccess("");

    if (
      !formData.title.trim() ||
      !formData.propertyType ||
      !formData.description.trim() ||
      !formData.price ||
      !formData.propertyCondition ||
      !formData.state.trim() ||
      !formData.city.trim() ||
      !formData.address.trim()
    ) {
      setSubmitError("Please complete all required property details.");
      return;
    }

    if (images.length === 0) {
      setSubmitError("Please upload at least one property photo.");
      setCurrentStep(3);
      return;
    }

    const numericPrice = Number(formData.price.replace(/,/g, ""));

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setSubmitError("Enter a valid price greater than zero.");
      setCurrentStep(2);
      return;
    }

    const body = new FormData();

    Object.entries({
      ...formData,
      price: String(numericPrice),
      priceNegotiable: String(formData.priceNegotiable),
      isQuickSale: String(formData.isQuickSale),
    }).forEach(([key, value]) => {
      body.append(key, value);
    });

    body.append("amenities", JSON.stringify(selectedAmenities));

    images.forEach(({ file }) => {
      body.append("images", file);
    });

    // The backend must support this field before video uploads are saved.
    if (videoFile) {
      body.append("video", videoFile);
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/properties`, {
        method: "POST",
        credentials: "include",
        body,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit your property listing."
        );
      }

      setSubmitSuccess(
        `Listing submitted successfully. Reference: ${result.property?.id || "Created"
        }`
      );

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setSubmitError(
        error.message ||
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const listingLabel = useMemo(() => {
    if (formData.listingType === "sale") return "For Sale";
    if (formData.listingType === "shortlet") return "Short Let";
    return "For Rent";
  }, [formData.listingType]);

  const locationText = useMemo(
    () =>
      [formData.area, formData.city, formData.state]
        .filter(Boolean)
        .join(", "),
    [formData.area, formData.city, formData.state]
  );

  const formattedPrice = useMemo(() => {
    if (!formData.price) return "Price not provided";

    const numericPrice = Number(formData.price.replace(/[^0-9.]/g, ""));

    if (!Number.isFinite(numericPrice)) return formData.price;

    return `₦${numericPrice.toLocaleString("en-NG")}`;
  }, [formData.price]);

  const pricePeriodLabel = useMemo(
    () =>
      formData.pricePeriod
        .toLowerCase()
        .replace(/^per\s+/, ""),
    [formData.pricePeriod]
  );

  if (authChecking) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#f6f8fa] px-4 dark:bg-[#071321]">
        <p className="text-sm font-semibold text-slate-600 dark:text-gray-300">
          Checking your login...
        </p>
      </main>
    );
  }

  if (!isAuthenticated) {
    if (authCheckError) {
      return (
        <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#f6f8fa] px-4 text-center dark:bg-[#071321]">
          <p className="max-w-md text-sm text-slate-600 dark:text-gray-300">
            {authCheckError}
          </p>
          <button
            type="button"
            onClick={() => {
              setAuthCheckError("");
              setAuthChecking(true);
              setAuthCheckAttempt((attempt) => attempt + 1);
            }}
            className="rounded-xl bg-[#01163f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#09265b]"
          >
            Try again
          </button>
        </main>
      );
    }
    return null;
  }

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f6f8fa] pt-7 text-slate-900 transition-colors duration-300 dark:bg-[#071321] dark:text-gray-100">
      <header className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-[#0b1929]">
        <div className="mx-auto flex h-[76px] w-full max-w-[1600px] items-center justify-between px-3 sm:px-5 lg:px-7 xl:px-10">
          <Link
            href="/"
            className="text-lg font-black tracking-tight text-[#01163f] dark:text-white"
          >
            TAL<span className="text-[#C9A227]">PLACE</span>
          </Link>

          <div className="rounded-full bg-[#FBF7E8] px-4 py-2 text-xs font-black text-[#A88416] sm:px-5 sm:text-sm">
            Step {currentStep} of 4
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1600px] px-1.5 py-6 sm:px-5 sm:py-8 lg:px-7 lg:py-10 xl:px-10">
        <div className="mb-7">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-[#A88416] dark:text-gray-400 sm:text-base"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          <h1 className="text-3xl font-black tracking-tight text-[#01163f] dark:text-gray-100 sm:text-4xl lg:text-5xl">
            Create New Listing
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-gray-400 sm:text-base lg:text-lg">
            Add your property details and reach thousands of potential buyers
            and tenants across Nigeria.
          </p>
        </div>

        {submitSuccess && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <p>{submitSuccess}</p>
            <p className="mt-1 font-medium">
              Your property listing has been received and is awaiting admin review. You will be notified once it has been reviewed.
            </p>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-500/20 dark:bg-red-950/30 dark:text-red-300"
          >
            {submitError}
          </div>
        )}

        {/* Progress */}
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
          <div className="flex items-center justify-between">
            {steps.map(([number, label], index) => {
              const stepNumber = index + 1;
              const active = currentStep >= stepNumber;

              return (
                <React.Fragment key={number}>
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black transition sm:h-11 sm:w-11 ${active
                        ? "bg-[#01163f] text-white"
                        : "bg-slate-100 text-slate-400 dark:bg-[#0b1929] dark:text-gray-500"
                        }`}
                    >
                      {currentStep > stepNumber ? (
                        <Check size={18} />
                      ) : (
                        number
                      )}
                    </div>

                    <span
                      className={`hidden text-sm font-bold sm:block lg:text-base ${active
                        ? "text-[#01163f] dark:text-gray-100"
                        : "text-slate-400 dark:text-gray-500"
                        }`}
                    >
                      {label}
                    </span>
                  </div>

                  {index < 3 && (
                    <div
                      className={`mx-2 h-[2px] flex-1 rounded-full sm:mx-4 ${currentStep > stepNumber
                        ? "bg-[#C9A227]"
                        : "bg-slate-200 dark:bg-white/10"
                        }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="min-w-0 space-y-5">
            {/* STEP 1 */}
            {currentStep === 1 && (
              <section className={cardClass}>
                <h2 className={headingClass}>Basic Information</h2>
                <p className={descriptionClass}>
                  Tell us about the property you&apos;re listing.
                </p>

                <label className={labelClass}>
                  What are you listing for?
                </label>

                <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                  {[
                    ["rent", "For Rent"],
                    ["sale", "For Sale"],
                    ["shortlet", "Short Let"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setFormData((current) => ({
                          ...current,
                          listingType: value,
                          priceNegotiable:
                            value === "sale" ? current.priceNegotiable : false,
                          isQuickSale: value === "sale" ? current.isQuickSale : false,
                        }));

                        setSubmitError("");
                      }}
                      className={`min-w-0 rounded-lg border px-1.5 py-2.5 text-xs font-bold transition sm:rounded-xl sm:px-4 sm:py-4 sm:text-base ${formData.listingType === value
                        ? "border-[#C9A227] bg-[#FBF7E8] text-[#A88416]"
                        : `${inactiveButtonClass} hover:text-[#A88416]`
                        }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="mt-6">
                  <FormInput
                    label="Property Title"
                    placeholder="e.g. Spacious 4 Bedroom Duplex in Lekki"
                    value={formData.title}
                    onChange={(value) => updateField("title", value)}
                  />
                </div>

                <div className="mt-6">
                  <label className={labelClass}>Property Type</label>
                  <div className="relative mt-2">
                    <select
                      value={formData.propertyType}
                      onChange={(event) =>
                        updateField("propertyType", event.target.value)
                      }
                      className={`${inputClass} appearance-none`}
                    >
                      <option value="">Select property type</option>
                      {propertyTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <label className={labelClass}>Description</label>
                  <textarea
                    rows={7}
                    value={formData.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="Describe the property, its features, surroundings and anything a potential buyer or tenant should know..."
                    className={`${inputClass} resize-none leading-6`}
                  />
                </div>                <div className="mt-4 rounded-xl border border-[#C9A227]/40 bg-[#FBF7E8]/60 p-4 dark:bg-slate-800/60">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        Smart Listing Assistant
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        Create a professional property draft using the details you provide.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAIAssist}
                      disabled={aiLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#01163f] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#09265b] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Sparkles size={16} />
                      {aiLoading ? "Preparing Suggestions..." : "Generate Suggestions"}
                    </button>
                  </div>

                  {aiError && (
                    <p className="mt-3 text-sm font-medium text-red-600" role="alert">
                      {aiError}
                    </p>
                  )}

                  {aiSuggestions && (
                    <div className="mt-5 space-y-5 border-t border-[#C9A227]/30 pt-5">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Suggested title
                        </h4>
                        <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
                          {aiSuggestions.suggestedTitle || "No title suggestion returned."}
                        </p>
                        {aiSuggestions.suggestedTitle && (
                          <button
                            type="button"
                            onClick={() => updateField("title", aiSuggestions.suggestedTitle)}
                            className="mt-2 text-sm font-bold text-[#A88416] hover:underline"
                          >
                            Use suggested title
                          </button>
                        )}
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          Generated description
                        </h4>
                        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-slate-200">
                          {aiSuggestions.description || "No description returned."}
                        </p>
                        {aiSuggestions.description && (
                          <button
                            type="button"
                            onClick={() => updateField("description", aiSuggestions.description)}
                            className="mt-2 text-sm font-bold text-[#A88416] hover:underline"
                          >
                            Use this description
                          </button>
                        )}
                      </div>

                      {aiSuggestions.visibleFeatures?.length > 0 && (
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white">
                            Features supplied for this property
                          </h4>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                            {aiSuggestions.visibleFeatures.map((item, index) => (
                              <li key={`feature-${index}`}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {aiSuggestions.suggestedAmenities?.length > 0 && (
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white">
                            Suggested amenities
                          </h4>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                            {aiSuggestions.suggestedAmenities.map((item, index) => (
                              <li key={`amenity-${index}`}>{item}</li>
                            ))}
                          </ul>
                          <button
                            type="button"
                            onClick={addSuggestedAmenities}
                            className="mt-2 text-sm font-bold text-[#A88416] hover:underline"
                          >
                            Add supported suggestions to my amenities
                          </button>
                        </div>
                      )}

                      {aiSuggestions.missingInformation?.length > 0 && (
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white">
                            Information you may need to provide
                          </h4>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                            {aiSuggestions.missingInformation.map((item, index) => (
                              <li key={`missing-${index}`}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {aiSuggestions.consistencyChecks?.length > 0 && (
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white">
                            Items to review
                          </h4>
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                            {aiSuggestions.consistencyChecks.map((item, index) => (
                              <li key={`check-${index}`}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                        These suggestions are generated from the information you provide, not an independent property inspection. Verify every detail before submitting.
                      </p>
                    </div>
                  )}
                </div>

              </section>
            )}

            {/* STEP 2 */}
            {currentStep === 2 && (
              <>
                <section className={cardClass}>
                  <h2 className={headingClass}>Property Details</h2>
                  <p className={descriptionClass}>
                    Provide accurate information about the property.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <FormInput
                      label="Price (₦)"
                      placeholder="e.g. 5,000,000"
                      value={formData.price}
                      onChange={(value) => updateField("price", value)}
                    />
                    <FormInput
                      label="Price Period"
                      placeholder="e.g. Per year"
                      value={formData.pricePeriod}
                      onChange={(value) => updateField("pricePeriod", value)}
                    />
                    {formData.listingType === "sale" && (
                      <div className="sm:col-span-2 space-y-4">
                        {/* Price Negotiable */}
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#0b1929]">
                          <input
                            type="checkbox"
                            checked={formData.priceNegotiable}
                            onChange={(event) => {
                              const checked = event.target.checked;

                              setFormData((current) => ({
                                ...current,
                                priceNegotiable: checked,
                                isQuickSale: checked ? current.isQuickSale : false,
                              }));
                            }}
                            className="mt-1 h-5 w-5 accent-[#C9A227]"
                          />

                          <span>
                            <span className="block text-sm font-black text-slate-800 dark:text-gray-100">
                              Price is negotiable
                            </span>
                            <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-gray-400">
                              Allow interested buyers to make offers below or around your asking price.
                            </span>
                          </span>
                        </label>

                        {/* Quick Sale */}
                        {formData.priceNegotiable && (
                          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#C9A227]/50 bg-[#FBF7E8] p-4 dark:border-[#C9A227]/30 dark:bg-[#C9A227]/10">
                            <input
                              type="checkbox"
                              checked={formData.isQuickSale}
                              onChange={(event) =>
                                updateField("isQuickSale", event.target.checked)
                              }
                              className="mt-1 h-5 w-5 accent-[#C9A227]"
                            />

                            <span>
                              <span className="flex flex-wrap items-center gap-2 text-sm font-black text-[#A88416] dark:text-[#D4AF37]">
                                <Sparkles size={16} />
                                Mark as Quick Sale
                              </span>
                              <span className="mt-1 block text-sm leading-5 text-slate-600 dark:text-gray-400">
                                Highlight this property as a Quick Sale and let buyers submit offers.
                              </span>
                            </span>
                          </label>
                        )}
                      </div>
                    )}
                    <FormInput
                      label="Bedrooms"
                      placeholder="e.g. 4"
                      value={formData.bedrooms}
                      onChange={(value) => updateField("bedrooms", value)}
                    />
                    <FormInput
                      label="Bathrooms"
                      placeholder="e.g. 5"
                      value={formData.bathrooms}
                      onChange={(value) => updateField("bathrooms", value)}
                    />
                    <FormInput
                      label="Toilets"
                      placeholder="e.g. 6"
                      value={formData.toilets}
                      onChange={(value) => updateField("toilets", value)}
                    />
                    <FormInput
                      label="Parking Spaces"
                      placeholder="e.g. 3"
                      value={formData.parkingSpaces}
                      onChange={(value) => updateField("parkingSpaces", value)}
                    />
                    <FormInput
                      label="Property Size"
                      placeholder="e.g. 450"
                      value={formData.propertySize}
                      onChange={(value) => updateField("propertySize", value)}
                    />
                    <FormInput
                      label="Year Built"
                      placeholder="e.g. 2024"
                      value={formData.yearBuilt}
                      onChange={(value) => updateField("yearBuilt", value)}
                    />
                    <div>
                      <label className={labelClass}>
                        Property Condition <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.propertyCondition}
                        onChange={(event) =>
                          updateField("propertyCondition", event.target.value)
                        }
                        className={inputClass}
                        required
                      >
                        <option value="">Select property condition</option>
                        <option value="NEW">New Property</option>
                        <option value="OLD">Old Property</option>
                      </select>
                      <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">
                        New means newly built or never occupied. Old means previously occupied or an existing building.
                      </p>
                    </div>
                  </div>
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Amenities</h2>
                  <p className={descriptionClass}>
                    Select the amenities available at the property.
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {amenities.map((amenity) => {
                      const selected = selectedAmenities.includes(amenity);

                      return (
                        <button
                          key={amenity}
                          type="button"
                          onClick={() => toggleAmenity(amenity)}
                          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold transition sm:text-base ${selected
                            ? "border-[#C9A227] bg-[#FBF7E8] text-[#A88416]"
                            : `${inactiveButtonClass} hover:bg-[#FBF7E8]`
                            }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${selected
                              ? "border-[#01163f] bg-[#01163f] text-white"
                              : "border-slate-300 dark:border-gray-600"
                              }`}
                          >
                            {selected && <Check size={13} />}
                          </span>
                          {amenity}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {/* STEP 3 */}
            {currentStep === 3 && (
              <>
                <section className={cardClass}>
                  <h2 className={headingClass}>Property Location</h2>
                  <p className={descriptionClass}>
                    Help potential buyers and tenants find your property.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <FormInput
                      label="State"
                      placeholder="e.g. Lagos"
                      value={formData.state}
                      onChange={(value) => updateField("state", value)}
                    />
                    <FormInput
                      label="City"
                      placeholder="e.g. Lagos"
                      value={formData.city}
                      onChange={(value) => updateField("city", value)}
                    />
                    <FormInput
                      label="Area / Neighborhood"
                      placeholder="e.g. Lekki Phase 1"
                      value={formData.area}
                      onChange={(value) => updateField("area", value)}
                    />
                    <FormInput
                      label="Postal Code"
                      placeholder="Optional"
                      value={formData.postalCode}
                      onChange={(value) => updateField("postalCode", value)}
                    />
                  </div>

                  <div className="mt-5">
                    <FormInput
                      label="Property Address"
                      placeholder="Enter full property address"
                      value={formData.address}
                      onChange={(value) => updateField("address", value)}
                    />
                  </div>

                  <div className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl border border-dashed border-[#C9A227] bg-[#FBF7E8] py-8 text-sm font-bold text-[#A88416] sm:py-10 sm:text-base">
                    <MapPin size={20} />
                    Map selection can be connected here
                  </div>
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Property Photos</h2>
                  <p className={descriptionClass}>
                    Upload clear photos. The first image will be the cover.
                  </p>

                  <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-12 transition hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-white/10 dark:bg-[#0b1929]">
                    <ImagePlus size={34} className="text-[#C9A227]" />
                    <p className="mt-3 text-sm font-bold text-slate-700 dark:text-gray-200 sm:text-base">
                      Click to upload photos
                    </p>
                    <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                      PNG, JPG up to 10MB each · Maximum 20 photos
                    </p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>

                  {images.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {images.map((image, index) => (
                        <div
                          key={`${image.url}-${index}`}
                          className="group relative aspect-square overflow-hidden rounded-xl"
                        >
                          <img
                            src={image.url}
                            alt={`Property ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {index === 0 && (
                            <span className="absolute left-2 top-2 rounded-md bg-[#01163f] px-2 py-1 text-[9px] font-black text-white">
                              COVER
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            aria-label="Remove image"
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Property Video</h2>
                  <p className={descriptionClass}>
                    Optional. Add a video tour of up to 100MB.
                  </p>

                  <label className="mt-5 flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 py-8 text-sm font-bold text-slate-500 transition hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-white/10 dark:text-gray-400 sm:text-base">
                    <Video size={20} />
                    <span className="max-w-[80%] truncate">
                      {videoFile?.name || "Upload property video"}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={handleVideoUpload}
                    />
                  </label>
                  {videoFile && (
                    <button
                      type="button"
                      onClick={() => setVideoFile(null)}
                      className="mt-3 text-sm font-bold text-red-600"
                    >
                      Remove video
                    </button>
                  )}
                </section>
              </>
            )}

            {/* STEP 4: PREVIEW */}
            {currentStep === 4 && (
              <>
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
                  <div className="relative h-[300px] overflow-hidden sm:h-[430px] lg:h-[560px]">
                    {images.length > 0 ? (
                      <img
                        src={images[0].url}
                        alt={formData.title || "Property preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center bg-slate-100 text-slate-400 dark:bg-[#0b1929]">
                        <ImagePlus size={44} />
                        <p className="mt-3 text-sm font-bold">
                          No property image uploaded
                        </p>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />

                    <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-6 sm:top-6">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] px-3 py-1.5 text-xs font-black text-[#01163f] sm:text-sm">
                        <Sparkles size={14} />
                        New Listing
                      </span>
                      <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-black text-[#01163f] sm:text-sm">
                        {listingLabel}
                      </span>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
                      {locationText && (
                        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-white sm:text-base">
                          <MapPin size={17} />
                          {locationText}
                        </div>
                      )}
                      <h2 className="max-w-5xl text-2xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                        {formData.title || "Your Property Title"}
                      </h2>
                    </div>
                  </div>

                  {images.length > 1 && (
                    <div className="flex gap-3 overflow-x-auto border-t border-slate-200 p-3 dark:border-white/10 sm:p-4">
                      {images.map((image, index) => (
                        <div
                          key={`${image.url}-${index}`}
                          className="h-20 w-28 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-36"
                        >
                          <img
                            src={image.url}
                            alt={`Property ${index + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={cardClass}>
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <span className="inline-flex rounded-full bg-[#01163f]/5 px-3 py-1 text-xs font-bold text-[#01163f] dark:bg-white/10 dark:text-gray-200 sm:text-sm">
                        {listingLabel}
                      </span>
                      <div className="mt-3 text-3xl font-black tracking-tight text-[#01163f] dark:text-gray-100 sm:text-4xl lg:text-5xl">
                        {formattedPrice}
                      </div>
                      {pricePeriodLabel && (
                        <p className="mt-1 text-sm text-slate-500 dark:text-gray-400 sm:text-base">
                          per {pricePeriodLabel}
                        </p>
                      )}
                    </div>

                    {formData.priceNegotiable && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:text-emerald-300">
                          Price Negotiable
                        </span>

                        {formData.isQuickSale && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF7E8] px-3 py-1.5 text-xs font-black text-[#A88416] dark:bg-[#C9A227]/15 dark:text-[#D4AF37]">
                            <Sparkles size={13} />
                            Quick Sale
                          </span>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <InfoPill
                        icon={<BedDouble size={18} />}
                        label="Bedrooms"
                        value={formData.bedrooms || "-"}
                      />
                      <InfoPill
                        icon={<Bath size={18} />}
                        label="Bathrooms"
                        value={formData.bathrooms || "-"}
                      />
                      <InfoPill
                        icon={<Maximize size={18} />}
                        label="Size"
                        value={formData.propertySize || "-"}
                      />
                      <InfoPill
                        icon={<Calendar size={18} />}
                        label="Built"
                        value={formData.yearBuilt || "-"}
                      />
                    </div>
                  </div>
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Property Overview</h2>
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    <PropertyDetail icon={<BedDouble size={19} />} label="Bedrooms" value={formData.bedrooms || "-"} />
                    <PropertyDetail icon={<Bath size={19} />} label="Bathrooms" value={formData.bathrooms || "-"} />
                    <PropertyDetail icon={<Maximize size={19} />} label="Property Size" value={formData.propertySize || "-"} />
                    <PropertyDetail icon={<Calendar size={19} />} label="Year Built" value={formData.yearBuilt || "-"} />
                    <PropertyDetail icon={<Sparkles size={19} />} label="Property Type" value={formData.propertyType || "-"} />
                    <PropertyDetail icon={<MapPin size={19} />} label="Location" value={locationText || "-"} />
                    <PropertyDetail icon={<ShieldCheck size={19} />} label="Parking" value={formData.parkingSpaces || "-"} />
                    <PropertyDetail icon={<Check size={19} />} label="Toilets" value={formData.toilets || "-"} />
                  </div>
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>About this property</h2>
                  <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-gray-300 sm:text-base lg:text-lg">
                    {formData.description ||
                      "No property description has been provided yet."}
                  </p>
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Amenities & Features</h2>
                  {selectedAmenities.length > 0 ? (
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {selectedAmenities.map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-[#0b1929]"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300">
                            <Check size={16} />
                          </span>
                          <span className="text-sm font-semibold text-slate-700 dark:text-gray-200 sm:text-base">
                            {amenity}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500 dark:text-gray-400">
                      No amenities selected.
                    </p>
                  )}
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Location</h2>
                  <div className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0b1929]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#01163f] text-white">
                      <MapPin size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#01163f] dark:text-gray-100 sm:text-base">
                        {locationText || "Location not provided"}
                      </p>
                      {formData.address && (
                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-gray-400 sm:text-sm">
                          {formData.address}
                        </p>
                      )}
                      {formData.postalCode && (
                        <p className="mt-1 text-xs text-slate-400">
                          Postal code: {formData.postalCode}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {videoFile && (
                  <section className={cardClass}>
                    <h2 className={headingClass}>Property Video</h2>
                    <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0b1929]">
                      <Video size={19} />
                      <p className="truncate text-sm font-bold">
                        {videoFile.name}
                      </p>
                    </div>
                  </section>
                )}

                <section className="rounded-2xl border border-amber-100 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-950/30 sm:p-6">
                  <div className="flex gap-4">
                    <ShieldCheck
                      size={23}
                      className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                    />
                    <div>
                      <h2 className="font-black text-[#01163f] dark:text-amber-100 sm:text-lg">
                        Verification
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-300 sm:text-base">
                        Your listing will be reviewed before publication.
                        This helps maintain trusted property listings.
                      </p>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* Navigation and submit */}
            <div className="flex items-center justify-between gap-3 pt-1">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={previousStep}
                  disabled={submitting}
                  className={`flex items-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-bold transition disabled:opacity-50 sm:text-base ${inactiveButtonClass}`}
                >
                  <ArrowLeft size={17} />
                  Previous
                </button>
              ) : (
                <div />
              )}

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="flex items-center gap-2 rounded-xl bg-[#01163f] px-7 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#02235d] sm:text-base"
                >
                  Continue
                  <ArrowRight size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || Boolean(submitSuccess)}
                  className="flex items-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#A88416] disabled:cursor-not-allowed disabled:opacity-60 sm:px-7 sm:text-base"
                >
                  {submitting ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Submitting...
                    </>
                  ) : submitSuccess ? (
                    <>
                      <Check size={17} />
                      Submitted
                    </>
                  ) : (
                    <>
                      <Check size={17} />
                      Submit for Verification
                    </>
                  )}
                </button>
              )}
            </div>

            {submitError && (
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                {submitError}
              </p>
            )}
          </div>

          {/* SIDEBAR */}
          <aside className="hidden lg:block">
            <div className="sticky top-5 space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
                <h3 className="text-base font-black text-[#01163f] dark:text-gray-100 sm:text-lg">
                  Listing Tips
                </h3>
                <ul className="mt-5 space-y-4">
                  {[
                    "Use a clear property title.",
                    "Add accurate pricing.",
                    "Upload bright, high-quality photos.",
                    "Provide the exact location.",
                    "Include all important amenities.",
                  ].map((tip) => (
                    <li
                      key={tip}
                      className="flex gap-3 text-sm leading-5 text-slate-500 dark:text-gray-400 sm:text-base"
                    >
                      <Check
                        size={17}
                        className="mt-0.5 shrink-0 text-[#C9A227]"
                      />
                      {tip}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#01163f] text-white">
                    <Sparkles size={19} />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                      Your listing
                    </p>
                    <h3 className="text-base font-black text-[#01163f] dark:text-gray-100">
                      Live Preview
                    </h3>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  <PreviewRow label="Type" value={listingLabel} />
                  <PreviewRow label="Property" value={formData.title || "Not provided"} />
                  <PreviewRow label="Location" value={locationText || "Not provided"} />
                  <PreviewRow label="Amenities" value={`${selectedAmenities.length} selected`} />
                  <PreviewRow label="Photos" value={`${images.length} uploaded`} />
                </div>
              </section>

              <section className="rounded-2xl bg-[#01163f] p-5 sm:p-6">
                <h3 className="text-base font-black text-white sm:text-lg">
                  Build trust
                </h3>
                <p className="mt-3 text-sm leading-6 text-white/70 sm:text-base">
                  Verified properties get more visibility and help users make
                  decisions with confidence.
                </p>
                <div className="mt-5 flex items-center gap-2 text-sm font-bold text-[#C9A227]">
                  <Check size={17} />
                  Verification available
                </div>
              </section>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function FormInput({ label, placeholder, value, onChange }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );
}

function InfoPill({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#0b1929]">
      <div className="flex items-center gap-2 text-[#0d9488]">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400 sm:text-[11px]">
          {label}
        </span>
      </div>
      <p className="mt-1 text-sm font-black text-[#01163f] dark:text-gray-100 sm:text-base">
        {value}
      </p>
    </div>
  );
}

function PropertyDetail({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#0b1929]">
      <div className="text-[#0d9488]">{icon}</div>
      <p className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-gray-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-black text-[#01163f] dark:text-gray-100 sm:text-base">
        {value}
      </p>
    </div>
  );
}

function PreviewRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-4 dark:bg-[#0b1929]">
      <span className="text-sm text-slate-500 dark:text-gray-400">
        {label}
      </span>
      <span className="max-w-[60%] truncate text-right text-sm font-black text-[#01163f] dark:text-gray-100">
        {value}
      </span>
    </div>
  );
}

