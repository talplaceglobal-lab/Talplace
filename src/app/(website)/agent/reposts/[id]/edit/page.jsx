"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import {
    ArrowLeft,
    Download,
    ImagePlus,
    Loader2,
    Save,
    Send,
    ShieldCheck,
    Trash2,
    Upload,
    Video,
    X,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const PROPERTY_TYPES = [
    "HOUSE",
    "APARTMENT",
    "DUPLEX",
    "LAND",
    "COMMERCIAL",
    "OFFICE",
    "SHOP",
    "WAREHOUSE",
    "OTHER",
];

const LISTING_TYPES = ["SALE", "RENT", "SHORTLET"];

const EMPTY_FORM = {
    title: "",
    description: "",
    type: "HOUSE",
    listingType: "SALE",
    price: "",
    currency: "NGN",
    address: "",
    city: "",
    state: "",
    country: "Nigeria",
    bedrooms: "",
    bathrooms: "",
    toilets: "",
    parkingSpaces: "",
    area: "",
    areaUnit: "sqm",
    furnished: false,
    pricePeriod: "",
    yearBuilt: "",
    amenities: [],
    priceNegotiable: false,
    isQuickSale: false,
};

async function apiRequest(path, options = {}) {
    const isFormData =
        typeof FormData !== "undefined" && options.body instanceof FormData;

    const response = await fetch(`${API_URL}${path}`, {
        credentials: "include",
        cache: "no-store",
        ...options,
        headers: {
            Accept: "application/json",
            ...(!isFormData && options.body
                ? { "Content-Type": "application/json" }
                : {}),
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message || `Request failed with status ${response.status}.`
        );
    }

    return data;
}

function formatStatus(status) {
    return String(status || "DRAFT")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getMediaType(media) {
    return String(media?.mediaType || media?.type || "").toUpperCase();
}

function getOriginalMedia(property) {
    const images = (property?.images || []).map((media) => ({
        ...media,
        mediaType: "IMAGE",
    }));

    const videos = (property?.videos || []).map((media) => ({
        ...media,
        mediaType: "VIDEO",
    }));

    return [...images, ...videos];
}

function formatPreviewPrice(price, currency = "NGN", period = "") {
    if (price === "" || price === null || price === undefined) {
        return "Price not set";
    }

    const amount = Number(price);
    if (!Number.isFinite(amount)) return "Price not set";

    const formatted = new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: currency || "NGN",
        maximumFractionDigits: 0,
    }).format(amount);

    return `${formatted}${period ? ` / ${period}` : ""}`;
}

function Field({ label, children, className = "" }) {
    return (
        <label className={`block ${className}`}>
            <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                {label}
            </span>
            {children}
        </label>
    );
}

