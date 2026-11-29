"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
    CalendarDays,
    BarChart3,
    UserRound,
    Building2,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";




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
    const dotColor =
        status === "Approved"
            ? "bg-emerald-500"
            : status === "Rejected"
                ? "bg-rose-500"
                : "bg-amber-500";

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status] || statusStyles.Pending
                }`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
            {status || "Pending"}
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
    const average = total
        ? reviews.reduce(
            (sum, review) => sum + Number(review.rating || 0),
            0
        ) / total
        : 0;

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                        Agent rating distribution
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        Breakdown of ratings given to agents
                    </p>
                </div>
                <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                    <Star size={19} />
                </div>
            </div>

            <div className="mt-6 space-y-4">
                {[5, 4, 3, 2, 1].map((rating) => {
                    const count = reviews.filter(
                        (review) => Number(review.rating) === rating
                    ).length;
                    const percent = total ? (count / total) * 100 : 0;

                    return (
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
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                            <span className="text-right text-sm font-semibold text-gray-600 dark:text-slate-300">
                                {count}
                            </span>
                        </div>
                    );
                })}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-white/10">
                <span className="text-sm text-gray-500 dark:text-slate-400">
                    Average agent rating
                </span>
                <div className="flex items-center gap-2">
                    <StarRating rating={Math.round(average)} size={14} />
                    <span className="font-bold text-gray-900 dark:text-white">
                        {average.toFixed(1)}/5
                    </span>
                </div>
            </div>
        </section>
    );
}

function ModerationChart({ reviews }) {
    const statuses = [
        { name: "Approved", color: "#10b981" },
        { name: "Pending", color: "#f59e0b" },
        { name: "Rejected", color: "#f43f5e" },
    ].map((item) => ({
        ...item,
        count: reviews.filter((review) => review.status === item.name).length,
    }));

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
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                        Review moderation
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        Approval status of agent feedback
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
                    aria-label="Agent review moderation distribution"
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
        </section>
    );
}

function ReviewTrendChart({ reviews }) {
    const days = Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() - (6 - index));

        const key = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0"),
        ].join("-");

        return {
            key,
            label: date.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
            }),
        };
    });

    const counts = days.map(
        (day) =>
            reviews.filter(
                (review) => String(review.date || "").slice(0, 10) === day.key
            ).length
    );

    const maxValue = Math.max(4, ...counts);
    const width = 600;
    const height = 220;
    const left = 38;
    const right = 12;
    const top = 16;
    const bottom = 30;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;

    const points = counts.map((count, index) => ({
        x: left + (index / Math.max(1, counts.length - 1)) * plotWidth,
        y: top + plotHeight - (count / maxValue) * plotHeight,
    }));

    const line = points
        .map(
            (point, index) =>
                `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
        )
        .join(" ");

    const area = `${line} L ${points[points.length - 1].x} ${top + plotHeight
        } L ${points[0].x} ${top + plotHeight} Z`;

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="font-bold text-gray-900 dark:text-white">
                        Agent review trend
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
                    viewBox={`0 0 ${width} ${height}`}
                    className="h-auto w-full"
                    role="img"
                    aria-label="Daily agent review submissions line graph"
                >
                    <defs>
                        <linearGradient
                            id="agentTrendFill"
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
                        const value = Math.round((maxValue * (4 - step)) / 4);

                        return (
                            <g key={step}>
                                <line
                                    x1={left}
                                    y1={y}
                                    x2={width - right}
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

                    <path d={area} fill="url(#agentTrendFill)" />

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
                                y={height - 8}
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
                    Submissions in this period
                </span>
                <span className="font-bold text-gray-900 dark:text-white">
                    {counts.reduce((sum, count) => sum + count, 0)}
                </span>
            </div>
        </section>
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
                aria-labelledby="agent-review-modal-title"
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]"
            >
                <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#102033]">
                    <div>
                        <h2
                            id="agent-review-modal-title"
                            className="text-lg font-bold text-gray-900 dark:text-white"
                        >
                            Agent review details
                        </h2>
                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                            Read and moderate agent feedback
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
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-gray-200 p-3 dark:border-white/10">
                            <p className="text-xs text-gray-500 dark:text-slate-400">
                                Reviewer
                            </p>
                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                                {review.customer}
                            </p>
                        </div>
                        <div className="rounded-xl border border-gray-200 p-3 dark:border-white/10">
                            <p className="text-xs text-gray-500 dark:text-slate-400">
                                Agent reviewed
                            </p>
                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                                {review.agent}
                            </p>
                        </div>
                    </div>

                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="font-bold text-gray-900 dark:text-white">
                                Customer rating
                            </h3>
                            <StatusBadge status={review.status} />
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                            <StarRating rating={review.rating} size={18} />
                            <span className="text-sm font-semibold text-gray-700 dark:text-slate-200">
                                {review.rating}/5
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-[#0b1728]">
                        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-200">
                            <MessageSquareText size={17} />
                            Full review comment
                        </div>
                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-600 dark:text-slate-300">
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
                                Approve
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
                                Reject
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            className="ml-auto rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:border-white/10 dark:text-slate-300"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function AgentReviewsPage() {


    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [ratingFilter, setRatingFilter] = useState("All");
    const [agentFilter, setAgentFilter] = useState("All");
    const [selectedReview, setSelectedReview] = useState(null);
    const [notice, setNotice] = useState("");

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(5);


    const API_URL = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
    ).replace(/\/+$/, "");

    const agentReviewsRequest = useCallback(
        async (path = "", options = {}) => {
            const response = await fetch(
                `${API_URL}/api/admin/agent-reviews${path}`,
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
                    data.message || "Unable to complete the review request."
                );
            }

            return data;
        },
        [API_URL]
    );

    useEffect(() => {
        let cancelled = false;

        async function loadReviews() {
            setLoading(true);
            setApiError("");

            try {
                const data = await agentReviewsRequest();

                if (!cancelled) {
                    setReviews(Array.isArray(data.reviews) ? data.reviews : []);
                }
            } catch (error) {
                if (!cancelled) {
                    setApiError(error.message || "Unable to load agent reviews.");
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
    }, [agentReviewsRequest]);

    useEffect(() => {
        if (!notice) return;

        const timeout = setTimeout(() => setNotice(""), 3000);
        return () => clearTimeout(timeout);
    }, [notice]);


    async function changeStatus(id, status) {
        try {
            setApiError("");

            const data = await agentReviewsRequest(`/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status }),
            });

            setReviews((current) =>
                current.map((review) =>
                    review.id === id ? data.review : review
                )
            );

            setSelectedReview((current) =>
                current?.id === id ? data.review : current
            );

            setNotice(data.message || `Review ${status.toLowerCase()} successfully.`);
        } catch (error) {
            setApiError(error.message || "Unable to update review status.");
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

    const agents = useMemo(
        () =>
            [...new Set(reviews.map((review) => review.agent).filter(Boolean))].sort(),
        [reviews]
    );

    const filteredReviews = useMemo(() => {
        const query = search.trim().toLowerCase();

        return [...reviews]
            .filter((review) => {
                const matchesSearch =
                    !query ||
                    [review.customer, review.agent, review.comment].some(
                        (value) =>
                            String(value || "")
                                .toLowerCase()
                                .includes(query)
                    );

                const matchesStatus =
                    statusFilter === "All" ||
                    review.status === statusFilter;

                const matchesRating =
                    ratingFilter === "All" ||
                    Number(review.rating) === Number(ratingFilter);

                const matchesAgent =
                    agentFilter === "All" || review.agent === agentFilter;

                return (
                    matchesSearch &&
                    matchesStatus &&
                    matchesRating &&
                    matchesAgent
                );
            })
            .sort((a, b) =>
                String(b.date || "").localeCompare(String(a.date || ""))
            );
    }, [reviews, search, statusFilter, ratingFilter, agentFilter]);

    // Calculate pagination after applying all filters.
    const totalPages = Math.max(
        1,
        Math.ceil(filteredReviews.length / pageSize)
    );

    // Keep pagination valid after filtering or deleting reviews.
    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedReviews = useMemo(() => {
        const startIndex = (safeCurrentPage - 1) * pageSize;
        return filteredReviews.slice(startIndex, startIndex + pageSize);
    }, [filteredReviews, safeCurrentPage, pageSize]);

    async function deleteReview(id) {
        const review = reviews.find((item) => item.id === id);

        if (!review) return;

        if (
            !window.confirm(
                `Delete the review from ${review.customer} about ${review.agent}?`
            )
        ) {
            return;
        }

        try {
            setApiError("");

            const data = await agentReviewsRequest(`/${id}`, {
                method: "DELETE",
            });

            setReviews((current) =>
                current.filter((item) => item.id !== id)
            );

            setSelectedReview((current) =>
                current?.id === id ? null : current
            );

            setNotice(data.message || "Agent review deleted successfully.");
        } catch (error) {
            setApiError(error.message || "Unable to delete review.");
        }
    }




    function clearFilters() {
        setSearch("");
        setStatusFilter("All");
        setRatingFilter("All");
        setAgentFilter("All");
        setCurrentPage(1);
    }

    return (
        <div className="min-h-screen bg-gray-50 px-3 py-5 sm:px-6 sm:py-7 lg:px-8 dark:bg-[#0b1728]">
            <div className="mx-auto max-w-[1600px] space-y-6">
                {/* Heading */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#034361] dark:text-sky-300">
                            <Building2 size={17} />
                            Agent feedback
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
                            Agent Reviews
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-slate-400">
                            Analyze agent performance, review customer
                            comments, and moderate ratings submitted by
                            property seekers.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 shadow-sm sm:self-auto dark:border-white/10 dark:bg-[#102033] dark:text-slate-300">
                        <Users
                            size={17}
                            className="text-[#034361] dark:text-sky-300"
                        />
                        {stats.total} total reviews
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
                        Loading agent reviews...
                    </div>
                )}

                {notice && (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
                    >
                        <CheckCircle2 size={18} />
                        {notice}
                    </div>
                )}

                {/* Summary cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        title="Total agent reviews"
                        value={stats.total}
                        subtitle="All submitted agent feedback"
                        icon={MessageSquareText}
                        color="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
                    />
                    <MetricCard
                        title="Average rating"
                        value={`${stats.average.toFixed(1)} / 5`}
                        subtitle="Across all agent reviews"
                        icon={Star}
                        color="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                    />
                    <MetricCard
                        title="Pending reviews"
                        value={stats.pending}
                        subtitle="Awaiting moderation"
                        icon={Clock3}
                        color="bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400"
                    />
                    <MetricCard
                        title="Approved reviews"
                        value={stats.approved}
                        subtitle="Approved customer feedback"
                        icon={CheckCircle2}
                        color="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                    />
                </div>

                {/* Analytics */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <RatingDistribution reviews={reviews} />
                    <ModerationChart reviews={reviews} />
                    <div className="xl:col-span-2">
                        <ReviewTrendChart reviews={reviews} />
                    </div>
                </div>

                {/* Reviews list */}
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
                    <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:p-5 dark:border-white/10">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                All agent reviews and comments
                            </h2>
                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                Read the full feedback, identify the agent
                                being reviewed, and manage each submission.
                            </p>
                        </div>

                        {/* Search and filters */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value)
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Search reviewer, agent..."
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm text-gray-800 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                />
                            </div>

                            <div className="relative">
                                <Filter
                                    size={15}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <select
                                    value={statusFilter}
                                    onChange={(event) => {
                                        setStatusFilter(event.target.value)
                                        setCurrentPage(1);
                                    }}
                                    aria-label="Filter by review status"
                                    className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-700 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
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
                                    value={agentFilter}
                                    onChange={(event) => {
                                        setAgentFilter(event.target.value)
                                        setCurrentPage(1);
                                    }}
                                    aria-label="Filter by agent"
                                    className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                >
                                    <option value="All">All agents</option>
                                    {agents.map((agent) => (
                                        <option key={agent} value={agent}>
                                            {agent}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="relative">
                                <select
                                    value={ratingFilter}
                                    onChange={(event) => {
                                        setRatingFilter(event.target.value)
                                        setCurrentPage(1);
                                    }}
                                    aria-label="Filter by star rating"
                                    className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 dark:border-white/10 dark:bg-[#0b1728] dark:text-white"
                                >
                                    <option value="All">All ratings</option>
                                    <option value="5">5 stars</option>
                                    <option value="4">4 stars</option>
                                    <option value="3">3 stars</option>
                                    <option value="2">2 stars</option>
                                    <option value="1">1 star</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="border-b border-gray-100 bg-gray-50/70 px-4 py-3 text-xs text-gray-500 sm:px-5 dark:border-white/10 dark:bg-[#0b1728]/50 dark:text-slate-400">
                        Showing{" "}
                        <strong className="text-gray-800 dark:text-white">
                            {filteredReviews.length === 0
                                ? 0
                                : (safeCurrentPage - 1) * pageSize + 1}
                            {"-"}
                            {Math.min(safeCurrentPage * pageSize, filteredReviews.length)}
                        </strong>{" "}
                        of {filteredReviews.length} matching reviews
                        <span className="ml-1">
                            ({reviews.length} total)
                        </span>
                    </div>

                    {/* Desktop table */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[1000px] text-left">
                            <thead>
                                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500 dark:border-white/10 dark:text-slate-400">
                                    <th className="px-5 py-4 font-semibold">
                                        Reviewer
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Agent
                                    </th>
                                    <th className="px-5 py-4 font-semibold">
                                        Full comment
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
                                        className="align-top transition hover:bg-gray-50/80 dark:hover:bg-white/[0.025]"
                                    >
                                        <td className="whitespace-nowrap px-5 py-5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#034361]/10 text-sm font-bold text-[#034361] dark:bg-sky-500/10 dark:text-sky-300">
                                                    {review.customer
                                                        ?.charAt(0)
                                                        ?.toUpperCase() || "R"}
                                                </div>
                                                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                                    {review.customer}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                                                    <UserRound size={17} />
                                                </div>
                                                <span className="text-sm font-semibold text-gray-800 dark:text-slate-200">
                                                    {review.agent}
                                                </span>
                                            </div>
                                        </td>

                                        <td className="max-w-[370px] px-5 py-5">
                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-[#0b1728]">
                                                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-600 dark:text-slate-300">
                                                    {review.comment}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedReview(review)
                                                }
                                                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#034361] hover:underline dark:text-sky-300"
                                            >
                                                <Eye size={13} />
                                                View details
                                            </button>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-5">
                                            <StarRating
                                                rating={review.rating}
                                                size={14}
                                            />
                                            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                                {review.rating}/5
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-500 dark:text-slate-400">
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
                                                : "Ã¢â‚¬â€"}
                                        </td>

                                        <td className="px-5 py-5">
                                            <StatusBadge
                                                status={review.status}
                                            />
                                        </td>

                                        <td className="px-5 py-5">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    title="View review"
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

                    {/* Mobile cards */}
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
                                            ?.toUpperCase() || "R"}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">
                                            {review.customer}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                            Reviewed agent: {review.agent}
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
                                    <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-[#102033]">
                                        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-600 dark:text-slate-300">
                                            {review.comment}
                                        </p>
                                    </div>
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
                                        aria-label="Delete review"
                                        onClick={() => deleteReview(review.id)}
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
                            <MessageSquareText
                                size={30}
                                className="mx-auto text-gray-400"
                            />
                            <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
                                No agent reviews found
                            </h3>
                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                Try a different search or filter.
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
                            currentPage={safeCurrentPage}
                            totalItems={filteredReviews.length}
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

                <p className="text-xs leading-5 text-gray-400 dark:text-slate-500">
                    Analytics reflect the agent reviews currently returned by the server.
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
