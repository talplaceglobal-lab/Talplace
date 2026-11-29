
"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Star,
    MessageSquareText,
    Clock3,
    CheckCircle2,
    XCircle,
    Search,
    Filter,
    Eye,
    Check,
    Trash2,
    X,
    TrendingUp,
    Users,
    ChevronDown,
    MessageCircle,
    CalendarDays,
    BarChart3,
    ThumbsUp,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";


const DEFAULT_PAGE_SIZE = 5;



const statusStyles = {
    Approved:
        "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400",
    Pending:
        "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400",
    Rejected:
        "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400",
};

function StarRating({ rating = 0, size = 15 }) {
    return (
        <div
            className="flex items-center gap-0.5"
            aria-label={`${rating} out of 5 stars`}
        >
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={size}
                    className={
                        star <= Number(rating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300 dark:text-slate-600"
                    }
                />
            ))}
        </div>
    );
}

function StatusBadge({ status }) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status] || statusStyles.Pending
                }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${status === "Approved"
                        ? "bg-emerald-500"
                        : status === "Rejected"
                            ? "bg-rose-500"
                            : "bg-amber-500"
                    }`}
            />
            {status}
        </span>
    );
}

function MetricCard({ title, value, subtitle, icon: Icon, color }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
                        {title}
                    </p>
                    <h3 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
                        {value}
                    </h3>
                    <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                        {subtitle}
                    </p>
                </div>

                <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}
                >
                    <Icon size={21} />
                </div>
            </div>
        </div>
    );
}

function RatingDistribution({ reviews }) {
    const total = reviews.length;

    const distribution = [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        count: reviews.filter(
            (review) => Number(review.rating) === rating
        ).length,
    }));

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                        Rating distribution
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        How customers rate their experience
                    </p>
                </div>

                <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                    <Star size={19} />
                </div>
            </div>

            <div className="mt-6 space-y-4">
                {distribution.map(({ rating, count }) => (
                    <div
                        key={rating}
                        className="grid grid-cols-[44px_minmax(0,1fr)_30px] items-center gap-3"
                    >
                        <div className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-slate-300">
                            {rating}
                            <Star
                                size={13}
                                className="fill-amber-400 text-amber-400"
                            />
                        </div>

                        <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-700">
                            <div
                                className="h-full rounded-full bg-amber-400 transition-all duration-500"
                                style={{
                                    width: `${total ? (count / total) * 100 : 0
                                        }%`,
                                }}
                            />
                        </div>

                        <span className="text-right text-sm font-semibold text-gray-600 dark:text-slate-300">
                            {count}
                        </span>
                    </div>
                ))}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-white/10">
                <span className="text-sm text-gray-500 dark:text-slate-400">
                    Total reviews
                </span>
                <span className="font-bold text-gray-900 dark:text-white">
                    {total}
                </span>
            </div>
        </div>
    );
}

function ModerationChart({ reviews }) {
    const statuses = [
        {
            name: "Approved",
            color: "#10b981",
            count: reviews.filter((r) => r.status === "Approved").length,
        },
        {
            name: "Pending",
            color: "#f59e0b",
            count: reviews.filter((r) => r.status === "Pending").length,
        },
        {
            name: "Rejected",
            color: "#f43f5e",
            count: reviews.filter((r) => r.status === "Rejected").length,
        },
    ];

    const total = reviews.length;
    let currentPercent = 0;

    const gradient = total
        ? `conic-gradient(${statuses
            .map((item) => {
                const start = currentPercent;
                currentPercent += (item.count / total) * 100;
                return `${item.color} ${start}% ${currentPercent}%`;
            })
            .join(", ")})`
        : "conic-gradient(#e5e7eb 0% 100%)";

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                        Moderation overview
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        Review approval status
                    </p>
                </div>

                <div className="rounded-lg bg-[#034361]/10 p-2 text-[#034361] dark:text-sky-300">
                    <BarChart3 size={19} />
                </div>
            </div>

            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
                <div
                    className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
                    style={{ background: gradient }}
                    role="img"
                    aria-label="Review moderation distribution"
                >
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white dark:bg-[#102033]">
                        <span className="text-3xl font-bold text-gray-900 dark:text-white">
                            {total}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-slate-400">
                            Total reviews
                        </span>
                    </div>
                </div>

                <div className="w-full space-y-4">
                    {statuses.map((item) => (
                        <div
                            key={item.name}
                            className="flex items-center justify-between gap-3"
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className="h-3 w-3 rounded-sm"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span className="text-sm text-gray-600 dark:text-slate-300">
                                    {item.name}
                                </span>
                            </div>

                            <div className="text-right">
                                <span className="font-bold text-gray-900 dark:text-white">
                                    {item.count}
                                </span>
                                <span className="ml-2 text-xs text-gray-500 dark:text-slate-400">
                                    {total
                                        ? Math.round(
                                            (item.count / total) * 100
                                        )
                                        : 0}
                                    %
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function ReviewModal({ review, onClose, onStatusChange }) {
    if (!review) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="review-modal-title"
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]"
            >
                <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#102033]">
                    <div>
                        <h2
                            id="review-modal-title"
                            className="text-lg font-bold text-gray-900 dark:text-white"
                        >
                            Customer review
                        </h2>
                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                            Read and moderate customer feedback
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close review"
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-5 p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 text-lg font-bold text-[#034361] dark:bg-sky-500/10 dark:text-sky-300">
                            {review.customer?.charAt(0)?.toUpperCase() || "C"}
                        </div>

                        <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-gray-900 dark:text-white">
                                {review.customer}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                {review.subject}
                            </p>
                            <div className="mt-2">
                                <StarRating rating={review.rating} />
                            </div>
                        </div>

                        <StatusBadge status={review.status} />
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-[#0b1728]">
                        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-200">
                            <MessageCircle size={17} />
                            Customer comment
                        </div>

                        <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600 dark:text-slate-300">
                            {review.comment}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                        <CalendarDays size={16} />
                        Submitted{" "}
                        {review.date
                            ? new Date(
                                `${review.date}T12:00:00`
                            ).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })
                            : "date unavailable"}
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-5 dark:border-white/10">
                        {review.status !== "Approved" && (
                            <button
                                type="button"
                                onClick={() =>
                                    onStatusChange(review.id, "Approved")
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                                <Check size={16} />
                                Approve review
                            </button>
                        )}

                        {review.status !== "Rejected" && (
                            <button
                                type="button"
                                onClick={() =>
                                    onStatusChange(review.id, "Rejected")
                                }
                                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
                            >
                                <XCircle size={16} />
                                Reject review
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            className="ml-auto rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ReviewTrendChart({ reviews }) {
    const days = Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() - (6 - index));

        return {
            date,
            key: [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0"),
            ].join("-"),
            label: date.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
            }),
        };
    });

    const counts = days.map((day) =>
        reviews.filter((review) => {
            const rawDate = String(review.date || "");
            return rawDate.slice(0, 10) === day.key;
        }).length
    );

    const maxValue = Math.max(4, ...counts);
    const chartWidth = 600;
    const chartHeight = 220;
    const left = 38;
    const right = 12;
    const top = 16;
    const bottom = 30;
    const plotWidth = chartWidth - left - right;
    const plotHeight = chartHeight - top - bottom;

    const points = counts.map((count, index) => ({
        x: left + (index / Math.max(1, counts.length - 1)) * plotWidth,
        y: top + plotHeight - (count / maxValue) * plotHeight,
        count,
    }));

    const line = points
        .map(
            (point, index) =>
                `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" ");

    const area = `${line} L ${points[points.length - 1].x
        } ${top + plotHeight} L ${points[0].x} ${top + plotHeight
        } Z`;

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                        Review submission trend
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        Daily review submissions over the last 7 days
                    </p>
                </div>

                <div className="rounded-lg bg-sky-50 p-2 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                    <TrendingUp size={19} />
                </div>
            </div>

            <div className="mt-5 w-full overflow-hidden">
                <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="h-auto w-full"
                    role="img"
                    aria-label="Line graph showing daily review submissions for the last seven days"
                >
                    <defs>
                        <linearGradient
                            id="reviewTrendFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="#0ea5e9"
                                stopOpacity="0.25"
                            />
                            <stop
                                offset="100%"
                                stopColor="#0ea5e9"
                                stopOpacity="0.02"
                            />
                        </linearGradient>
                    </defs>

                    {[0, 1, 2, 3, 4].map((step) => {
                        const y = top + (plotHeight / 4) * step;
                        const value = Math.round(
                            (maxValue * (4 - step)) / 4
                        );

                        return (
                            <g key={step}>
                                <line
                                    x1={left}
                                    y1={y}
                                    x2={chartWidth - right}
                                    y2={y}
                                    stroke="currentColor"
                                    strokeOpacity="0.1"
                                    strokeDasharray="4 4"
                                />
                                <text
                                    x={left - 9}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize="11"
                                    fill="currentColor"
                                    opacity="0.6"
                                >
                                    {value}
                                </text>
                            </g>
                        );
                    })}

                    <path d={area} fill="url(#reviewTrendFill)" />

                    <path
                        d={line}
                        fill="none"
                        stroke="#0ea5e9"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                    {points.map((point, index) => (
                        <g key={days[index].key}>
                            <circle
                                cx={point.x}
                                cy={point.y}
                                r="4"
                                fill="#0ea5e9"
                                stroke="#ffffff"
                                strokeWidth="2"
                            />
                            <text
                                x={point.x}
                                y={chartHeight - 8}
                                textAnchor="middle"
                                fontSize="10"
                                fill="currentColor"
                                opacity="0.7"
                            >
                                {days[index].label}
                            </text>
                        </g>
                    ))}
                </svg>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-white/10">
                <span className="text-sm text-gray-500 dark:text-slate-400">
                    Reviews in this period
                </span>
                <span className="font-bold text-gray-900 dark:text-white">
                    {counts.reduce((sum, count) => sum + count, 0)}
                </span>
            </div>
        </section>
    );
}

