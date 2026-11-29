"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    Search,
    RefreshCw,
    Eye,
    CheckCircle2,
    XCircle,
    Clock3,
    ShieldCheck,
    Ban,
    RotateCcw,
    X,
    FileText,
    Image as ImageIcon,
    Users,
    MapPin,
    Mail,
    Phone,
    Globe,
    CalendarDays,
    AlertCircle,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
} from "lucide-react";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const PAGE_SIZE = 15;

const STATUS_OPTIONS = [
    { value: "PENDING_REVIEW", label: "Pending review" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "SUSPENDED", label: "Suspended" },
    { value: "ALL", label: "All companies" },
];

const STATUS_STYLES = {
    PENDING_REVIEW: "bg-amber-50 text-amber-700 ring-amber-200",
    APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    REJECTED: "bg-red-50 text-red-700 ring-red-200",
    SUSPENDED: "bg-slate-100 text-slate-700 ring-slate-200",
};

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
}

function formatFileSize(bytes) {
    const size = Number(bytes);

    if (!Number.isFinite(size) || size <= 0) return "Unknown size";
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function StatusBadge({ status }) {
    const labels = {
        PENDING_REVIEW: "Pending review",
        APPROVED: "Approved",
        REJECTED: "Rejected",
        SUSPENDED: "Suspended",
    };

    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                STATUS_STYLES[status] || "bg-gray-100 text-gray-700 ring-gray-200"
            }`}
        >
            {labels[status] || status || "Unknown"}
        </span>
    );
}

function StatCard({ label, value, icon: Icon, description }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        {label}
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                        {Number(value || 0).toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {description}
                    </p>
                </div>
                <div className="rounded-lg bg-[#F7F3E8] p-3 text-[#9B7A25]">
                    <Icon size={21} />
                </div>
            </div>
        </div>
    );
}

function DetailRow({ label, value, icon: Icon }) {
    return (
        <div className="flex gap-3 border-b border-gray-100 py-3 last:border-0 dark:border-gray-800">
            {Icon && (
                <Icon
                    size={17}
                    className="mt-0.5 shrink-0 text-gray-400"
                />
            )}
            <div className="min-w-0 flex-1">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {label}
                </p>
                <p className="mt-1 break-words text-sm font-medium text-gray-800 dark:text-gray-200">
                    {value || "Not provided"}
                </p>
            </div>
        </div>
    );
}

async function apiRequest(path, options = {}) {
    const isFormData =
        typeof FormData !== "undefined" &&
        options.body instanceof FormData;

    const response = await fetch(`${API_BASE_URL}${path}`, {
        credentials: "include",
        ...options,
        headers: {
            ...(isFormData ? {} : { "Content-Type": "application/json" }),
            ...options.headers,
        },
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await response.json()
        : {};

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "The request could not be completed.");
    }

    return data;
}

export default function CompanyManagementPage() {
    const [companies, setCompanies] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        suspended: 0,
    });

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [notice, setNotice] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("PENDING_REVIEW");
    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
    });

    const [selectedCompany, setSelectedCompany] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState("");
    const [companyDetails, setCompanyDetails] = useState(null);

    const [documentLoading, setDocumentLoading] = useState("");
    const [documentError, setDocumentError] = useState("");
    const [documentPreview, setDocumentPreview] = useState(null);

    const [decisionCompany, setDecisionCompany] = useState(null);
    const [decision, setDecision] = useState("");
    const [rejectionReason, setRejectionReason] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState("");

    const fetchCompanies = useCallback(
        async ({ silent = false } = {}) => {
            if (silent) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setLoadError("");

            try {
                const params = new URLSearchParams({
                    status: statusFilter,
                    search: search.trim(),
                    page: String(currentPage),
                    limit: String(PAGE_SIZE),
                });

                const [listData, allData, pendingData, approvedData, rejectedData, suspendedData] =
                    await Promise.all([
                        apiRequest(`/api/admin/companies?${params.toString()}`),
                        apiRequest("/api/admin/companies?status=ALL&page=1&limit=1"),
                        apiRequest("/api/admin/companies?status=PENDING_REVIEW&page=1&limit=1"),
                        apiRequest("/api/admin/companies?status=APPROVED&page=1&limit=1"),
                        apiRequest("/api/admin/companies?status=REJECTED&page=1&limit=1"),
                        apiRequest("/api/admin/companies?status=SUSPENDED&page=1&limit=1"),
                    ]);

                setCompanies(Array.isArray(listData.companies) ? listData.companies : []);
                setPagination(
                    listData.pagination || {
                        page: currentPage,
                        limit: PAGE_SIZE,
                        total: 0,
                        totalPages: 0,
                    }
                );

                setStats({
                    total: allData.pagination?.total || 0,
                    pending: pendingData.pagination?.total || 0,
                    approved: approvedData.pagination?.total || 0,
                    rejected: rejectedData.pagination?.total || 0,
                    suspended: suspendedData.pagination?.total || 0,
                });
            } catch (error) {
                setLoadError(error.message || "Unable to load companies.");
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [statusFilter, search, currentPage]
    );

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCompanies();
        }, 250);

        return () => clearTimeout(timer);
    }, [fetchCompanies]);

    const openCompanyDetails = async (company) => {
        setSelectedCompany(company);
        setCompanyDetails(null);
        setDetailsError("");
        setDetailsLoading(true);

        try {
            const data = await apiRequest(
                `/api/admin/companies/${encodeURIComponent(company.id)}`
            );

            setCompanyDetails({
                company: data.company,
                documents: Array.isArray(data.documents) ? data.documents : [],
                members: Array.isArray(data.members) ? data.members : [],
            });
        } catch (error) {
            setDetailsError(error.message || "Unable to load company details.");
        } finally {
            setDetailsLoading(false);
        }
    };

    const closeCompanyDetails = () => {
        setSelectedCompany(null);
        setCompanyDetails(null);
        setDetailsError("");
        setDocumentError("");

        if (documentPreview?.url) {
            URL.revokeObjectURL(documentPreview.url);
        }

        setDocumentPreview(null);
    };

    const viewDocument = async (document) => {
        if (!selectedCompany) return;

        setDocumentLoading(document.id);
        setDocumentError("");

        if (documentPreview?.url) {
            URL.revokeObjectURL(documentPreview.url);
        }

        setDocumentPreview(null);

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/admin/companies/${encodeURIComponent(
                    selectedCompany.id
                )}/documents/${encodeURIComponent(document.id)}`,
                { credentials: "include" }
            );

            if (!response.ok) {
                let message = "Unable to open this document.";

                try {
                    const data = await response.json();
                    message = data.message || message;
                } catch {
                    // Keep the fallback message.
                }

                throw new Error(message);
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            setDocumentPreview({
                url,
                name: document.originalFileName,
                mimeType: document.mimeType,
            });
        } catch (error) {
            setDocumentError(error.message || "Unable to open this document.");
        } finally {
            setDocumentLoading("");
        }
    };

    const closeDocumentPreview = () => {
        if (documentPreview?.url) {
            URL.revokeObjectURL(documentPreview.url);
        }

        setDocumentPreview(null);
        setDocumentError("");
    };

    useEffect(() => {
        return () => {
            if (documentPreview?.url) {
                URL.revokeObjectURL(documentPreview.url);
            }
        };
    }, [documentPreview]);

    const openDecision = (company, nextDecision) => {
        setDecisionCompany(company);
        setDecision(nextDecision);
        setRejectionReason("");
        setActionError("");
    };

    const closeDecision = () => {
        if (actionLoading) return;

        setDecisionCompany(null);
        setDecision("");
        setRejectionReason("");
        setActionError("");
    };

    const submitDecision = async () => {
        if (!decisionCompany || !decision) return;

        if (decision === "REJECTED" && !rejectionReason.trim()) {
            setActionError("Please provide a reason for rejecting this company.");
            return;
        }

        setActionLoading(true);
        setActionError("");

        try {
            await apiRequest(
                `/api/admin/companies/${encodeURIComponent(
                    decisionCompany.id
                )}/review`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        decision,
                        rejectionReason:
                            decision === "REJECTED"
                                ? rejectionReason.trim()
                                : "",
                    }),
                }
            );

            setNotice(
                decision === "APPROVED"
                    ? "Company approved successfully."
                    : "Company rejected successfully."
            );

            setDecisionCompany(null);
            setDecision("");
            setRejectionReason("");

            if (selectedCompany?.id === decisionCompany.id) {
                closeCompanyDetails();
            }

            await fetchCompanies({ silent: true });
        } catch (error) {
            setActionError(error.message || "Unable to process this decision.");
        } finally {
            setActionLoading(false);
        }
    };

    const updateCompanyStatus = async (company, action) => {
        const label = action === "SUSPEND" ? "suspend" : "reinstate";

        const confirmed = window.confirm(
            `Are you sure you want to ${label} ${company.name}?`
        );

        if (!confirmed) return;

        setActionLoading(true);
        setLoadError("");
        setNotice("");

        try {
            await apiRequest(
                `/api/admin/companies/${encodeURIComponent(company.id)}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ action }),
                }
            );

            setNotice(
                action === "SUSPEND"
                    ? "Company suspended successfully."
                    : "Company reinstated successfully."
            );

            if (selectedCompany?.id === company.id) {
                closeCompanyDetails();
            }

            await fetchCompanies({ silent: true });
        } catch (error) {
            setLoadError(error.message || "Unable to update company status.");
        } finally {
            setActionLoading(false);
        }
    };

    const showingRange = useMemo(() => {
        if (!pagination.total) return "Showing 0 companies";

        const start = (pagination.page - 1) * pagination.limit + 1;
        const end = Math.min(
            pagination.page * pagination.limit,
            pagination.total
        );

        return `Showing ${start}–${end} of ${pagination.total} companies`;
    }, [pagination]);

    const getDocumentLabel = (type) => {
        if (type === "REGISTRATION_CERTIFICATE") {
            return "Registration certificate";
        }

        if (type === "SUPPORTING_PROOF") {
            return "Supporting proof";
        }

        return type || "Company document";
    };

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8 dark:bg-gray-950">
            <div className="mx-auto max-w-7xl">
                <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-[#F7F3E8] p-3 text-[#9B7A25]">
                                <Building2 size={25} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                                    Company Management
                                </h1>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    Review company registrations and manage approved companies.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => fetchCompanies({ silent: true })}
                        disabled={refreshing || loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                {notice && (
                    <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <span className="flex items-center gap-2">
                            <CheckCircle2 size={17} />
                            {notice}
                        </span>
                        <button
                            type="button"
                            onClick={() => setNotice("")}
                            aria-label="Dismiss notification"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <StatCard
                        label="Total companies"
                        value={stats.total}
                        icon={Building2}
                        description="All registrations"
                    />
                    <StatCard
                        label="Pending review"
                        value={stats.pending}
                        icon={Clock3}
                        description="Awaiting admin decision"
                    />
                    <StatCard
                        label="Approved"
                        value={stats.approved}
                        icon={ShieldCheck}
                        description="Approved companies"
                    />
                    <StatCard
                        label="Rejected"
                        value={stats.rejected}
                        icon={XCircle}
                        description="Rejected applications"
                    />
                    <StatCard
                        label="Suspended"
                        value={stats.suspended}
                        icon={Ban}
                        description="Temporarily inactive"
                    />
                </div>

                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex flex-col gap-4 border-b border-gray-200 p-4 dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="font-semibold text-gray-900 dark:text-white">
                                Registered companies
                            </h2>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                Review submitted company information and documents.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Search company or applicant..."
                                    className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-800 outline-none transition focus:border-[#B69A50] focus:ring-2 focus:ring-[#B69A50]/20 sm:w-72 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                                />
                            </div>

                            <select
                                value={statusFilter}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#B69A50] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                            >
                                {STATUS_OPTIONS.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {loadError && (
                        <div className="m-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            <span>{loadError}</span>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                            <LoaderCircle size={21} className="animate-spin" />
                            Loading companies...
                        </div>
                    ) : companies.length === 0 ? (
                        <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
                            <div className="mb-4 rounded-full bg-gray-100 p-5 text-gray-400 dark:bg-gray-800">
                                <Building2 size={30} />
                            </div>
                            <h3 className="font-semibold text-gray-800 dark:text-white">
                                No companies found
                            </h3>
                            <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
                                {search
                                    ? "Try a different search term."
                                    : statusFilter === "PENDING_REVIEW"
                                      ? "There are no company registrations waiting for review."
                                      : "No companies match this status filter yet."}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] text-left">
                                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                                        <tr>
                                            <th className="px-5 py-4 font-semibold">
                                                Company
                                            </th>
                                            <th className="px-5 py-4 font-semibold">
                                                Contact / Location
                                            </th>
                                            <th className="px-5 py-4 font-semibold">
                                                Submitted by
                                            </th>
                                            <th className="px-5 py-4 font-semibold">
                                                Submitted
                                            </th>
                                            <th className="px-5 py-4 font-semibold">
                                                Status
                                            </th>
                                            <th className="px-5 py-4 text-right font-semibold">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {companies.map((company) => (
                                            <tr
                                                key={company.id}
                                                className="transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F7F3E8] text-[#9B7A25]">
                                                            <Building2 size={20} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="max-w-56 truncate text-sm font-semibold text-gray-900 dark:text-white">
                                                                {company.name}
                                                            </p>
                                                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                                {company.registrationNumber ||
                                                                    "No registration number"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="text-sm text-gray-800 dark:text-gray-200">
                                                        {company.email || "No email"}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                        {[company.city, company.state, company.country]
                                                            .filter(Boolean)
                                                            .join(", ") || "Location not provided"}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                        {company.creatorName || "Unknown"}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                        {company.creatorEmail || "—"}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">
                                                    {formatDate(company.submittedAt)}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <StatusBadge status={company.status} />
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openCompanyDetails(company)}
                                                            title="View company details"
                                                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                                        >
                                                            <Eye size={15} />
                                                            View
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {showingRange}
                                </p>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={currentPage <= 1}
                                        onClick={() =>
                                            setCurrentPage((page) => Math.max(1, page - 1))
                                        }
                                        className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft size={17} />
                                    </button>
                                    <span className="px-2 text-sm text-gray-600 dark:text-gray-300">
                                        Page {pagination.page || currentPage} of{" "}
                                        {Math.max(1, pagination.totalPages || 1)}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={
                                            currentPage >= (pagination.totalPages || 1)
                                        }
                                        onClick={() =>
                                            setCurrentPage((page) =>
                                                Math.min(
                                                    pagination.totalPages || 1,
                                                    page + 1
                                                )
                                            )
                                        }
                                        className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                        aria-label="Next page"
                                    >
                                        <ChevronRight size={17} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {selectedCompany && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
                    <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900">
                        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4 sm:px-6 dark:border-gray-800">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="rounded-xl bg-[#F7F3E8] p-3 text-[#9B7A25]">
                                    <Building2 size={23} />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="truncate text-lg font-bold text-gray-900 dark:text-white">
                                        {selectedCompany.name}
                                    </h2>
                                    <div className="mt-1">
                                        <StatusBadge
                                            status={
                                                companyDetails?.company?.status ||
                                                selectedCompany.status
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeCompanyDetails}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                                aria-label="Close company details"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="overflow-y-auto p-5 sm:p-6">
                            {detailsLoading ? (
                                <div className="flex min-h-60 items-center justify-center gap-3 text-sm text-gray-500">
                                    <LoaderCircle size={21} className="animate-spin" />
                                    Loading company details...
                                </div>
                            ) : detailsError ? (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                                    {detailsError}
                                </div>
                            ) : companyDetails ? (
                                <div className="space-y-7">
                                    <section>
                                        <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                                            Company information
                                        </h3>
                                        <div className="grid gap-x-8 sm:grid-cols-2">
                                            <DetailRow
                                                label="Company name"
                                                value={companyDetails.company.name}
                                                icon={Building2}
                                            />
                                            <DetailRow
                                                label="Registration number"
                                                value={companyDetails.company.registrationNumber}
                                                icon={FileText}
                                            />
                                            <DetailRow
                                                label="Company email"
                                                value={companyDetails.company.email}
                                                icon={Mail}
                                            />
                                            <DetailRow
                                                label="Phone number"
                                                value={companyDetails.company.phone}
                                                icon={Phone}
                                            />
                                            <DetailRow
                                                label="Website"
                                                value={companyDetails.company.website}
                                                icon={Globe}
                                            />
                                            <DetailRow
                                                label="Address"
                                                value={companyDetails.company.address}
                                                icon={MapPin}
                                            />
                                            <DetailRow
                                                label="City"
                                                value={companyDetails.company.city}
                                            />
                                            <DetailRow
                                                label="State"
                                                value={companyDetails.company.state}
                                            />
                                            <DetailRow
                                                label="Country"
                                                value={companyDetails.company.country}
                                            />
                                            <DetailRow
                                                label="Submitted"
                                                value={formatDate(companyDetails.company.submittedAt)}
                                                icon={CalendarDays}
                                            />
                                        </div>

                                        {companyDetails.company.description && (
                                            <div className="mt-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                    Company description
                                                </p>
                                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700 dark:text-gray-200">
                                                    {companyDetails.company.description}
                                                </p>
                                            </div>
                                        )}
                                    </section>

                                    <section>
                                        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                                            <Users size={17} />
                                            Registration owner and members
                                        </h3>

                                        <div className="space-y-2">
                                            {companyDetails.members.map((member) => (
                                                <div
                                                    key={member.id}
                                                    className="flex flex-col justify-between gap-2 rounded-lg border border-gray-200 p-3 sm:flex-row sm:items-center dark:border-gray-700"
                                                >
                                                    <div>
                                                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                                            {member.name || "Unnamed user"}
                                                        </p>
                                                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                            {member.email} · {member.accountRole}
                                                        </p>
                                                    </div>
                                                    <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                                        {member.role}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </section>

                                    <section>
                                        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                                            <FileText size={17} />
                                            Submitted documents
                                        </h3>

                                        {companyDetails.documents.length === 0 ? (
                                            <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                                No documents were found for this company.
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {companyDetails.documents.map((document) => (
                                                    <div
                                                        key={document.id}
                                                        className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center dark:border-gray-700"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <div className="rounded-lg bg-gray-100 p-2.5 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                {document.mimeType?.startsWith("image/") ? (
                                                                    <ImageIcon size={20} />
                                                                ) : (
                                                                    <FileText size={20} />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                                                    {getDocumentLabel(document.type)}
                                                                </p>
                                                                <p className="mt-1 break-all text-xs text-gray-500 dark:text-gray-400">
                                                                    {document.originalFileName}
                                                                </p>
                                                                <p className="mt-1 text-xs text-gray-400">
                                                                    {formatFileSize(document.fileSize)}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => viewDocument(document)}
                                                            disabled={documentLoading === document.id}
                                                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                                        >
                                                            {documentLoading === document.id ? (
                                                                <LoaderCircle size={15} className="animate-spin" />
                                                            ) : (
                                                                <Eye size={15} />
                                                            )}
                                                            View document
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {documentError && (
                                            <p className="mt-3 text-sm text-red-600 dark:text-red-400">
                                                {documentError}
                                            </p>
                                        )}
                                    </section>

                                    {companyDetails.company.rejectionReason && (
                                        <section className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                                            <h3 className="text-sm font-bold text-red-800 dark:text-red-300">
                                                Rejection reason
                                            </h3>
                                            <p className="mt-2 whitespace-pre-wrap text-sm text-red-700 dark:text-red-300">
                                                {companyDetails.company.rejectionReason}
                                            </p>
                                        </section>
                                    )}

                                    <section className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                                        <h3 className="mb-2 text-sm font-bold text-gray-900 dark:text-white">
                                            Review information
                                        </h3>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                    Reviewed by
                                                </p>
                                                <p className="mt-1 text-sm text-gray-800 dark:text-gray-200">
                                                    {companyDetails.company.reviewerName || "Not reviewed"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                    Review date
                                                </p>
                                                <p className="mt-1 text-sm text-gray-800 dark:text-gray-200">
                                                    {formatDate(companyDetails.company.reviewedAt)}
                                                </p>
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            ) : null}
                        </div>

                        {companyDetails && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-800">
                                <div className="flex flex-wrap gap-2">
                                    {companyDetails.company.status === "PENDING_REVIEW" && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openDecision(companyDetails.company, "REJECTED")
                                                }
                                                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
                                            >
                                                <XCircle size={16} />
                                                Reject
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openDecision(companyDetails.company, "APPROVED")
                                                }
                                                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                                            >
                                                <CheckCircle2 size={16} />
                                                Approve company
                                            </button>
                                        </>
                                    )}

                                    {companyDetails.company.status === "APPROVED" && (
                                        <button
                                            type="button"
                                            disabled={actionLoading}
                                            onClick={() =>
                                                updateCompanyStatus(companyDetails.company, "SUSPEND")
                                            }
                                            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                                        >
                                            <Ban size={16} />
                                            Suspend company
                                        </button>
                                    )}

                                    {companyDetails.company.status === "SUSPENDED" && (
                                        <button
                                            type="button"
                                            disabled={actionLoading}
                                            onClick={() =>
                                                updateCompanyStatus(companyDetails.company, "REINSTATE")
                                            }
                                            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                        >
                                            <RotateCcw size={16} />
                                            Reinstate company
                                        </button>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={closeCompanyDetails}
                                    className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                >
                                    Close
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {decisionCompany && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                    {decision === "APPROVED"
                                        ? "Approve company registration"
                                        : "Reject company registration"}
                                </h2>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    {decisionCompany.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeDecision}
                                disabled={actionLoading}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
                                aria-label="Close decision dialog"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {decision === "APPROVED" ? (
                            <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                                This will approve the company registration. It will not verify the creator as an agent or change the user&apos;s account role.
                            </div>
                        ) : (
                            <div className="mt-5">
                                <label
                                    htmlFor="company-rejection-reason"
                                    className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-200"
                                >
                                    Reason for rejection
                                    <span className="ml-1 text-red-600">*</span>
                                </label>
                                <textarea
                                    id="company-rejection-reason"
                                    rows={5}
                                    maxLength={5000}
                                    value={rejectionReason}
                                    onChange={(event) =>
                                        setRejectionReason(event.target.value)
                                    }
                                    placeholder="Explain why this company registration is being rejected..."
                                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-800 outline-none focus:border-[#B69A50] focus:ring-2 focus:ring-[#B69A50]/20 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                                />
                                <p className="mt-1 text-right text-xs text-gray-400">
                                    {rejectionReason.length}/5000
                                </p>
                            </div>
                        )}

                        {actionError && (
                            <p className="mt-3 flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                                <AlertCircle size={16} />
                                {actionError}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={closeDecision}
                                disabled={actionLoading}
                                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={submitDecision}
                                disabled={
                                    actionLoading ||
                                    (decision === "REJECTED" && !rejectionReason.trim())
                                }
                                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                                    decision === "APPROVED"
                                        ? "bg-emerald-600 hover:bg-emerald-700"
                                        : "bg-red-600 hover:bg-red-700"
                                }`}
                            >
                                {actionLoading && (
                                    <LoaderCircle size={16} className="animate-spin" />
                                )}
                                {decision === "APPROVED"
                                    ? "Confirm approval"
                                    : "Confirm rejection"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {documentPreview && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 sm:p-6">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white dark:bg-gray-900">
                        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                    {documentPreview.name}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Private company document
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <a
                                    href={documentPreview.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    title="Open in new tab"
                                >
                                    <ExternalLink size={17} />
                                </a>
                                <button
                                    type="button"
                                    onClick={closeDocumentPreview}
                                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                                    aria-label="Close document preview"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="min-h-[50vh] flex-1 overflow-auto bg-gray-100 p-2 dark:bg-gray-950">
                            {documentPreview.mimeType === "application/pdf" ? (
                                <iframe
                                    src={documentPreview.url}
                                    title={documentPreview.name}
                                    className="h-[75vh] w-full rounded-lg bg-white"
                                />
                            ) : documentPreview.mimeType?.startsWith("image/") ? (
                                <div className="flex min-h-[50vh] items-center justify-center">
                                    <img
                                        src={documentPreview.url}
                                        alt={documentPreview.name}
                                        className="max-h-[78vh] max-w-full rounded-lg object-contain"
                                    />
                                </div>
                            ) : (
                                <p className="p-8 text-center text-sm text-gray-600">
                                    This file type cannot be previewed.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
