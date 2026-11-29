"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    Check,
    Clock3,
    RefreshCw,
    Search,
    Star,
    Trash2,
    XCircle,
} from "lucide-react";

const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function propertyReviewsRequest(path = "", options = {}) {
    const response = await fetch(
        `${API_URL}/api/admin/property-reviews${path}`,
        {
            ...options,
            credentials: "include",
            headers: {
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers,
            },
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to complete the request.");
    }

    return data;
}

function StatusBadge({ status }) {
    const styles = {
        Pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
        Approved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
        Rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    };

    return (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || "bg-gray-100 text-gray-700"}`}>
            {status}
        </span>
    );
}

function MetricCard({ label, value, icon: Icon, color }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
                    <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
                </div>
                <div className={`rounded-xl p-3 ${color}`}>
                    <Icon size={22} />
                </div>
            </div>
        </div>
    );
}

export default function AdminPropertyReviewsPage() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [busyId, setBusyId] = useState("");

    const loadReviews = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const data = await propertyReviewsRequest();
            setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        } catch (err) {
            setError(err.message || "Unable to load property reviews.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        Promise.resolve().then(() => {
            if (!cancelled) {
                loadReviews();
            }
        });

        return () => {
            cancelled = true;
        };
    }, [loadReviews]);

    const counts = useMemo(() => ({
        total: reviews.length,
        pending: reviews.filter((review) => review.status === "Pending").length,
        approved: reviews.filter((review) => review.status === "Approved").length,
        rejected: reviews.filter((review) => review.status === "Rejected").length,
    }), [reviews]);

    const filteredReviews = useMemo(() => {
        const term = search.trim().toLowerCase();

        return reviews.filter((review) => {
            const matchesStatus =
                statusFilter === "All" || review.status === statusFilter;

            const matchesSearch =
                !term ||
                [
                    review.propertyTitle,
                    review.reviewerName,
                    review.reviewerEmail,
                    review.comment,
                ].some((value) => String(value || "").toLowerCase().includes(term));

            return matchesStatus && matchesSearch;
        });
    }, [reviews, search, statusFilter]);

    const changeStatus = async (review, status) => {
        setBusyId(review.id);
        setError("");

        try {
            const data = await propertyReviewsRequest(
                `/${encodeURIComponent(review.id)}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status }),
                }
            );

            setReviews((current) =>
                current.map((item) =>
                    item.id === review.id ? data.review : item
                )
            );
        } catch (err) {
            setError(err.message || "Unable to update review status.");
        } finally {
            setBusyId("");
        }
    };

    const deleteReview = async (review) => {
        if (!window.confirm("Permanently delete this property review?")) {
            return;
        }

        setBusyId(review.id);
        setError("");

        try {
            await propertyReviewsRequest(
                `/${encodeURIComponent(review.id)}`,
                { method: "DELETE" }
            );

            setReviews((current) =>
                current.filter((item) => item.id !== review.id)
            );
        } catch (err) {
            setError(err.message || "Unable to delete this review.");
        } finally {
            setBusyId("");
        }
    };

    return (
        <div className="space-y-6 p-4 md:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Property Reviews
                    </h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Review, approve, reject, or remove customer property reviews.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadReviews}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="All Reviews" value={counts.total} icon={Building2} color="bg-blue-50 text-blue-700" />
                <MetricCard label="Pending" value={counts.pending} icon={Clock3} color="bg-amber-50 text-amber-700" />
                <MetricCard label="Approved" value={counts.approved} icon={Check} color="bg-green-50 text-green-700" />
                <MetricCard label="Rejected" value={counts.rejected} icon={XCircle} color="bg-red-50 text-red-700" />
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    {error}
                </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search property, reviewer, email or comment..."
                        className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#034361] dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                    <option value="All">All statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                </select>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500 dark:border-gray-700 dark:bg-gray-900">
                    Loading property reviews...
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center dark:border-gray-700 dark:bg-gray-900">
                    <Star size={32} className="mx-auto text-gray-400" />
                    <p className="mt-3 font-semibold text-gray-800 dark:text-white">
                        No property reviews found
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                        Try changing your search or status filter.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredReviews.map((review) => (
                        <article
                            key={review.id}
                            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900"
                        >
                            <div className="flex flex-col justify-between gap-4 lg:flex-row">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h2 className="font-bold text-gray-900 dark:text-white">
                                            {review.propertyTitle || "Untitled property"}
                                        </h2>
                                        <StatusBadge status={review.status} />
                                    </div>

                                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                                        By {review.reviewerName || "Unknown reviewer"}
                                        {review.reviewerEmail ? ` · ${review.reviewerEmail}` : ""}
                                    </p>

                                    <div className="mt-3 flex items-center gap-1 text-amber-500">
                                        {Array.from({ length: 5 }, (_, index) => (
                                            <Star
                                                key={index}
                                                size={16}
                                                fill={index < Number(review.rating) ? "currentColor" : "none"}
                                            />
                                        ))}
                                        <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                                            {review.rating}/5
                                        </span>
                                    </div>

                                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700 dark:text-gray-300">
                                        {review.comment}
                                    </p>

                                    <p className="mt-3 text-xs text-gray-400">
                                        Submitted: {review.createdAt ? new Date(review.createdAt).toLocaleString() : "Unknown date"}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-start gap-2 lg:max-w-52 lg:justify-end">
                                    {review.status !== "Approved" && (
                                        <button
                                            type="button"
                                            onClick={() => changeStatus(review, "Approved")}
                                            disabled={busyId === review.id}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                                        >
                                            <Check size={14} /> Approve
                                        </button>
                                    )}

                                    {review.status !== "Rejected" && (
                                        <button
                                            type="button"
                                            onClick={() => changeStatus(review, "Rejected")}
                                            disabled={busyId === review.id}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                                        >
                                            <XCircle size={14} /> Reject
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => deleteReview(review)}
                                        disabled={busyId === review.id}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                    >
                                        <Trash2 size={14} /> Delete
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <p className="text-sm text-gray-500 dark:text-gray-400">
                Showing {filteredReviews.length} of {reviews.length} reviews.
            </p>
        </div>
    );
}