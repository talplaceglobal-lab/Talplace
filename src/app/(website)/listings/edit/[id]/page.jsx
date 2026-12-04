
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Calendar,
  Check,
  ChevronDown,
  Eye,
  ImagePlus,
  Loader2,
  MapPin,
  Maximize,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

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
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6 lg:p-7";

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

const emptyForm = {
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
};

function getPropertyType(property) {
  const type = property.type || property.propertyType || "";
  const match = propertyTypes.find(
    (item) => item.toLowerCase() === String(type).toLowerCase()
  );

  return match || type;
}

function getAmenities(value) {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

function getPropertyImages(property) {
  const propertyImages = property.images || [];

  return propertyImages.map((image, index) => ({
    id: image.id,
    url: image.watermarkedUrl || image.url || image.secureUrl,
    position: image.position ?? index,
  })).filter((image) => image.id && image.url);
}

function getPropertyVideo(property) {
  const videos = property.videos || [];
  const video = Array.isArray(videos) ? videos[0] : videos;

  if (!video) return null;

  return {
    id: video.id,
    url: video.url || video.secureUrl,
    name: video.originalName || video.name || "Existing property video",
  };
}

function normalizeProperty(property) {
  return {
    listingType: property.listingType || "rent",
    title: property.title || "",
    propertyType: getPropertyType(property),
    description: property.description || "",
    price: property.price != null ? String(property.price) : "",
    pricePeriod: property.pricePeriod || "",
    bedrooms: property.bedrooms != null ? String(property.bedrooms) : "",
    priceNegotiable: Boolean(property.priceNegotiable),
    isQuickSale: Boolean(property.isQuickSale),
    bathrooms: property.bathrooms != null ? String(property.bathrooms) : "",
    toilets: property.toilets != null ? String(property.toilets) : "",
    parkingSpaces:
      property.parkingSpaces != null ? String(property.parkingSpaces) : "",
    propertySize:
      property.propertySize != null
        ? String(property.propertySize)
        : property.area != null
          ? String(property.area)
          : "",
    yearBuilt: property.yearBuilt != null ? String(property.yearBuilt) : "",
    propertyCondition: property.propertyCondition || "",
    state: property.state || "",
    city: property.city || "",
    area: property.areaName || property.neighborhood || "",
    postalCode: property.postalCode || "",
    address: property.address || "",
  };
}

export default function EditListingPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = params?.id;

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState(emptyForm);
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [existingVideo, setExistingVideo] = useState(null);
  const [newVideo, setNewVideo] = useState(null);
  const [removeExistingVideo, setRemoveExistingVideo] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [propertyStatus, setPropertyStatus] = useState("");

  const [openingMedia, setOpeningMedia] = useState("");
  const [mediaOpenError, setMediaOpenError] = useState("");

  useEffect(() => {
    if (!propertyId) return;

    let cancelled = false;

    const loadProperty = async () => {
      try {
        setLoading(true);
        setSubmitError("");

        const requestUrl = `${API_URL}/api/properties/${propertyId}/edit`;

        console.log("EDIT PROPERTY REQUEST:", requestUrl);

        const response = await fetch(requestUrl, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const rawResponse = await response.text();

        let result = {};

        try {
          result = rawResponse ? JSON.parse(rawResponse) : {};
        } catch {
          console.error("Backend returned a non-JSON response:", rawResponse);
          throw new Error(`Invalid server response (HTTP ${response.status}).`);
        }

        console.log("EDIT PROPERTY API RESPONSE:", {
          status: response.status,
          ok: response.ok,
          result,
        });

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
            `Unable to load property. Server returned HTTP ${response.status}.`
          );
        }

        const property =
          result.property ||
          result.data?.property ||
          result.data;

        if (!property) {
          throw new Error("Property details were not returned by the server.");
        }

        // Keep your existing code that populates the form below.
        setFormData(normalizeProperty(property));
        setSelectedAmenities(getAmenities(property.amenities));
        setExistingImages(getPropertyImages(property));
        setExistingVideo(getPropertyVideo(property));
        setPropertyStatus(property.status || "");

      } catch (error) {
        console.error("LOAD PROPERTY ERROR:", error);
        setSubmitError(error.message);
      } finally {
        setLoading(false);
      }
    };

    loadProperty();

    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  useEffect(() => {
    return () => {
      newImages.forEach((image) => {
        if (image.url) URL.revokeObjectURL(image.url);
      });
    };
  }, [newImages]);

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

  const removeExistingImage = (imageId) => {
    setExistingImages((current) =>
      current.filter((image) => image.id !== imageId)
    );
    setSubmitError("");
  };



  const handleViewOriginal = (mediaType, mediaId) => {
    if (!propertyId || !mediaId) {
      setMediaOpenError("Unable to identify this media file.");
      return;
    }

    setMediaOpenError("");
    const mediaKey = `${mediaType}-${mediaId}`;

    const url =
      `${API_URL}/api/marketing-media/` +
      `${encodeURIComponent(propertyId)}/` +
      `${mediaType}/` +
      `${encodeURIComponent(mediaId)}`;

    // Open synchronously inside the click handler so the browser
    // does not treat it as an unsolicited popup.
    window.open(url, "_blank", "noopener,noreferrer");

    setOpeningMedia(mediaKey);

    window.setTimeout(() => {
      setOpeningMedia((current) =>
        current === mediaKey ? "" : current
      );
    }, 1500);
  };



  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files || []);
    const totalImages = existingImages.length + newImages.length;
    const remainingSlots = 20 - totalImages;

    if (remainingSlots <= 0) {
      setSubmitError("You can have a maximum of 20 photos.");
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

    setNewImages((current) => [...current, ...validFiles]);
    event.target.value = "";
  };

  const removeNewImage = (index) => {
    setNewImages((current) => {
      const image = current[index];

      if (image?.url) URL.revokeObjectURL(image.url);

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

    setNewVideo(file);
    setRemoveExistingVideo(false);
    setSubmitError("");
    event.target.value = "";
  };

  const removeVideo = () => {
    setNewVideo(null);
    setExistingVideo(null);
    setRemoveExistingVideo(true);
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
      const price = Number(String(formData.price).replace(/,/g, ""));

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
        setSubmitError("Enter the property state, city, and full address.");
        return;
      }

      if (existingImages.length + newImages.length === 0) {
        setSubmitError("Keep or upload at least one property photo.");
        return;
      }
    }

    setCurrentStep((step) => Math.min(step + 1, 4));
  };

  const previousStep = () => {
    setSubmitError("");
    setCurrentStep((step) => Math.max(step - 1, 1));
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

    if (existingImages.length + newImages.length === 0) {
      setSubmitError("Please keep or upload at least one property photo.");
      setCurrentStep(3);
      return;
    }

    const numericPrice = Number(String(formData.price).replace(/,/g, ""));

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
      body.append(key, value ?? "");
    });

    body.append("amenities", JSON.stringify(selectedAmenities));

    body.append(
      "keepImageIds",
      JSON.stringify(existingImages.map((image) => image.id))
    );

    body.append("removeVideo", String(removeExistingVideo));

    newImages.forEach(({ file }) => {
      body.append("images", file);
    });

    if (newVideo) {
      body.append("video", newVideo);
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/properties/${propertyId}`,
        {
          method: "PUT",
          credentials: "include",
          body,
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update your property listing."
        );
      }

      setSubmitSuccess("Your property listing has been updated successfully.");

      window.scrollTo({ top: 0, behavior: "smooth" });

      setTimeout(() => {
        router.push("/my-listings");
        router.refresh();
      }, 1200);
    } catch (error) {
      setSubmitError(
        error.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const allImages = useMemo(
    () => [
      ...existingImages.map((image) => ({
        ...image,
        isExisting: true,
      })),
      ...newImages.map((image) => ({
        ...image,
        isExisting: false,
      })),
    ],
    [existingImages, newImages]
  );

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

    const numericPrice = Number(
      String(formData.price).replace(/[^0-9.]/g, "")
    );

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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8fa] dark:bg-[#071321]">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-[#C9A227]" size={38} />
          <p className="mt-4 text-sm font-bold text-slate-600 dark:text-gray-300">
            Loading property details...
          </p>
        </div>
      </main>
    );
  }

  if (submitError && !formData.title && !formData.description) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f8fa] px-4 dark:bg-[#071321]">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm dark:border-white/10 dark:bg-[#102033]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/30">
            <X size={25} />
          </div>
          <h1 className="mt-4 text-xl font-black text-[#01163f] dark:text-white">
            Unable to load property
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-gray-400">
            {submitError}
          </p>
          <Link
            href="/my-listings"
            className="mt-6 inline-flex rounded-xl bg-[#01163f] px-6 py-3 text-sm font-bold text-white"
          >
            Back to My Listings
          </Link>
        </div>
      </main>
    );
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

      <div className="mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-5 sm:py-8 lg:px-7 lg:py-10 xl:px-10">
        <div className="mb-7">
          <Link
            href="/my-listings"
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-[#A88416] dark:text-gray-400 sm:text-base"
          >
            <ArrowLeft size={17} />
            Back to My Listings
          </Link>

          <h1 className="text-3xl font-black tracking-tight text-[#01163f] dark:text-gray-100 sm:text-4xl lg:text-5xl">
            Edit Property Listing
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-gray-400 sm:text-base lg:text-lg">
            Update your property information, photos, pricing and location.
          </p>

          {propertyStatus && (
            <p className="mt-3 text-xs font-bold text-slate-500 dark:text-gray-400">
              Current status: {propertyStatus.replace(/_/g, " ")}
            </p>
          )}
        </div>

        {submitSuccess && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            {submitSuccess}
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
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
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
                      {currentStep > stepNumber ? <Check size={18} /> : number}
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
                  Update the basic information about your property.
                </p>

                <label className={labelClass}>What are you listing for?</label>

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
                          isQuickSale:
                            value === "sale" ? current.isQuickSale : false,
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
                    placeholder="Describe the property, its features and surroundings..."
                    className={`${inputClass} resize-none leading-6`}
                  />
                </div>
              </section>
            )}

            {/* STEP 2 */}
            {currentStep === 2 && (
              <>
                <section className={cardClass}>
                  <h2 className={headingClass}>Property Details</h2>
                  <p className={descriptionClass}>
                    Update the price and property specifications.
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
                      <div className="space-y-4 sm:col-span-2">
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#0b1929]">
                          <input
                            type="checkbox"
                            checked={formData.priceNegotiable}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setFormData((current) => ({
                                ...current,
                                priceNegotiable: checked,
                                isQuickSale: checked
                                  ? current.isQuickSale
                                  : false,
                              }));
                            }}
                            className="mt-1 h-5 w-5 accent-[#C9A227]"
                          />
                          <span>
                            <span className="block text-sm font-black text-slate-800 dark:text-gray-100">
                              Price is negotiable
                            </span>
                            <span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-gray-400">
                              Allow interested buyers to make offers.
                            </span>
                          </span>
                        </label>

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
                              <span className="flex items-center gap-2 text-sm font-black text-[#A88416] dark:text-[#D4AF37]">
                                <Sparkles size={16} />
                                Mark as Quick Sale
                              </span>
                              <span className="mt-1 block text-sm leading-5 text-slate-600 dark:text-gray-400">
                                Highlight this property as a Quick Sale.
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
                    Update the location details of your property.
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
                    Your existing photos are shown below. The first photo will
                    be used as the cover.
                  </p>

                  <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 py-12 transition hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-white/10 dark:bg-[#0b1929]">
                    <ImagePlus size={34} className="text-[#C9A227]" />
                    <p className="mt-3 text-sm font-bold text-slate-700 dark:text-gray-200 sm:text-base">
                      Click to add more photos
                    </p>
                    <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                      PNG, JPG, WEBP up to 10MB each · Maximum 20 photos total
                    </p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>

                  {allImages.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {allImages.map((image, index) => (
                        <div
                          key={image.id || image.url}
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

                          <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-1 text-[9px] font-bold text-white">
                            {image.isExisting ? "EXISTING" : "NEW"}
                          </span>

                          <div className="absolute right-2 top-2 flex items-center gap-1.5">
                            {image.isExisting && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleViewOriginal("image", image.id)
                                }
                                disabled={openingMedia === `image-${image.id}`}
                                title="View original image"
                                aria-label="View original image"
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C9A227] text-[#01163f] shadow transition hover:bg-[#D4AF37] disabled:cursor-wait disabled:opacity-60"
                              >
                                {openingMedia === `image-${image.id}` ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Eye size={14} />
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                image.isExisting
                                  ? removeExistingImage(image.id)
                                  : removeNewImage(
                                    newImages.findIndex(
                                      (item) => item.url === image.url
                                    )
                                  )
                              }
                              aria-label="Remove image"
                              title="Remove image"
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-red-600"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={cardClass}>
                  <h2 className={headingClass}>Property Video</h2>
                  <p className={descriptionClass}>
                    Keep your current video or upload a replacement.
                  </p>

                  {existingVideo && !removeExistingVideo && !newVideo && (
                    <div className="mt-5 rounded-xl border border-slate-200 p-4 dark:border-white/10">
                      <div className="flex items-center gap-3">
                        <Video className="shrink-0 text-[#C9A227]" size={22} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-700 dark:text-gray-200">
                            Existing video
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-gray-400">
                            {existingVideo.name}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleViewOriginal("video", existingVideo.id)
                            }
                            disabled={openingMedia === `video-${existingVideo.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FBF7E8] px-3 py-2 text-xs font-bold text-[#A88416] transition hover:bg-[#F4EBCB] disabled:cursor-wait disabled:opacity-60 dark:bg-[#C9A227]/15 dark:text-[#D4AF37]"
                          >
                            {openingMedia === `video-${existingVideo.id}` ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Eye size={14} />
                            )}
                            View Original
                          </button>

                          <button
                            type="button"
                            onClick={removeVideo}
                            className="text-xs font-bold text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      {existingVideo.url && (
                        <video
                          src={existingVideo.url}
                          controls
                          className="mt-4 max-h-64 w-full rounded-lg bg-black"
                        />
                      )}
                    </div>
                  )}

                  <label className="mt-5 flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 py-8 text-sm font-bold text-slate-500 transition hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-white/10 dark:text-gray-400 sm:text-base">
                    <Video size={20} />
                    <span className="max-w-[80%] truncate">
                      {newVideo?.name || "Upload or replace property video"}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={handleVideoUpload}
                    />
                  </label>

                  {newVideo && (
                    <button
                      type="button"
                      onClick={() => setNewVideo(null)}
                      className="mt-3 text-sm font-bold text-red-600"
                    >
                      Cancel replacement
                    </button>
                  )}

                  {removeExistingVideo && !newVideo && (
                    <p className="mt-3 text-xs font-semibold text-amber-600">
                      The existing video will be removed when you save.
                    </p>
                  )}
                </section>
              </>
            )}

            {/* STEP 4: PREVIEW */}
            {currentStep === 4 && (
              <>
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
                  <div className="relative h-[300px] overflow-hidden sm:h-[430px] lg:h-[560px]">
                    {allImages.length > 0 ? (
                      <img
                        src={allImages[0].url}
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
                        Updated Listing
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

                  {allImages.length > 1 && (
                    <div className="flex gap-3 overflow-x-auto border-t border-slate-200 p-3 dark:border-white/10 sm:p-4">
                      {allImages.map((image, index) => (
                        <div
                          key={image.id || image.url}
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
                    {formData.description}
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
                      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-gray-400 sm:text-sm">
                        {formData.address}
                      </p>
                    </div>
                  </div>
                </section>

                {(existingVideo || newVideo) && !removeExistingVideo && (
                  <section className={cardClass}>
                    <h2 className={headingClass}>Property Video</h2>
                    <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0b1929]">
                      <Video size={19} />
                      <p className="truncate text-sm font-bold">
                        {newVideo?.name || existingVideo?.name}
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
                        Listing Review
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-gray-300 sm:text-base">
                        Saving your changes may return a published or rejected
                        listing to draft status for review.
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
                  className="flex items-center gap-2 rounded-xl bg-[#01163f] px-7 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[#02235d]"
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
                      <Loader2 size={17} className="animate-spin" />
                      Saving Changes...
                    </>
                  ) : submitSuccess ? (
                    <>
                      <Check size={17} />
                      Updated
                    </>
                  ) : (
                    <>
                      <Check size={17} />
                      Save Changes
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

          {mediaOpenError && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-500/20 dark:bg-red-950/30 dark:text-red-300"
            >
              {mediaOpenError}
            </div>
          )}

          {/* SIDEBAR */}
          <aside className="hidden lg:block">
            <div className="sticky top-5 space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
                <h3 className="text-base font-black text-[#01163f] dark:text-gray-100 sm:text-lg">
                  Editing Tips
                </h3>
                <ul className="mt-5 space-y-4">
                  {[
                    "Keep your property title clear.",
                    "Make sure the price is accurate.",
                    "Use bright, high-quality photos.",
                    "Provide the correct location.",
                    "Keep your amenities up to date.",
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
                  <PreviewRow
                    label="Property"
                    value={formData.title || "Not provided"}
                  />
                  <PreviewRow
                    label="Location"
                    value={locationText || "Not provided"}
                  />
                  <PreviewRow
                    label="Amenities"
                    value={`${selectedAmenities.length} selected`}
                  />
                  <PreviewRow
                    label="Photos"
                    value={`${allImages.length} photos`}
                  />
                </div>
              </section>

              <section className="rounded-2xl bg-[#01163f] p-5 sm:p-6">
                <h3 className="text-base font-black text-white sm:text-lg">
                  Build trust
                </h3>
                <p className="mt-3 text-sm leading-6 text-white/70 sm:text-base">
                  Keep your property information accurate so buyers and
                  tenants can make informed decisions.
                </p>
                <div className="mt-5 flex items-center gap-2 text-sm font-bold text-[#C9A227]">
                  <Check size={17} />
                  Keep your listing updated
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