const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-[#101c2d] dark:text-white";

const checkboxClass =
    "h-4 w-4 rounded border-slate-300 text-[#034361] focus:ring-[#034361]";

export default function AgentRepostEditorPage() {
    const params = useParams();
    const router = useRouter();
    const repostId = params?.id;

    const [form, setForm] = useState(EMPTY_FORM);
    const [repost, setRepost] = useState(null);
    const [repostMedia, setRepostMedia] = useState([]);
    const [originalProperty, setOriginalProperty] = useState(null);
    const [originalMedia, setOriginalMedia] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [deletingMedia, setDeletingMedia] = useState({});
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [selectedImages, setSelectedImages] = useState([]);
    const [selectedVideo, setSelectedVideo] = useState(null);

    const isEditable =

        repost?.status === "DRAFT" || repost?.status === "REJECTED";


    const previewImage = repostMedia.find(

        (media) => getMediaType(media) === "IMAGE" && media.url

    );


    const previewPrice = formatPreviewPrice(

        form.price,

        form.currency,

        form.pricePeriod

    );


    const previewLocation = [

        form.city,

        form.state,

        form.country,

    ].filter(Boolean).join(", ");

    const loadPage = useCallback(async () => {
        if (!repostId) return;

        setLoading(true);
        setError("");

        try {
            const repostData = await apiRequest(
                `/api/agent-reposts/${encodeURIComponent(repostId)}`
            );

            const currentRepost = repostData.repost;

            if (!currentRepost) {
                throw new Error("The repost could not be found.");
            }

            setRepost(currentRepost);
            setRepostMedia(repostData.media || currentRepost.media || []);

            setForm({
                ...EMPTY_FORM,
                ...currentRepost,
                price: currentRepost.price ?? "",
                bedrooms: currentRepost.bedrooms ?? "",
                bathrooms: currentRepost.bathrooms ?? "",
                toilets: currentRepost.toilets ?? "",
                parkingSpaces: currentRepost.parkingSpaces ?? "",
                area: currentRepost.area ?? "",
                yearBuilt: currentRepost.yearBuilt ?? "",
                amenities: Array.isArray(currentRepost.amenities)
                    ? currentRepost.amenities
                    : [],
            });

            if (currentRepost.propertyId) {
                const sourceData = await apiRequest(
                    `/api/agent-reposts/authorized/${encodeURIComponent(
                        currentRepost.propertyId
                    )}`
                );

                const sourceProperty = sourceData.property;

                setOriginalProperty(sourceProperty || null);
                setOriginalMedia(getOriginalMedia(sourceProperty));
            }
        } catch (err) {
            setError(err.message || "Unable to load the repost editor.");
        } finally {
            setLoading(false);
        }
    }, [repostId]);

    useEffect(() => {
        const frame = window.requestAnimationFrame(() => {
            void loadPage();
        });

        return () => window.cancelAnimationFrame(frame);
    }, [loadPage]);

    const updateField = (name, value) => {
        setForm((current) => ({
            ...current,
            [name]: value,
        }));
    };

    const toggleAmenity = (amenity) => {
        setForm((current) => ({
            ...current,
            amenities: current.amenities.includes(amenity)
                ? current.amenities.filter((item) => item !== amenity)
                : [...current.amenities, amenity],
        }));
    };

    const saveRepost = async () => {
        if (!repostId || !isEditable) return;

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const payload = {
                ...form,
                price: Number(form.price),
                bedrooms: form.bedrooms === "" ? null : Number(form.bedrooms),
                bathrooms: form.bathrooms === "" ? null : Number(form.bathrooms),
                toilets: form.toilets === "" ? null : Number(form.toilets),
                parkingSpaces:
                    form.parkingSpaces === "" ? null : Number(form.parkingSpaces),
                area: form.area === "" ? null : Number(form.area),
                yearBuilt: form.yearBuilt === "" ? null : Number(form.yearBuilt),
            };

            const data = await apiRequest(
                `/api/agent-reposts/${encodeURIComponent(repostId)}`,
                {
                    method: "PUT",
                    body: JSON.stringify(payload),
                }
            );

            if (data.repost) {
                setRepost(data.repost);
                setForm((current) => ({
                    ...current,
                    ...data.repost,
                    price: data.repost.price ?? current.price,
                }));
            }

            setMessage("Your repost details have been saved.");
            return true;
        } catch (err) {
            setError(err.message || "Unable to save your repost.");
            return false;
        } finally {
            setSaving(false);
        }
    };

    const uploadMedia = async () => {
        if (!repostId || !isEditable) return;

        if (!selectedImages.length && !selectedVideo) {
            setError("Choose at least one image or video to upload.");
            return;
        }

        setUploading(true);
        setError("");
        setMessage("");

        try {
            const body = new FormData();

            selectedImages.forEach((file) => {
                body.append("images", file);
            });

            if (selectedVideo) {
                body.append("video", selectedVideo);
            }

            await apiRequest(
                `/api/agent-reposts/${encodeURIComponent(repostId)}/media`,
                {
                    method: "POST",
                    body,
                }
            );

            setSelectedImages([]);
            setSelectedVideo(null);

            const imageInput = document.getElementById("repost-images");
            const videoInput = document.getElementById("repost-video");

            if (imageInput) imageInput.value = "";
            if (videoInput) videoInput.value = "";

            await loadPage();
            setMessage("Your repost media has been uploaded.");
        } catch (err) {
            setError(err.message || "Unable to upload repost media.");
        } finally {
            setUploading(false);
        }
    };

    const deleteRepostMedia = async (mediaId) => {
        if (!window.confirm("Remove this media from your repost?")) return;

        setDeletingMedia((current) => ({
            ...current,
            [mediaId]: true,
        }));

        setError("");
        setMessage("");

        try {
            await apiRequest(
                `/api/agent-reposts/${encodeURIComponent(
                    repostId
                )}/media/${encodeURIComponent(mediaId)}`,
                { method: "DELETE" }
            );

            setRepostMedia((current) =>
                current.filter((media) => media.id !== mediaId)
            );

            setMessage("Media removed from your repost.");
        } catch (err) {
            setError(err.message || "Unable to remove this media.");
        } finally {
            setDeletingMedia((current) => ({
                ...current,
                [mediaId]: false,
            }));
        }
    };

    const downloadOriginal = (media) => {
        if (!repost?.propertyId || !media?.id) return;

        const type = getMediaType(media) === "VIDEO" ? "video" : "image";

        const url =
            `${API_URL}/api/marketing-media/` +
            `${encodeURIComponent(repost.propertyId)}/` +
            `${type}/` +
            `${encodeURIComponent(media.id)}`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    const downloadRepostMedia = (media) => {
        if (!media?.id) return;

        const url =
            `${API_URL}/api/agent-reposts/` +
            `${encodeURIComponent(repostId)}/media/` +
            `${encodeURIComponent(media.id)}/download`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    const submitForReview = async () => {
        if (!isEditable) return;

        setError("");
        setMessage("");

        const saved = await saveRepost();

        if (!saved) return;

        setSubmitting(true);

        try {
            await apiRequest(
                `/api/agent-reposts/${encodeURIComponent(repostId)}/submit`,
                { method: "POST" }
            );

            setMessage("Your repost has been submitted for admin review.");
            await loadPage();
        } catch (err) {
            setError(err.message || "Unable to submit your repost.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#034361]" />
            </div>
        );
    }

    if (!repost) {
        return (
            <main className="mx-auto max-w-4xl px-4 py-12">
                <p className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    {error || "This repost could not be loaded."}
                </p>
                <button
                    type="button"
                    onClick={() => router.push("/account")}
                    className="mt-5 inline-flex items-center gap-2 font-semibold text-[#034361] dark:text-[#d4af37]"
                >
                    <ArrowLeft size={18} />
                    Back to account
                </button>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-8 dark:bg-[#081321]">
            <div className="mx-auto max-w-6xl">
                <button
                    type="button"
                    onClick={() => router.push("/account")}
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#034361] hover:underline dark:text-[#d4af37]"
                >
                    <ArrowLeft size={18} />
                    Back to account
                </button>

                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wider text-[#c9a227]">
                            Agent marketing repost
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                            Edit your property repost
                        </h1>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                            Prepare your own marketing version of the owner&apos;s property.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
    <span className="inline-flex w-fit items-center rounded-full border border-[#c9a227]/40 bg-[#c9a227]/10 px-4 py-2 text-sm font-bold text-[#8a6810] dark:text-[#e6c65c]">
        {formatStatus(repost.status)}
    </span>

    {isEditable && (
        <button
            type="button"
            onClick={saveRepost}
            disabled={saving || uploading || submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#02516f] disabled:cursor-not-allowed disabled:opacity-60"
        >
            {saving ? (
                <Loader2 size={17} className="animate-spin" />
            ) : (
                <Save size={17} />
            )}
            {saving ? "Saving draft..." : "Save Draft"}
        </button>
    )}
</div>
                </div>

                {error && (
                    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                        {message}
                    </div>
                )}

                {!isEditable && (
                    <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                        This repost is currently <strong>{formatStatus(repost.status)}</strong>.
                        Editing and media changes are disabled while it is in this status.
                    </div>
                )}

                <div className="mb-7 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
                    <ShieldCheck className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <div>
                        <p className="font-bold text-emerald-900 dark:text-emerald-300">
                            Owner authorization verified
                        </p>
                        <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-400">
                            Your repost is separate from the owner&apos;s original listing.
                            Changes and uploaded media here do not replace the owner&apos;s
                            property details or original media.
                        </p>
                    </div>
                </div>

                <div className="grid gap-7 lg:grid-cols-[1fr_360px]">
                    <div className="space-y-7">
                        {/* Property details */}
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111e30] sm:p-7">
                            <h2 className="mb-6 text-lg font-bold text-slate-900 dark:text-white">
                                Repost details
                            </h2>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="Property title" className="sm:col-span-2">
                                    <input
                                        className={inputClass}
                                        value={form.title}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("title", event.target.value)
                                        }
                                        placeholder="Enter a clear property title"
                                    />
                                </Field>

                                <Field label="Description" className="sm:col-span-2">
                                    <textarea
                                        className={`${inputClass} min-h-36 resize-y`}
                                        value={form.description}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("description", event.target.value)
                                        }
                                        placeholder="Describe the property..."
                                    />
                                </Field>

                                <Field label="Property type">
                                    <select
                                        className={inputClass}
                                        value={form.type}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("type", event.target.value)
                                        }
                                    >
                                        {PROPERTY_TYPES.map((type) => (
                                            <option key={type} value={type}>
                                                {type.replaceAll("_", " ")}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                <Field label="Listing type">
                                    <select
                                        className={inputClass}
                                        value={form.listingType}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("listingType", event.target.value)
                                        }
                                    >
                                        {LISTING_TYPES.map((type) => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                <Field label="Price">
                                    <input
                                        type="number"
                                        min="1"
                                        className={inputClass}
                                        value={form.price}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("price", event.target.value)
                                        }
                                        placeholder="Enter price"
                                    />
                                </Field>

                                <Field label="Currency">
                                    <select
                                        className={inputClass}
                                        value={form.currency}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("currency", event.target.value)
                                        }
                                    >
                                        <option value="NGN">NGN â€” Nigerian Naira</option>
                                        <option value="USD">USD â€” US Dollar</option>
                                        <option value="GBP">GBP â€” British Pound</option>
                                        <option value="EUR">EUR â€” Euro</option>
                                    </select>
                                </Field>

                                <Field label="Address" className="sm:col-span-2">
                                    <input
                                        className={inputClass}
                                        value={form.address}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("address", event.target.value)
                                        }
                                        placeholder="Street address"
                                    />
                                </Field>

                                <Field label="City">
                                    <input
                                        className={inputClass}
                                        value={form.city}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("city", event.target.value)
                                        }
                                    />
                                </Field>

                                <Field label="State">
                                    <input
                                        className={inputClass}
                                        value={form.state}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("state", event.target.value)
                                        }
                                    />
                                </Field>

                                <Field label="Country">
                                    <input
                                        className={inputClass}
                                        value={form.country}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("country", event.target.value)
                                        }
                                    />
                                </Field>

                                <Field label="Area">
                                    <input
                                        type="number"
                                        min="0"
                                        className={inputClass}
                                        value={form.area}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("area", event.target.value)
                                        }
                                        placeholder="e.g. 450"
                                    />
                                </Field>

                                <Field label="Area unit">
                                    <select
                                        className={inputClass}
                                        value={form.areaUnit}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("areaUnit", event.target.value)
                                        }
                                    >
                                        <option value="sqm">Square metres (sqm)</option>
                                        <option value="sqft">Square feet (sqft)</option>
                                        <option value="acres">Acres</option>
                                        <option value="hectares">Hectares</option>
                                    </select>
                                </Field>

                                {[
                                    ["bedrooms", "Bedrooms"],
                                    ["bathrooms", "Bathrooms"],
                                    ["toilets", "Toilets"],
                                    ["parkingSpaces", "Parking spaces"],
                                    ["yearBuilt", "Year built"],
                                ].map(([name, label]) => (
                                    <Field key={name} label={label}>
                                        <input
                                            type="number"
                                            min="0"
                                            className={inputClass}
                                            value={form[name]}
                                            disabled={!isEditable}
                                            onChange={(event) =>
                                                updateField(name, event.target.value)
                                            }
                                        />
                                    </Field>
                                ))}

                                <Field label="Price period">
                                    <input
                                        className={inputClass}
                                        value={form.pricePeriod || ""}
                                        disabled={!isEditable}
                                        onChange={(event) =>
                                            updateField("pricePeriod", event.target.value)
                                        }
                                        placeholder="e.g. yearly, monthly"
                                    />
                                </Field>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-x-7 gap-y-4">
                                {[
                                    ["furnished", "Furnished"],
                                    ["priceNegotiable", "Price negotiable"],
                                    ["isQuickSale", "Quick sale"],
                                ].map(([name, label]) => (
                                    <label
                                        key={name}
                                        className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                                    >
                                        <input
                                            type="checkbox"
                                            className={checkboxClass}
                                            checked={Boolean(form[name])}
                                            disabled={!isEditable}
                                            onChange={(event) =>
                                                updateField(name, event.target.checked)
                                            }
                                        />
                                        {label}
                                    </label>
                                ))}
                            </div>

                            <div className="mt-7">
                                <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    Amenities
                                </p>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {[
                                        "Swimming Pool",
                                        "Gym",
                                        "Security",
                                        "24/7 Power",
                                        "Water Supply",
                                        "Air Conditioning",
                                        "Garden",
                                        "Balcony",
                                        "Elevator",
                                        "Boys Quarters",
                                        "Fitted Kitchen",
                                        "Parking",
                                    ].map((amenity) => (
                                        <label
                                            key={amenity}
                                            className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"
                                        >
                                            <input
                                                type="checkbox"
                                                className={checkboxClass}
                                                checked={form.amenities.includes(amenity)}
                                                disabled={!isEditable}
                                                onChange={() => toggleAmenity(amenity)}
                                            />
                                            {amenity}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {isEditable && (
                                <button
                                    type="button"
                                    onClick={saveRepost}
                                    disabled={saving}
                                    className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#034361] px-6 py-3 font-bold text-white transition hover:bg-[#02516f] disabled:opacity-60"
                                >
                                    {saving ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <Save size={18} />
                                    )}
                                    {saving ? "Saving..." : "Save repost details"}
                                </button>
                            )}
                        </section>

                        {/* Original owner media */}
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111e30] sm:p-7">
                            <div className="mb-2 flex items-center gap-2">
                                <ShieldCheck className="text-[#c9a227]" size={20} />
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                    Owner&apos;s original media
                                </h2>
                            </div>

                            <p className="mb-5 text-sm text-slate-600 dark:text-slate-400">
                                View and download the owner-authorized original, unwatermarked files. These downloads do not modify the owner&apos;s original listing.
                                These files are not automatically added to your repost.
                            </p>

                            {originalMedia.length === 0 ? (
                                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-[#0b1726] dark:text-slate-400">
                                    No original media was found for this property.
                                </p>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {originalMedia.map((media) => (
                                        <div
                                            key={`${media.mediaType}-${media.id}`}
                                            className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                                        >
                                            {media.mediaType === "IMAGE" ? (
                                                <Image
                                                    src={media.url}
                                                    alt={media.altText || "Original property"}
                                                    width={800}
                                                    height={400}
                                                    unoptimized
                                                    className="h-44 w-full bg-slate-100 object-cover dark:bg-slate-800"
                                                />
                                            ) : (
                                                <div className="flex h-44 items-center justify-center bg-slate-100 dark:bg-slate-800">
                                                    <Video size={42} className="text-slate-400" />
                                                </div>
                                            )}

                                            <div className="flex items-center justify-between gap-3 p-3">
                                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                    Original {media.mediaType.toLowerCase()}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() => downloadOriginal(media)}
                                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#034361] hover:underline dark:text-[#d4af37]"
                                                >
                                                    <Download size={15} />
                                                    Download original
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {originalProperty && (
                                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                                    Source property: {originalProperty.title || "Property"}
                                </p>
                            )}
                        </section>

                        {/* Repost media */}
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111e30] sm:p-7">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                Your repost media
                            </h2>
                            <p className="mb-5 mt-2 text-sm text-slate-600 dark:text-slate-400">
                                Upload your edited images and video. These are stored separately
                                from the owner&apos;s original files.
                            </p>

                            {repostMedia.length > 0 ? (
                                <div className="mb-6 grid gap-4 sm:grid-cols-2">
                                    {repostMedia.map((media) => (
                                        <div
                                            key={media.id}
                                            className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                                        >
                                            {getMediaType(media) === "VIDEO" ? (
                                                <div className="flex h-44 items-center justify-center bg-slate-100 dark:bg-slate-800">
                                                    <Video size={42} className="text-slate-400" />
                                                </div>
                                            ) : (
                                                <Image
                                                    src={media.url}
                                                    alt={media.altText || "Repost media"}
                                                    width={800}
                                                    height={400}
                                                    unoptimized
                                                    className="h-44 w-full bg-slate-100 object-cover dark:bg-slate-800"
                                                />
                                            )}

                                            <div className="flex items-center justify-between gap-2 p-3">
                                                <button
                                                    type="button"
                                                    onClick={() => downloadRepostMedia(media)}
                                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#034361] hover:underline dark:text-[#d4af37]"
                                                >
                                                    <Download size={14} />
                                                    Download
                                                </button>

                                                {isEditable && (
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteRepostMedia(media.id)}
                                                        disabled={Boolean(deletingMedia[media.id])}
                                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline disabled:opacity-50"
                                                    >
                                                        {deletingMedia[media.id] ? (
                                                            <Loader2
                                                                size={14}
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <Trash2 size={14} />
                                                        )}
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mb-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-[#0b1726] dark:text-slate-400">
                                    You have not uploaded any repost media yet.
                                </p>
                            )}

                            {isEditable && (
                                <div className="space-y-5 rounded-xl border border-dashed border-slate-300 p-5 dark:border-slate-700">
                                    <Field label="Upload images">
                                        <input
                                            id="repost-images"
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            multiple
                                            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#034361] file:px-4 file:py-2 file:font-semibold file:text-white dark:text-slate-300"
                                            onChange={(event) => {
                                                const files = Array.from(event.target.files || []);
                                                const existingImageCount = repostMedia.filter(
                                                    (media) => getMediaType(media) === "IMAGE"
                                                ).length;
                                                const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

                                                if (existingImageCount + files.length > 20) {
                                                    setSelectedImages([]);
                                                    event.target.value = "";
                                                    setError("A repost can contain no more than 20 images in total.");
                                                    return;
                                                }

                                                const invalidFile = files.find(
                                                    (file) => !allowedTypes.includes(file.type)
                                                );

                                                if (invalidFile) {
                                                    setSelectedImages([]);
                                                    event.target.value = "";
                                                    setError("Only JPEG, PNG, and WebP images are allowed.");
                                                    return;
                                                }

                                                const oversizedFile = files.find(
                                                    (file) => file.size > 10 * 1024 * 1024
                                                );

                                                if (oversizedFile) {
                                                    setSelectedImages([]);
                                                    event.target.value = "";
                                                    setError(`${oversizedFile.name} exceeds the 10MB image limit.`);
                                                    return;
                                                }

                                                setError("");
                                                setSelectedImages(files);
                                            }}
                                        />
                                        {selectedImages.length > 0 && (
                                            <p className="mt-2 text-xs text-slate-500">
                                                {selectedImages.length} image(s) selected
                                            </p>
                                        )}
                                    </Field>

                                    <Field label="Upload one video">
                                        <input
                                            id="repost-video"
                                            type="file"
                                            accept="video/*"
                                            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#034361] file:px-4 file:py-2 file:font-semibold file:text-white dark:text-slate-300"
                                            onChange={(event) => {
                                                const file = event.target.files?.[0] || null;
                                                const existingVideoCount = repostMedia.filter(
                                                    (media) => getMediaType(media) === "VIDEO"
                                                ).length;

                                                if (file && existingVideoCount > 0) {
                                                    setSelectedVideo(null);
                                                    event.target.value = "";
                                                    setError("Remove the existing repost video before uploading a replacement.");
                                                    return;
                                                }

                                                if (file && !file.type.startsWith("video/")) {
                                                    setSelectedVideo(null);
                                                    event.target.value = "";
                                                    setError("Please select a valid video file.");
                                                    return;
                                                }

                                                if (file && file.size > 100 * 1024 * 1024) {
                                                    setSelectedVideo(null);
                                                    event.target.value = "";
                                                    setError("The video must not exceed 100MB.");
                                                    return;
                                                }

                                                setError("");
                                                setSelectedVideo(file);
                                            }}
                                        />
                                        {selectedVideo && (
                                            <p className="mt-2 text-xs text-slate-500">
                                                {selectedVideo.name}
                                            </p>
                                        )}
                                    </Field>

                                    <button
                                        type="button"
                                        onClick={uploadMedia}
                                        disabled={
                                            uploading ||
                                            (!selectedImages.length && !selectedVideo)
                                        }
                                        className="inline-flex items-center gap-2 rounded-xl border border-[#034361] px-5 py-3 text-sm font-bold text-[#034361] transition hover:bg-[#034361] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#d4af37] dark:text-[#d4af37] dark:hover:bg-[#d4af37] dark:hover:text-[#081321]"
                                    >
                                        {uploading ? (
                                            <Loader2 size={17} className="animate-spin" />
                                        ) : (
                                            <Upload size={17} />
                                        )}
                                        {uploading ? "Uploading media..." : "Upload selected media"}
                                    </button>
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Submission panel */}
                    <aside className="h-fit space-y-5 lg:sticky lg:top-6">

                        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111e30]">

                            <div className="border-b border-slate-200 p-5 dark:border-slate-700">

                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">

                                    Live repost preview

                                </h2>

                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">

                                    Updates as you edit your own repost.

                                </p>

                            </div>

                            <div className="p-4">

                                {previewImage ? (

                                    <Image

                                        src={previewImage.url}

                                        alt={form.title || "Repost preview"}

                                        width={900}

                                        height={600}

                                        unoptimized

                                        className="h-52 w-full rounded-xl bg-slate-100 object-cover dark:bg-slate-800"

                                    />

                                ) : (

                                    <div className="flex h-52 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center dark:border-slate-700 dark:bg-[#0b1726]">

                                        <ImagePlus size={36} className="text-slate-400" />

                                        <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">

                                            Your property image will appear here

                                        </p>

                                        <p className="mt-1 px-4 text-xs text-slate-500 dark:text-slate-400">

                                            Upload your repost images below to create a preview.

                                        </p>

                                    </div>

                                )}

                                <div className="mt-4">

                                    <p className="text-xs font-bold uppercase tracking-wider text-[#c9a227]">

                                        {String(form.listingType || "SALE").replaceAll("_", " ")}

                                    </p>

                                    <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">

                                        {form.title || "Your property title"}

                                    </h3>

                                    <p className="mt-2 text-xl font-extrabold text-[#034361] dark:text-[#d4af37]">

                                        {previewPrice}

                                    </p>

                                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">

                                        {previewLocation || "Property location"}

                                    </p>

                                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 text-center dark:border-slate-700">

                                        <div>

                                            <p className="text-lg font-bold text-slate-900 dark:text-white">{form.bedrooms || "â€”"}</p>

                                            <p className="text-xs text-slate-500">Bedrooms</p>

                                        </div>

                                        <div>

                                            <p className="text-lg font-bold text-slate-900 dark:text-white">{form.bathrooms || "â€”"}</p>

                                            <p className="text-xs text-slate-500">Bathrooms</p>

                                        </div>

                                        <div>

                                            <p className="text-lg font-bold text-slate-900 dark:text-white">{form.area || "â€”"}</p>

                                            <p className="text-xs text-slate-500">{form.areaUnit || "Area"}</p>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </section>


                        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111e30]">

                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">

                                Repost submission
                            </h2>

                            <div className="mt-5 space-y-4 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        Current status
                                    </span>
                                    <strong className="text-slate-900 dark:text-white">
                                        {formatStatus(repost.status)}
                                    </strong>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        Repost images
                                    </span>
                                    <strong className="text-slate-900 dark:text-white">
                                        {
                                            repostMedia.filter(
                                                (media) => getMediaType(media) === "IMAGE"
                                            ).length
                                        }
                                    </strong>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        Repost videos
                                    </span>
                                    <strong className="text-slate-900 dark:text-white">
                                        {
                                            repostMedia.filter(
                                                (media) => getMediaType(media) === "VIDEO"
                                            ).length
                                        }
                                    </strong>
                                </div>
                            </div>

                            {isEditable && (
                                <>
                                    <div className="my-5 border-t border-slate-200 dark:border-slate-700" />

                                    <button
                                        type="button"
                                        onClick={submitForReview}
                                        disabled={saving || submitting || uploading}
                                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c9a227] px-5 py-3.5 font-bold text-[#101827] transition hover:bg-[#d8b43a] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {submitting ? (
                                            <Loader2 size={18} className="animate-spin" />
                                        ) : (
                                            <Send size={18} />
                                        )}
                                        {submitting ? "Submitting..." : "Repost for Admin Review"}
                                    </button>

                                    <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                                        Save your changes and upload your media before submitting.
                                        Your repost will be reviewed before it appears on your
                                        public agent profile.
                                    </p>
                                </>
                            )}

                            {repost.status === "REJECTED" && repost.rejectionReason && (
                                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                                    <p className="text-sm font-bold text-red-800 dark:text-red-300">
                                        Admin feedback
                                    </p>
                                    <p className="mt-2 text-sm text-red-700 dark:text-red-400">
                                        {repost.rejectionReason}
                                    </p>
                                </div>
                            )}
                        </section>

                        <button
                            type="button"
                            onClick={() => router.push("/account")}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <X size={17} />
                            Exit editor
                        </button>
                    </aside>
                </div>
            </div>
        </main>
    );
}
