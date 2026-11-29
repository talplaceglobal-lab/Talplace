"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Search,
    RefreshCw,
    Eye,
    CheckCircle2,
    XCircle,
    Clock3,
    Star,
    Building2,
    UserRound,
    CalendarDays,
    ShieldCheck,
    X,
    MessageSquareText,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const PAGE_SIZE = 10;

const statusStyles = {
    Pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    Approved: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    Rejected: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
};

async function companyReviewRequest(path, options = {}) {
    const response = await fetch(
        `${API_URL}/api/admin/company-transactions/reviews${path}`,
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
        throw new Error(data.message || `Request failed (${response.status}).`);
    }

    return data;
}

function StatusBadge({ status }) {
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                statusStyles[status] || statusStyles.Pending
            }`}
        >
            {status || "Unknown"}
        </span>
    );
}

function Stars({ rating = 0 }) {
    return (
        <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={15}
                    className={
                        star <= Number(rating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300 dark:text-slate-600"
                    }
                />
            ))}
        </span>
    );
}

function Metric({ label, value, icon: Icon, color }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033]">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                        {value}
                    </p>
                </div>
                <span className={`rounded-xl p-3 ${color}`}>
                    <Icon size={21} />
                </span>
            </div>
        </div>
    );
}

function ReviewDetails({ review, onClose, onDecision, busy }) {
    if (!review) return null;

    const eligible =
        review.transactionStatus === "COMPLETED" &&
        review.verificationStatus === "VERIFIED";

    const date = (value) => {
        if (!value) return "—";
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime())
            ? "—"
            : parsed.toLocaleString();
    };

    const amount = review.transactionAmount == null
        ? "—"
        : `${review.transactionCurrency || ""} ${Number(review.transactionAmount).toLocaleString()}`;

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
                aria-labelledby="company-review-title"
                className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]"
            >
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#102033]">
                    <div>
                        <h2 id="company-review-title" className="text-lg font-bold text-gray-900 dark:text-white">
                            Company review details
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-slate-400">
                            Review and transaction verification
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Close">
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-6 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Stars rating={review.rating} />
                        <StatusBadge status={review.status} />
                    </div>

                    <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/5">
                        <p className="text-sm font-semibold text-gray-500 dark:text-slate-400">Customer comment</p>
                        <p className="mt-2 whitespace-pre-wrap text-gray-800 dark:text-slate-100">
                            {review.comment || "No written comment provided."}
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <p className="text-xs font-semibold uppercase text-gray-400">Company</p>
                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">{review.companyName || "—"}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-gray-400">Customer</p>
                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">{review.customerName || "—"}</p>
                            <p className="text-sm text-gray-500 dark:text-slate-400">{review.customerEmail || ""}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-gray-400">Property</p>
                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">{review.propertyTitleSnapshot || "—"}</p>
                            <p className="text-sm text-gray-500 dark:text-slate-400">{review.propertyAddressSnapshot || ""}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-gray-400">Transaction amount</p>
                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">{amount}</p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
                        <div className="flex items-center gap-2">
                            <ShieldCheck size={19} className="text-[#034361] dark:text-sky-300" />
                            <h3 className="font-bold text-gray-900 dark:text-white">Transaction eligibility</h3>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Transaction status</p>
                                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{review.transactionStatus || "—"}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Verification status</p>
                                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{review.verificationStatus || "—"}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Verification method</p>
                                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{review.verificationMethod || "—"}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Verified at</p>
                                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{date(review.verifiedAt)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Transaction completed</p>
                                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{date(review.completedAt)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Review submitted</p>
                                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{date(review.createdAt)}</p>
                            </div>
                        </div>
                        <p className={`mt-4 rounded-lg p-3 text-sm font-medium ${eligible ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"}`}>
                            {eligible
                                ? "This transaction meets the completion and verification requirements."
                                : "This transaction is not currently eligible for review approval."}
                        </p>
                    </div>

                    {review.status === "Pending" && (
                        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4 dark:border-white/10">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => onDecision("REJECT")}
                                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/30 dark:text-rose-300"
                            >
                                <XCircle size={17} /> Reject
                            </button>
                            <button
                                type="button"
                                disabled={busy || !eligible}
                                onClick={() => onDecision("APPROVE")}
                                title={!eligible ? "The transaction must be completed and verified." : ""}
                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <CheckCircle2 size={17} /> Approve
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function CompanyReviewsPage() {
    const [reviews, setReviews] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
    });
    const [status, setStatus] = useState("Pending");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [selectedReview, setSelectedReview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadReviews = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const params = new URLSearchParams({
                page: String(pagination.page),
                limit: String(PAGE_SIZE),
                status,
            });

            if (search.trim()) params.set("search", search.trim());

            const data = await companyReviewRequest(`?${params.toString()}`);
            setReviews(Array.isArray(data.reviews) ? data.reviews : []);
            setPagination((current) => ({
                ...current,
                ...(data.pagination || {}),
            }));
        } catch (requestError) {
            setError(requestError.message || "Unable to load company reviews.");
        } finally {
            setLoading(false);
        }
    }, [pagination.page, search, status]);

    useEffect(() => {
        Promise.resolve().then(() => loadReviews());
    }, [loadReviews]);

    const openReview = async (review) => {
        setError("");
        try {
            const data = await companyReviewRequest(`/${encodeURIComponent(review.id)}`);
            setSelectedReview(data.review || review);
        } catch (requestError) {
            setError(requestError.message || "Unable to load review details.");
        }
    };

    const moderateReview = async (decision) => {
        if (!selectedReview || busy) return;

        const actionText = decision === "APPROVE" ? "approve" : "reject";
        if (!window.confirm(`Are you sure you want to ${actionText} this company review?`)) {
            return;
        }

        setBusy(true);
        setError("");
        setNotice("");

        try {
            await companyReviewRequest(`/${encodeURIComponent(selectedReview.id)}`, {
                method: "PATCH",
                body: JSON.stringify({ decision }),
            });

            setSelectedReview(null);
            setNotice(`Company review ${decision === "APPROVE" ? "approved" : "rejected"} successfully.`);
            await loadReviews();
        } catch (requestError) {
            setError(requestError.message || "Unable to moderate this review.");
        } finally {
            setBusy(false);
        }
    };

    const counts = {
        pending: reviews.filter((review) => review.status === "Pending").length,
        approved: reviews.filter((review) => review.status === "Approved").length,
        rejected: reviews.filter((review) => review.status === "Rejected").length,
    };

    const submitSearch = (event) => {
        event.preventDefault();
        setPagination((current) => ({ ...current, page: 1 }));
        setSearch(searchInput.trim());
    };

    const changeStatus = (nextStatus) => {
        setStatus(nextStatus);
        setPagination((current) => ({ ...current, page: 1 }));
    };

    return (
        <div className="min-h-screen space-y-6 bg-gray-50 p-4 sm:p-6 lg:p-8 dark:bg-[#091522]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-[#034361] dark:text-sky-300">Reviews & ratings</p>
                    <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">Company Reviews</h1>
                    <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">Review customer feedback and verify transaction eligibility before publication.</p>
                </div>
                <button
                    type="button"
                    onClick={loadReviews}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:bg-[#102033] dark:text-white"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            {error && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                    {error}
                </div>
            )}
            {notice && (
                <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                    {notice}
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
                <Metric label="Pending on this page" value={counts.pending} icon={Clock3} color="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300" />
                <Metric label="Approved on this page" value={counts.approved} icon={CheckCircle2} color="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300" />
                <Metric label="Rejected on this page" value={counts.rejected} icon={XCircle} color="bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300" />
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033]">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap gap-2">
                        {["Pending", "Approved", "Rejected", "ALL"].map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => changeStatus(item)}
                                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${status === item ? "bg-[#034361] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"}`}
                            >
                                {item === "ALL" ? "All reviews" : item}
                            </button>
                        ))}
                    </div>
                    <form onSubmit={submitSearch} className="flex w-full gap-2 lg:max-w-md">
                        <div className="relative min-w-0 flex-1">
                            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                placeholder="Company, customer, property..."
                                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#091522] dark:text-white"
                            />
                        </div>
                        <button type="submit" className="rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#02334a]">
                            Search
                        </button>
                    </form>
                </div>

                <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left">
                        <thead>
                            <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500 dark:border-white/10 dark:text-slate-400">
                                <th className="px-3 py-3">Company / Customer</th>
                                <th className="px-3 py-3">Property</th>
                                <th className="px-3 py-3">Rating</th>
                                <th className="px-3 py-3">Transaction</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                            {loading ? (
                                <tr><td colSpan={6} className="px-3 py-12 text-center text-sm text-gray-500">Loading company reviews...</td></tr>
                            ) : reviews.length === 0 ? (
                                <tr><td colSpan={6} className="px-3 py-12 text-center text-sm text-gray-500">No company reviews found for this filter.</td></tr>
                            ) : reviews.map((review) => (
                                <tr key={review.id} className="align-top hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                                    <td className="px-3 py-4">
                                        <p className="font-semibold text-gray-900 dark:text-white">{review.companyName || "—"}</p>
                                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{review.customerName || "—"}</p>
                                        <p className="text-xs text-gray-400">{review.customerEmail || ""}</p>
                                    </td>
                                    <td className="max-w-[220px] px-3 py-4">
                                        <p className="truncate text-sm font-medium text-gray-800 dark:text-slate-200">{review.propertyTitleSnapshot || "—"}</p>
                                        <p className="mt-1 truncate text-xs text-gray-500 dark:text-slate-400">{review.propertyAddressSnapshot || ""}</p>
                                    </td>
                                    <td className="px-3 py-4">
                                        <div className="flex items-center gap-2"><Stars rating={review.rating} /><span className="text-sm font-semibold text-gray-700 dark:text-slate-200">{review.rating}/5</span></div>
                                    </td>
                                    <td className="px-3 py-4">
                                        <p className="text-sm font-semibold text-gray-800 dark:text-slate-200">{review.transactionStatus || "—"}</p>
                                        <p className={`mt-1 text-xs ${review.verificationStatus === "VERIFIED" ? "text-emerald-600 dark:text-emerald-300" : "text-amber-600 dark:text-amber-300"}`}>{review.verificationStatus || "Not verified"}</p>
                                    </td>
                                    <td className="px-3 py-4"><StatusBadge status={review.status} /></td>
                                    <td className="px-3 py-4 text-right">
                                        <button type="button" onClick={() => openReview(review)} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10">
                                            <Eye size={15} /> View
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 border-t border-gray-100 pt-4 dark:border-white/10">
                    <CustomPagination
                        currentPage={pagination.page}
                        totalItems={pagination.total}
                        pageSize={pagination.limit || PAGE_SIZE}
                        onPageChange={(page) => setPagination((current) => ({ ...current, page }))}
                        onPageSizeChange={() => {}}
                        pageSizes={[10]}
                        showPageSize={false}
                    />
                </div>
            </div>

            <ReviewDetails
                review={selectedReview}
                onClose={() => setSelectedReview(null)}
                onDecision={moderateReview}
                busy={busy}
            />
        </div>
    );
}