export default function CustomerReviewsPage() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [ratingFilter, setRatingFilter] = useState("All");
    const [selectedReview, setSelectedReview] = useState(null);
    const [notice, setNotice] = useState("");

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);



    const API_URL = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
    ).replace(/\/+$/, "");

    async function customerReviewsRequest(path, options = {}) {
        const response = await fetch(
            `${API_URL}/api/admin/customer-reviews${path}`,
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
                data.message || `Request failed (${response.status}).`
            );
        }

        return data;
    }

    useEffect(() => {
        let cancelled = false;

        async function loadReviews() {
            setLoading(true);
            setApiError("");

            try {
                const data = await customerReviewsRequest("");

                if (!cancelled) {
                    setReviews(
                        Array.isArray(data.reviews) ? data.reviews : []
                    );
                }
            } catch (error) {
                if (!cancelled) {
                    setApiError(
                        error.message || "Could not load customer reviews."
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


   

    useEffect(() => {
        if (!notice) return;

        const timeout = setTimeout(() => setNotice(""), 3000);
        return () => clearTimeout(timeout);
    }, [notice]);

    // Return to the first page whenever the filters change.
    useEffect(() => {
        setCurrentPage(1);
    }, [search, statusFilter, ratingFilter]);


    async function changeStatus(id, status) {
        setApiError("");

        try {
            const data = await customerReviewsRequest(
                `/${encodeURIComponent(id)}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status }),
                }
            );

            const updatedReview = data.review;

            setReviews((current) =>
                current.map((review) =>
                    review.id === id ? updatedReview : review
                )
            );

            setSelectedReview((current) =>
                current?.id === id ? updatedReview : current
            );

            setNotice(data.message || `Review ${status.toLowerCase()} successfully.`);
        } catch (error) {
            setApiError(error.message || "Could not update review status.");
        }
    }


    const stats = useMemo(() => {
        const total = reviews.length;
        const approved = reviews.filter(
            (review) => review.status === "Approved"
        ).length;
        const pending = reviews.filter(
            (review) => review.status === "Pending"
        ).length;
        const average = total
            ? reviews.reduce(
                (sum, review) => sum + Number(review.rating || 0),
                0
            ) / total
            : 0;

        return { total, approved, pending, average };
    }, [reviews]);

    const filteredReviews = useMemo(() => {
        const query = search.trim().toLowerCase();

        return [...reviews]
            .filter((review) => {
                const matchesSearch =
                    !query ||
                    [
                        review.customer,
                        review.subject,
                        review.comment,
                    ].some((value) =>
                        String(value || "").toLowerCase().includes(query)
                    );

                const matchesStatus =
                    statusFilter === "All" ||
                    review.status === statusFilter;

                const matchesRating =
                    ratingFilter === "All" ||
                    Number(review.rating) === Number(ratingFilter);

                return matchesSearch && matchesStatus && matchesRating;
            })
            .sort((a, b) =>
                String(b.date || "").localeCompare(String(a.date || ""))
            );
    }, [reviews, search, statusFilter, ratingFilter]);

    // Calculate the number of pages from the filtered result count.
    const totalPages = Math.max(
        1,
        Math.ceil(filteredReviews.length / pageSize)
    );

    // Keep the current page valid after reviews are deleted or filtered out.
    useEffect(() => {
        setCurrentPage((page) => Math.min(page, totalPages));
    }, [totalPages]);

    // Only these reviews are rendered in the table and mobile cards.
    const paginatedReviews = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return filteredReviews.slice(startIndex, startIndex + pageSize);
    }, [filteredReviews, currentPage, pageSize]);

    function changeStatus(id, status) {
        const next = reviews.map((review) =>
            review.id === id ? { ...review, status } : review
        );

        persistReviews(next);
        setNotice(`Review ${status.toLowerCase()} successfully.`);
    }


    async function deleteReview(id) {
        const review = reviews.find((item) => item.id === id);
        if (!review) return;

        const confirmed = window.confirm(
            `Delete the review from ${review.customer}? This cannot be undone.`
        );

        if (!confirmed) return;

        setApiError("");

        try {
            const data = await customerReviewsRequest(
                `/${encodeURIComponent(id)}`,
                { method: "DELETE" }
            );

            setReviews((current) =>
                current.filter((item) => item.id !== id)
            );

            setSelectedReview((current) =>
                current?.id === id ? null : current
            );

            setNotice(data.message || "Review deleted successfully.");
        } catch (error) {
            setApiError(error.message || "Could not delete review.");
        }
    }


    function clearFilters() {
        setSearch("");
        setStatusFilter("All");
        setRatingFilter("All");
        setCurrentPage(1);
    }

    function handlePageSizeChange(size) {
        const nextSize = Number(size);

        if (!Number.isFinite(nextSize) || nextSize < 1) return;

        setPageSize(nextSize);
        setCurrentPage(1);
    }

    return (
        <div className="min-h-screen bg-gray-50 px-3 py-5 sm:px-6 sm:py-7 lg:px-8 dark:bg-[#0b1728]">
            <div className="mx-auto max-w-[1600px] space-y-6">
                {/* Page heading */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#034361] dark:text-sky-300">
                            <MessageSquareText size={17} />
                            Customer feedback
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
                            Customer Reviews
                        </h1>

                        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-slate-400">
                            Monitor customer satisfaction, read comments, and
                            manage reviews submitted to TALPLACE.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 shadow-sm sm:self-auto dark:border-white/10 dark:bg-[#102033] dark:text-slate-300">
                        <Users
                            size={17}
                            className="text-[#034361] dark:text-sky-300"
                        />
                        <span>{stats.total} total submissions</span>
                    </div>
                </div>


                {apiError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400"
                    >
                        {apiError}
                    </div>
                )}

                {loading && (
                    <div className="rounded-xl border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500 dark:border-white/10 dark:bg-[#102033] dark:text-slate-400">
                        Loading customer reviews...
                    </div>
                )}

                {/* Notification */}
                {notice && (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
                    >
                        <CheckCircle2 size={18} />
                        {notice}
                    </div>
                )}

                {/* Metric cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Total reviews"
                        value={stats.total}
                        subtitle="All submitted feedback"
                        icon={MessageSquareText}
                        color="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
                    />

                    <MetricCard
                        title="Average rating"
                        value={`${stats.average.toFixed(1)} / 5`}
                        subtitle="Across all submitted reviews"
                        icon={Star}
                        color="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                    />

                    <MetricCard
                        title="Pending reviews"
                        value={stats.pending}
                        subtitle="Waiting for moderation"
                        icon={Clock3}
                        color="bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400"
                    />

                    <MetricCard
                        title="Approved reviews"
                        value={stats.approved}
                        subtitle="Visible after moderation"
                        icon={CheckCircle2}
                        color="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    />
                </div>

                {/* Review analytics */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <RatingDistribution reviews={reviews} />
                    <ModerationChart reviews={reviews} />
                    <div className="xl:col-span-2">
                        <ReviewTrendChart reviews={reviews} />
                    </div>
                </div>

                {/* Review management */}
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
                    <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between dark:border-white/10">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                All customer reviews
                            </h2>
                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                Read comments and manage moderation status.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                            <div className="relative min-w-0 sm:min-w-[220px]">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search reviews..."
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm text-gray-800 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                />
                            </div>

                            <div className="relative">
                                <Filter
                                    size={15}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <select
                                    value={statusFilter}
                                    onChange={(event) =>
                                        setStatusFilter(event.target.value)
                                    }
                                    aria-label="Filter by moderation status"
                                    className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] sm:w-auto dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                >
                                    <option value="All">All statuses</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Approved">Approved</option>
                                    <option value="Rejected">Rejected</option>
                                </select>
                                <ChevronDown
                                    size={15}
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                            </div>

                            <div className="relative">
                                <select
                                    value={ratingFilter}
                                    onChange={(event) =>
                                        setRatingFilter(event.target.value)
                                    }
                                    aria-label="Filter by star rating"
                                    className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-3 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] sm:w-auto dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                >
                                    <option value="All">All ratings</option>
                                    <option value="5">5 stars</option>
                                    <option value="4">4 stars</option>
                                    <option value="3">3 stars</option>
                                    <option value="2">2 stars</option>
                                    <option value="1">1 star</option>
                                </select>
                                <ChevronDown
                                    size={15}
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-4 py-3 text-xs text-gray-500 sm:px-5 dark:border-white/10 dark:bg-[#0b1728]/50 dark:text-slate-400">
                        <span>
                            Showing{" "}
                            <strong className="text-gray-800 dark:text-white">
                                {filteredReviews.length === 0
                                    ? 0
                                    : (currentPage - 1) * pageSize + 1}
                                {"–"}
                                {Math.min(
                                    currentPage * pageSize,
                                    filteredReviews.length
                                )}
                            </strong>{" "}
                            of {filteredReviews.length} matching reviews
                            <span className="hidden sm:inline">
                                {" "}
                                ({reviews.length} total)
                            </span>
                        </span>

                        <span className="hidden items-center gap-1.5 sm:flex">
                            <ThumbsUp size={14} />
                            Review moderation
                        </span>
                    </div>

                    {/* Desktop table */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[900px] text-left">
                            <thead>
                                <tr className="border-b border-gray-100 bg-white text-xs uppercase tracking-wide text-gray-500 dark:border-white/10 dark:bg-[#102033] dark:text-slate-400">
                                    <th className="px-5 py-4 font-semibold">
                                        Customer
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Review
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Rating
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Date
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Status
                                    </th>
                                    <th className="px-5 py-4 text-right font-semibold">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                                {paginatedReviews.map((review) => (
                                    <tr
                                        key={review.id}
                                        className="transition hover:bg-gray-50/80 dark:hover:bg-white/[0.025]"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 text-sm font-bold text-[#034361] dark:bg-sky-500/10 dark:text-sky-300">
                                                    {review.customer
                                                        ?.charAt(0)
                                                        ?.toUpperCase() || "C"}
                                                </div>
                                                <div className="max-w-[175px]">
                                                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                                        {review.customer}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                                        Customer
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="max-w-[380px] px-5 py-5 align-top">
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {review.subject}
                                            </p>

                                            <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-[#0b1728]">
                                                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-slate-400">
                                                    <MessageSquareText size={14} />
                                                    Customer comment
                                                </div>

                                                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-600 dark:text-slate-300">
                                                    {review.comment}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedReview(review)
                                                }
                                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#034361] hover:underline dark:text-sky-300"
                                            >
                                                <Eye size={14} />
                                                View review details
                                            </button>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="space-y-1.5">
                                                <StarRating
                                                    rating={review.rating}
                                                    size={14}
                                                />
                                                <p className="text-xs text-gray-500 dark:text-slate-400">
                                                    {review.rating} out of 5
                                                </p>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500 dark:text-slate-400">
                                            {review.date
                                                ? new Date(
                                                    `${review.date}T12:00:00`
                                                ).toLocaleDateString(
                                                    "en-GB",
                                                    {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    }
                                                )
                                                : "—"}
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                status={review.status}
                                            />
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    title="Read review"
                                                    onClick={() =>
                                                        setSelectedReview(
                                                            review
                                                        )
                                                    }
                                                    className="rounded-lg p-2 text-gray-500 hover:bg-sky-50 hover:text-sky-700 dark:hover:bg-sky-500/10 dark:hover:text-sky-300"
                                                >
                                                    <Eye size={17} />
                                                </button>

                                                {review.status !==
                                                    "Approved" && (
                                                        <button
                                                            type="button"
                                                            title="Approve review"
                                                            onClick={() =>
                                                                changeStatus(
                                                                    review.id,
                                                                    "Approved"
                                                                )
                                                            }
                                                            className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                                                        >
                                                            <CheckCircle2
                                                                size={17}
                                                            />
                                                        </button>
                                                    )}

                                                {review.status !==
                                                    "Rejected" && (
                                                        <button
                                                            type="button"
                                                            title="Reject review"
                                                            onClick={() =>
                                                                changeStatus(
                                                                    review.id,
                                                                    "Rejected"
                                                                )
                                                            }
                                                            className="rounded-lg p-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                                                        >
                                                            <XCircle size={17} />
                                                        </button>
                                                    )}

                                                <button
                                                    type="button"
                                                    title="Delete review"
                                                    onClick={() =>
                                                        deleteReview(review.id)
                                                    }
                                                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile review cards */}
                    <div className="space-y-3 p-3 md:hidden">
                        {paginatedReviews.map((review) => (
                            <article
                                key={review.id}
                                className="rounded-xl border border-gray-200 p-4 dark:border-white/10 dark:bg-[#0b1728]/50"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 font-bold text-[#034361] dark:text-sky-300">
                                        {review.customer
                                            ?.charAt(0)
                                            ?.toUpperCase() || "C"}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                                            {review.customer}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                            {review.date
                                                ? new Date(
                                                    `${review.date}T12:00:00`
                                                ).toLocaleDateString(
                                                    "en-GB"
                                                )
                                                : "Date unavailable"}
                                        </p>
                                    </div>

                                    <StatusBadge status={review.status} />
                                </div>

                                <div className="mt-4">
                                    <StarRating rating={review.rating} />
                                    <h3 className="mt-2 text-sm font-bold text-gray-900 dark:text-white">
                                        {review.subject}
                                    </h3>
                                    <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-slate-300">
                                        {review.comment}
                                    </p>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedReview(review)
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 dark:border-white/10 dark:text-slate-200"
                                    >
                                        <Eye size={14} />
                                        View
                                    </button>

                                    {review.status !== "Approved" && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                changeStatus(
                                                    review.id,
                                                    "Approved"
                                                )
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                                        >
                                            <Check size={14} />
                                            Approve
                                        </button>
                                    )}

                                    {review.status !== "Rejected" && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                changeStatus(
                                                    review.id,
                                                    "Rejected"
                                                )
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 dark:border-rose-500/30"
                                        >
                                            <X size={14} />
                                            Reject
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => deleteReview(review.id)}
                                        aria-label="Delete review"
                                        className="ml-auto rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* Empty state */}
                    {filteredReviews.length === 0 && (
                        <div className="px-5 py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-white/5 dark:text-slate-500">
                                <MessageSquareText size={25} />
                            </div>
                            <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
                                No reviews found
                            </h3>
                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                Try another search term or change your filters.
                            </p>
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="mt-4 text-sm font-semibold text-[#034361] hover:underline dark:text-sky-300"
                            >
                                Clear filters
                            </button>
                        </div>
                    )}

                    {/* Pagination */}
                    <div className="border-t border-gray-100 px-3 py-4 sm:px-5 dark:border-white/10">
                        <CustomPagination
                            currentPage={currentPage}
                            totalItems={filteredReviews.length}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={handlePageSizeChange}
                            pageSizes={[5, 10, 20, 50, 100]}
                            showPageSize
                            showSummary
                        />
                    </div>
                </section>

                <p className="text-xs leading-5 text-gray-400 dark:text-slate-500">
                    Analytics are calculated from the reviews currently loaded
                    in this page. Connect your reviews API or database to use
                    real customer submissions in production.
                </p>
            </div>

            <ReviewModal
                review={selectedReview}
                onClose={() => setSelectedReview(null)}
                onStatusChange={changeStatus}
            />
        </div>
    );
}
