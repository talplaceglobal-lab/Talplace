"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Star,
    MessageSquareText,
    Clock3,
    CheckCircle2,
    XCircle,
    Search,
    Eye,
    Check,
    Trash2,
    X,
    TrendingUp,
    Users,
    CalendarDays,
    BarChart3,
    UserRound,
    Building2,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";


function StarRating({ rating, size = 16 }) {
    const value = Number(rating) || 0;

    return (
        <div className="flex items-center gap-1">
            <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        size={size}
                        className={
                            star <= value
                                ? "fill-[#C9A227] text-[#C9A227]"
                                : "text-slate-300 dark:text-slate-600"
                        }
                    />
                ))}
            </div>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {value.toFixed(0)}.0
            </span>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        Approved:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
        Pending:
            "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
        Rejected:
            "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
    };

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles[status] || styles.Pending
                }`}
        >
            {status}
        </span>
    );
}

function MetricCard({ title, value, subtitle, icon: Icon, accent }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {title}
                    </p>
                    <h3 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                        {value}
                    </h3>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {subtitle}
                    </p>
                </div>
                <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}
                >
                    <Icon size={21} />
                </div>
            </div>
        </div>
    );
}

function SectionTitle({ title, description }) {
    return (
        <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {title}
            </h2>
            {description && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {description}
                </p>
            )}
        </div>
    );
}

function RatingDistribution({ items }) {
    const total = items.length;

    return (
        <div className="space-y-4">
            {[5, 4, 3, 2, 1].map((rating) => {
                const count = items.filter(
                    (item) => Number(item.rating) === rating
                ).length;
                const percentage = total ? (count / total) * 100 : 0;

                return (
                    <div
                        key={rating}
                        className="grid grid-cols-[45px_1fr_38px] items-center gap-3"
                    >
                        <div className="flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                            {rating}
                            <Star
                                size={13}
                                className="fill-[#C9A227] text-[#C9A227]"
                            />
                        </div>

                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                            <div
                                className="h-full rounded-full bg-[#C9A227] transition-all"
                                style={{ width: `${percentage}%` }}
                            />
                        </div>

                        <span className="text-right text-xs font-bold text-slate-500 dark:text-slate-400">
                            {count}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function ModerationChart({ items }) {
    const approved = items.filter((item) => item.status === "Approved").length;
    const pending = items.filter((item) => item.status === "Pending").length;
    const rejected = items.filter((item) => item.status === "Rejected").length;
    const total = items.length || 1;

    const approvedPercent = (approved / total) * 100;
    const pendingPercent = (pending / total) * 100;
    const rejectedPercent = (rejected / total) * 100;

    const gradient = `conic-gradient(#10b981 0% ${approvedPercent}%, #f59e0b ${approvedPercent}% ${approvedPercent + pendingPercent}%, #f43f5e ${approvedPercent + pendingPercent}% 100%)`;

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div
                className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
                style={{ background: gradient }}
            >
                <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white dark:bg-[#102033]">
                    <span className="text-3xl font-black text-slate-900 dark:text-white">
                        {items.length}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Total reviews
                    </span>
                </div>
            </div>

            <div className="w-full space-y-4">
                {[
                    {
                        label: "Approved",
                        count: approved,
                        color: "bg-emerald-500",
                        percent: approvedPercent,
                    },
                    {
                        label: "Pending",
                        count: pending,
                        color: "bg-amber-500",
                        percent: pendingPercent,
                    },
                    {
                        label: "Rejected",
                        count: rejected,
                        color: "bg-rose-500",
                        percent: rejectedPercent,
                    },
                ].map((item) => (
                    <div key={item.label}>
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <span
                                    className={`h-2.5 w-2.5 rounded-full ${item.color}`}
                                />
                                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                    {item.label}
                                </span>
                            </div>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {item.count}
                            </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                            <div
                                className={`h-full rounded-full ${item.color}`}
                                style={{ width: `${item.percent}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ReviewTrendChart({ items }) {
    const days = useMemo(() => {
        const result = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);

            const key = `${date.getFullYear()}-${String(
                date.getMonth() + 1
            ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

            result.push({
                key,
                label: date.toLocaleDateString("en-US", {
                    weekday: "short",
                }),
                count: items.filter((item) => item.date === key).length,
            });
        }

        return result;
    }, [items]);

    const maxCount = Math.max(...days.map((day) => day.count), 1);
    const width = 600;
    const height = 210;
    const left = 25;
    const right = 20;
    const top = 20;
    const bottom = 35;
    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const points = days.map((day, index) => ({
        ...day,
        x: left + (index / Math.max(days.length - 1, 1)) * chartWidth,
        y: top + chartHeight - (day.count / maxCount) * chartHeight,
    }));

    const line = points
        .map(
            (point, index) =>
                `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" ");

    const area = `${line} L ${points[points.length - 1]?.x || width - right
        } ${height - bottom} L ${left} ${height - bottom} Z`;

    return (
        <div className="w-full">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-2xl font-black text-slate-900 dark:text-white">
                        {days.reduce((sum, day) => sum + day.count, 0)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Reviews in the last 7 days
                    </p>
                </div>
                <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <TrendingUp size={14} />
                    Last 7 days
                </span>
            </div>

            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full overflow-visible"
                role="img"
                aria-label="Owner reviews over the last seven days"
            >
                {[0, 1, 2, 3].map((step) => {
                    const y = top + (chartHeight / 3) * step;
                    return (
                        <line
                            key={step}
                            x1={left}
                            y1={y}
                            x2={width - right}
                            y2={y}
                            stroke="currentColor"
                            strokeOpacity="0.1"
                            strokeDasharray="4 5"
                        />
                    );
                })}

                <path d={area} fill="#034361" fillOpacity="0.12" />
                <path
                    d={line}
                    fill="none"
                    stroke="#034361"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {points.map((point) => (
                    <g key={point.key}>
                        <circle
                            cx={point.x}
                            cy={point.y}
                            r="4"
                            fill="#C9A227"
                            stroke="white"
                            strokeWidth="2"
                        />
                        <text
                            x={point.x}
                            y={height - 10}
                            textAnchor="middle"
                            fill="currentColor"
                            fillOpacity="0.65"
                            fontSize="11"
                        >
                            {point.label}
                        </text>
                    </g>
                ))}
            </svg>
        </div>
    );
}

function ReviewModal({ review, onClose, onStatusChange }) {
    if (!review) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="owner-review-modal-title"
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#102033]"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id="owner-review-modal-title"
                            className="text-xl font-black text-slate-900 dark:text-white"
                        >
                            Owner review details
                        </h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Review the customer's feedback below.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close review details"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="mt-6 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/5">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Reviewer
                            </p>
                            <p className="mt-1 font-bold text-slate-900 dark:text-white">
                                {review.customer}
                            </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/5">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Property owner
                            </p>
                            <p className="mt-1 font-bold text-slate-900 dark:text-white">
                                {review.owner}
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                            Rating
                        </p>
                        <StarRating rating={review.rating} size={20} />
                    </div>

                    <div>
                        <p className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                            Full review
                        </p>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                            {review.comment}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Submitted on
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                {review.date || "Date unavailable"}
                            </p>
                        </div>
                        <StatusBadge status={review.status} />
                    </div>

                    <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                        >
                            Close
                        </button>

                        {review.status !== "Rejected" && (
                            <button
                                type="button"
                                onClick={() =>
                                    onStatusChange(review.id, "Rejected")
                                }
                                className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400"
                            >
                                Reject
                            </button>
                        )}

                        {review.status !== "Approved" && (
                            <button
                                type="button"
                                onClick={() =>
                                    onStatusChange(review.id, "Approved")
                                }
                                className="rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#02344b]"
                            >
                                Approve review
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function OwnerReviewsPage() {
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [ratingFilter, setRatingFilter] = useState("All");
    const [ownerFilter, setOwnerFilter] = useState("All");
    const [selectedReview, setSelectedReview] = useState(null);
    const [storageReady, setStorageReady] = useState(false); 

    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState("");
    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(5);

    const API_URL = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
    ).replace(/\/+$/, "");

    async function ownerReviewsRequest(path = "", options = {}) {
        const response = await fetch(
            `${API_URL}/api/admin/owner-reviews${path}`,
            {
                ...options,
                credentials: "include",
                headers: {
                    ...(options.body
                        ? { "Content-Type": "application/json" }
                        : {}),
                    ...options.headers,
                },
            }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.success === false) {
            throw new Error(
                data.message || `Request failed (${response.status})`
            );
        }

        return data;
    }

    useEffect(() => {
        if (!storageReady) return;

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (error) {
            console.error("Unable to save owner reviews:", error);
        }
    }, [items, storageReady]);

    // Reset pagination whenever the search or filters change.
    useEffect(() => {
        setCurrentPage(1);
    }, [search, statusFilter, ratingFilter, ownerFilter]);

    const updateStatus = async (id, status) => {
        setActionError("");
        setNotice("");

        try {
            const data = await ownerReviewsRequest(
                `/${encodeURIComponent(id)}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status }),
                }
            );

            const updatedReview = data.review;

            setItems((current) =>
                current.map((item) =>
                    item.id === id ? updatedReview : item
                )
            );

            setSelectedReview((current) =>
                current?.id === id ? updatedReview : current
            );

            setNotice(data.message || "Review status updated.");
        } catch (error) {
            setActionError(error.message || "Could not update review.");
        }
    };


    useEffect(() => {
        let cancelled = false;

        async function loadReviews() {
            setLoading(true);
            setApiError("");

            try {
                const data = await ownerReviewsRequest();

                if (!cancelled) {
                    setItems(
                        Array.isArray(data.reviews) ? data.reviews : []
                    );
                }
            } catch (error) {
                if (!cancelled) {
                    setApiError(
                        error.message || "Could not load owner reviews."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadReviews();

        return () => {
            cancelled = true;
        };
    }, []);

    const deleteReview = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this owner review?"
        );

        if (!confirmed) return;

        setActionError("");
        setNotice("");

        try {
            const data = await ownerReviewsRequest(
                `/${encodeURIComponent(id)}`,
                { method: "DELETE" }
            );

            setItems((current) =>
                current.filter((item) => item.id !== id)
            );

            setSelectedReview((current) =>
                current?.id === id ? null : current
            );

            setNotice(data.message || "Owner review deleted.");
        } catch (error) {
            setActionError(error.message || "Could not delete review.");
        }
    };

    const owners = useMemo(
        () =>
            [...new Set(items.map((item) => item.owner).filter(Boolean))].sort(),
        [items]
    );

    const filteredItems = useMemo(() => {
        const query = search.trim().toLowerCase();

        return items.filter((item) => {
            const matchesSearch =
                !query ||
                [item.customer, item.owner, item.comment].some((value) =>
                    String(value || "").toLowerCase().includes(query)
                );

            const matchesStatus =
                statusFilter === "All" || item.status === statusFilter;

            const matchesRating =
                ratingFilter === "All" ||
                Number(item.rating) === Number(ratingFilter);

            const matchesOwner =
                ownerFilter === "All" || item.owner === ownerFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesRating &&
                matchesOwner
            );
        });
    }, [items, search, statusFilter, ratingFilter, ownerFilter]);

    // Calculate the number of pages from the filtered results.
    const totalPages = Math.max(
        1,
        Math.ceil(filteredItems.length / pageSize)
    );

    // Keep the current page valid if reviews are deleted or results change.
    useEffect(() => {
        setCurrentPage((page) => Math.min(page, totalPages));
    }, [totalPages]);

    // Only the reviews on the current page are rendered in the table and cards.
    const paginatedItems = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;
        return filteredItems.slice(startIndex, startIndex + pageSize);
    }, [filteredItems, currentPage, pageSize]);

    const averageRating = items.length
        ? (
            items.reduce(
                (sum, item) => sum + (Number(item.rating) || 0),
                0
            ) / items.length
        ).toFixed(1)
        : "0.0";

    const pendingCount = items.filter(
        (item) => item.status === "Pending"
    ).length;

    const approvedCount = items.filter(
        (item) => item.status === "Approved"
    ).length;

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 dark:bg-[#0b1728] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1600px] space-y-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#034361] dark:text-[#C9A227]">
                            <MessageSquareText size={17} />
                            REVIEW MANAGEMENT
                        </div>
                        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                            Owner Reviews
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                            Monitor customer feedback, track owner ratings, and
                            manage review moderation.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 dark:border-white/10 dark:bg-[#102033] dark:text-slate-300 sm:self-auto">
                        <CalendarDays size={17} />
                        Review overview
                    </div>
                </div>




                {/* Analytics summary */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Total reviews"
                        value={items.length}
                        subtitle="All owner feedback"
                        icon={MessageSquareText}
                        accent="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400"
                    />
                    <MetricCard
                        title="Average rating"
                        value={`${averageRating} / 5`}
                        subtitle="Across all owner reviews"
                        icon={Star}
                        accent="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                    />
                    <MetricCard
                        title="Pending reviews"
                        value={pendingCount}
                        subtitle="Waiting for moderation"
                        icon={Clock3}
                        accent="bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400"
                    />
                    <MetricCard
                        title="Approved reviews"
                        value={approvedCount}
                        subtitle="Published feedback"
                        icon={CheckCircle2}
                        accent="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    />
                </div>

                {/* Charts */}
                <section className="space-y-4">
                    <SectionTitle
                        title="Review analytics"
                        description="Understand customer satisfaction and moderation activity."
                    />

                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
                            <div className="mb-6 flex items-center gap-3">
                                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                                    <Star size={20} />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 dark:text-white">
                                        Rating distribution
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Number of reviews per star rating
                                    </p>
                                </div>
                            </div>
                            <RatingDistribution items={items} />
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-6">
                            <div className="mb-6 flex items-center gap-3">
                                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                                    <BarChart3 size={20} />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 dark:text-white">
                                        Moderation status
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Approval status of all reviews
                                    </p>
                                </div>
                            </div>
                            <ModerationChart items={items} />
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:col-span-2 sm:p-6">
                            <div className="mb-6 flex items-center gap-3">
                                <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400">
                                    <TrendingUp size={20} />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 dark:text-white">
                                        Review activity
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Daily review submissions over the last seven days
                                    </p>
                                </div>
                            </div>
                            <ReviewTrendChart items={items} />
                        </div>
                    </div>
                </section>

                {/* Full review list */}
                <section className="space-y-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <SectionTitle
                            title="All owner reviews"
                            description="Read complete comments and manage submitted feedback."
                        />
                        <span className="self-start rounded-lg bg-[#034361]/10 px-3 py-2 text-sm font-bold text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#C9A227] sm:self-auto">
                            {filteredItems.length} of {items.length} reviews
                        </span>
                    </div>

                    {/* Search and filters */}
                    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#102033] sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_180px_200px]">
                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search customer, owner, comment..."
                                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1728] dark:text-white dark:focus:border-[#C9A227]"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                            aria-label="Filter by moderation status"
                            className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                        >
                            <option value="All">All statuses</option>
                            <option value="Pending">Pending</option>
                            <option value="Approved">Approved</option>
                            <option value="Rejected">Rejected</option>
                        </select>

                        <select
                            value={ratingFilter}
                            onChange={(event) =>
                                setRatingFilter(event.target.value)
                            }
                            aria-label="Filter by rating"
                            className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                        >
                            <option value="All">All ratings</option>
                            {[5, 4, 3, 2, 1].map((rating) => (
                                <option key={rating} value={String(rating)}>
                                    {rating} {rating === 1 ? "star" : "stars"}
                                </option>
                            ))}
                        </select>

                        <select
                            value={ownerFilter}
                            onChange={(event) =>
                                setOwnerFilter(event.target.value)
                            }
                            aria-label="Filter by property owner"
                            className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                        >
                            <option value="All">All property owners</option>
                            {owners.map((owner) => (
                                <option key={owner} value={owner}>
                                    {owner}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Desktop table */}
                    <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033] lg:block">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1050px] text-left">
                                <thead className="bg-slate-50 dark:bg-white/[0.03]">
                                    <tr className="border-b border-slate-200 dark:border-white/10">
                                        {[
                                            "Customer",
                                            "Property owner",
                                            "Rating",
                                            "Full comment",
                                            "Date",
                                            "Status",
                                            "Actions",
                                        ].map((heading) => (
                                            <th
                                                key={heading}
                                                className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                                            >
                                                {heading}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                    {paginatedItems.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="align-top transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                                        >
                                            <td className="px-5 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 text-sm font-black text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#C9A227]">
                                                        {(item.customer || "?")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>
                                                    <span className="font-bold text-slate-900 dark:text-white">
                                                        {item.customer}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-5">
                                                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                    <Building2
                                                        size={16}
                                                        className="shrink-0 text-slate-400"
                                                    />
                                                    {item.owner}
                                                </div>
                                            </td>
                                            <td className="px-5 py-5">
                                                <StarRating
                                                    rating={item.rating}
                                                    size={14}
                                                />
                                            </td>
                                            <td className="max-w-[340px] px-5 py-5">
                                                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-600 dark:text-slate-300">
                                                    {item.comment}
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-5 text-sm text-slate-500 dark:text-slate-400">
                                                {item.date || "—"}
                                            </td>
                                            <td className="px-5 py-5">
                                                <StatusBadge status={item.status} />
                                            </td>
                                            <td className="px-5 py-5">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedReview(item)
                                                        }
                                                        title="View review"
                                                        aria-label={`View review by ${item.customer}`}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-[#034361] hover:text-[#034361] dark:border-white/10 dark:text-slate-300 dark:hover:border-[#C9A227] dark:hover:text-[#C9A227]"
                                                    >
                                                        <Eye size={16} />
                                                    </button>

                                                    {item.status !== "Approved" && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateStatus(
                                                                    item.id,
                                                                    "Approved"
                                                                )
                                                            }
                                                            title="Approve review"
                                                            aria-label={`Approve review by ${item.customer}`}
                                                            className="rounded-lg border border-emerald-200 p-2 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-500/20 dark:hover:bg-emerald-500/10"
                                                        >
                                                            <Check size={16} />
                                                        </button>
                                                    )}

                                                    {item.status !== "Rejected" && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateStatus(
                                                                    item.id,
                                                                    "Rejected"
                                                                )
                                                            }
                                                            title="Reject review"
                                                            aria-label={`Reject review by ${item.customer}`}
                                                            className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 dark:border-rose-500/20 dark:hover:bg-rose-500/10"
                                                        >
                                                            <XCircle size={16} />
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            deleteReview(item.id)
                                                        }
                                                        title="Delete review"
                                                        aria-label={`Delete review by ${item.customer}`}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:text-rose-600 dark:border-white/10 dark:hover:border-rose-500/20"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {filteredItems.length === 0 && (
                            <div className="px-6 py-16 text-center">
                                <Search
                                    size={30}
                                    className="mx-auto mb-3 text-slate-300 dark:text-slate-600"
                                />
                                <p className="font-bold text-slate-700 dark:text-slate-200">
                                    No owner reviews found
                                </p>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Try changing your search or filters.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Mobile and tablet review cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
                        {paginatedItems.map((item) => (
                            <article
                                key={item.id}
                                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 font-black text-[#034361] dark:bg-[#C9A227]/10 dark:text-[#C9A227]">
                                            {(item.customer || "?")
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate font-bold text-slate-900 dark:text-white">
                                                {item.customer}
                                            </p>
                                            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                                                {item.date || "Date unavailable"}
                                            </p>
                                        </div>
                                    </div>
                                    <StatusBadge status={item.status} />
                                </div>

                                <div className="mt-4 flex items-center gap-2">
                                    <UserRound
                                        size={16}
                                        className="shrink-0 text-slate-400"
                                    />
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        {item.owner}
                                    </span>
                                </div>

                                <div className="mt-3">
                                    <StarRating rating={item.rating} />
                                </div>

                                <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Customer comment
                                    </p>
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 dark:text-slate-300">
                                        {item.comment}
                                    </p>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedReview(item)}
                                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 dark:border-white/10 dark:text-slate-200"
                                    >
                                        <Eye size={15} />
                                        View
                                    </button>

                                    {item.status !== "Approved" && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateStatus(item.id, "Approved")
                                            }
                                            aria-label={`Approve review by ${item.customer}`}
                                            className="rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                                        >
                                            <Check size={16} />
                                        </button>
                                    )}

                                    {item.status !== "Rejected" && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateStatus(item.id, "Rejected")
                                            }
                                            aria-label={`Reject review by ${item.customer}`}
                                            className="rounded-lg bg-rose-50 px-3 py-2.5 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
                                        >
                                            <XCircle size={16} />
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => deleteReview(item.id)}
                                        aria-label={`Delete review by ${item.customer}`}
                                        className="rounded-lg border border-slate-200 px-3 py-2.5 text-slate-500 dark:border-white/10"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </article>
                        ))}

                        {filteredItems.length === 0 && (
                            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center dark:border-white/10 dark:bg-[#102033] sm:col-span-2">
                                <Search
                                    size={30}
                                    className="mx-auto mb-3 text-slate-300 dark:text-slate-600"
                                />
                                <p className="font-bold text-slate-700 dark:text-slate-200">
                                    No owner reviews found
                                </p>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Try changing your search or filters.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Pagination for desktop and mobile */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033]">
                        <CustomPagination
                            currentPage={currentPage}
                            totalItems={filteredItems.length}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={(size) => {
                                setPageSize(size);
                                setCurrentPage(1);
                            }}
                            pageSizes={[5, 10, 20, 50, 100]}
                            showPageSize
                            showSummary
                        />
                    </div>
                </section>
            </div>

            <ReviewModal
                review={selectedReview}
                onClose={() => setSelectedReview(null)}
                onStatusChange={updateStatus}
            />
        </div>
    );
}