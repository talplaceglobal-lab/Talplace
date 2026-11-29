
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  Clock3,
  CheckCircle2,
  XCircle,
  MapPin,
  Mail,
  Phone,
  CalendarDays,
  Building2,
  Eye,
  Check,
  X,
  ChevronDown,
  AlertCircle,
  FileText,
  BriefcaseBusiness,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Download,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const statusOptions = [
  "All Statuses",
  "PENDING",
  "APPROVED",
  "REJECTED",
];

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "AP"
  );
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}.`
    );
  }

  return data;
}

function StatusBadge({ status }) {
  const normalized = String(status || "PENDING").toUpperCase();

  const styles = {
    PENDING:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-800",
    APPROVED:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-800",
    REJECTED:
      "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-800",
  };

  const labels = {
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        styles[normalized] ||
        "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {labels[normalized] || normalized}
    </span>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, iconStyle }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-900 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#1d2d42] dark:text-white sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconStyle}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <Icon
        size={18}
        className="mt-0.5 shrink-0 text-gray-400 dark:text-slate-500"
      />
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-medium text-gray-800 dark:text-slate-100">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

export default function AdminAgentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");

  const [selectedApplication, setSelectedApplication] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [decisionApplication, setDecisionApplication] = useState(null);
  const [decision, setDecision] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const [documentUrl, setDocumentUrl] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);
  const [documentError, setDocumentError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await apiRequest("/api/admin/agent-applications");

      if (!Array.isArray(data.applications)) {
        throw new Error(
          "The server returned an invalid applications response."
        );
      }

      setApplications(
        data.applications.map((application) => ({
          ...application,
          id: String(application.id),
          fullName: application.fullName || "Unnamed Applicant",
          email: application.email || "Not provided",
          phone: application.phone || "Not provided",
          agency: application.agency || "",
          location: application.location || "Not provided",
          experience: application.experience || "Not provided",
          specialty: application.specialty || "Not provided",
          status: String(application.status || "PENDING").toUpperCase(),
          createdAt: application.createdAt || null,
          adminNote: application.adminNote || "",
        }))
      );
    } catch (error) {
      setLoadError(error.message || "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const stats = useMemo(
    () => ({
      total: applications.length,
      pending: applications.filter((item) => item.status === "PENDING").length,
      approved: applications.filter((item) => item.status === "APPROVED").length,
      rejected: applications.filter((item) => item.status === "REJECTED").length,
    }),
    [applications]
  );

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications.filter((application) => {
      const searchableValues = [
        application.id,
        application.fullName,
        application.email,
        application.phone,
        application.agency,
        application.location,
        application.specialty,
      ];

      const matchesSearch =
        !query ||
        searchableValues.some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "All Statuses" ||
        application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / pageSize)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedApplications = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredApplications.slice(
      startIndex,
      startIndex + pageSize
    );
  }, [filteredApplications, currentPage, pageSize]);

  // Remove temporary document URLs when they are no longer needed.
  const clearDocument = useCallback(() => {
    setDocumentUrl((currentUrl) => {
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      return "";
    });

    setDocumentType("");
    setDocumentError("");
    setDocumentLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      if (documentUrl) URL.revokeObjectURL(documentUrl);
    };
  }, [documentUrl]);

  async function viewApplication(application) {
    setSelectedApplication(application);
    setActionError("");
    setDetailsLoading(true);
    clearDocument();

    try {
      const data = await apiRequest(
        `/api/admin/agent-applications/${encodeURIComponent(application.id)}`
      );

      const details = data.application || data;

      setSelectedApplication((current) =>
        current?.id === application.id
          ? { ...current, ...details, id: String(details.id ?? application.id) }
          : current
      );
    } catch (error) {
      setActionError(error.message || "Could not load application details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  async function viewDocument(application) {
    setDocumentLoading(true);
    setDocumentError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin/agent-applications/${encodeURIComponent(
          application.id
        )}/document`,
        { credentials: "include" }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || "Unable to load the applicant's ID document."
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      clearDocument();
      setDocumentUrl(url);
      setDocumentType(
        response.headers.get("Content-Type") || blob.type || ""
      );
    } catch (error) {
      setDocumentError(error.message || "Unable to preview this document.");
    } finally {
      setDocumentLoading(false);
    }
  }

  function openDecision(application, selectedDecision) {
    setDecisionApplication(application);
    setDecision(selectedDecision);
    setAdminNote("");
    setActionError("");
    setNotice("");
  }

  async function submitDecision() {
    if (!decisionApplication || actionLoading) return;

    if (
      decision === "REJECTED" &&
      !adminNote.trim()
    ) {
      setActionError("Please provide a reason for rejecting this application.");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setNotice("");

    try {
      await apiRequest(
        `/api/admin/agent-applications/${encodeURIComponent(
          decisionApplication.id
        )}/decision`,
        {
          method: "PATCH",
          body: JSON.stringify({
            decision,
            adminNote: adminNote.trim(),
          }),
        }
      );

      const applicantName = decisionApplication.fullName;

      setApplications((current) =>
        current.map((application) =>
          application.id === decisionApplication.id
            ? {
                ...application,
                status: decision,
                adminNote: adminNote.trim(),
              }
            : application
        )
      );

      setSelectedApplication((current) =>
        current?.id === decisionApplication.id
          ? {
              ...current,
              status: decision,
              adminNote: adminNote.trim(),
            }
          : current
      );

      setDecisionApplication(null);
      setNotice(
        decision === "APPROVED"
          ? `${applicantName}'s application has been approved. The applicant's account has been promoted to agent.`
          : `${applicantName}'s application has been rejected.`
      );

      // Refresh to keep the list in sync with the database.
      fetchApplications();
    } catch (error) {
      setActionError(
        error.message || "The application decision could not be saved."
      );
    } finally {
      setActionLoading(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("All Statuses");
    setCurrentPage(1);
  }

  function closeDetails() {
    setSelectedApplication(null);
    clearDocument();
  }

  return (
    <div className="min-h-screen min-w-0 space-y-6 text-slate-900 transition-colors duration-300 dark:text-slate-100">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
            <BriefcaseBusiness size={16} />
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#034361] dark:text-sky-400">
              Agent Applications
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1d2d42] dark:text-white sm:text-3xl">
            Agent Applications
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Review submitted applications and decide who can become a verified TALPLACE agent.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <CalendarDays size={16} />
          {new Date().toLocaleDateString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>

      {/* Success feedback */}
      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Action error */}
      {actionError && !decisionApplication && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
            className="rounded p-1"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Applications"
          value={stats.total}
          subtitle="All submitted applications"
          icon={Users}
          iconStyle="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400"
        />
        <StatCard
          title="Pending Review"
          value={stats.pending}
          subtitle="Waiting for admin decision"
          icon={Clock3}
          iconStyle="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
        />
        <StatCard
          title="Approved"
          value={stats.approved}
          subtitle="Approved agent applications"
          icon={CheckCircle2}
          iconStyle="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
        />
        <StatCard
          title="Rejected"
          value={stats.rejected}
          subtitle="Applications not approved"
          icon={XCircle}
          iconStyle="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
        />
      </div>

      {/* Applications table */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-gray-200 p-4 dark:border-slate-700 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1d2d42] dark:text-white">
                Submitted Applications
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {loading
                  ? "Loading applications..."
                  : `${filteredApplications.length} ${
                      filteredApplications.length === 1
                        ? "application"
                        : "applications"
                    } found`}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search applicants..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <label className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status === "All Statuses"
                        ? status
                        : status.charAt(0) + status.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 px-5 py-16 text-center">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#034361] dark:text-sky-400"
            />
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Loading agent applications...
            </p>
          </div>
        )}

        {/* Load error */}
        {!loading && loadError && (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle size={23} />
            </div>
            <p className="mt-3 font-semibold text-gray-800 dark:text-white">
              Could not load applications
            </p>
            <p className="mt-2 max-w-lg text-sm text-gray-500 dark:text-slate-400">
              {loadError}
            </p>
            <button
              onClick={fetchApplications}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#02344b]"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {/* Table */}
        {!loading && !loadError && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/80 dark:border-slate-700 dark:bg-slate-800/80">
                    {[
                      "Applicant",
                      "Contact / Location",
                      "Agency / Specialty",
                      "Experience",
                      "Submitted",
                      "Status",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {paginatedApplications.map((application) => (
                    <tr
                      key={application.id}
                      className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e9f2f5] text-sm font-bold text-[#034361] dark:bg-sky-500/15 dark:text-sky-300">
                            {getInitials(application.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1d2d42] dark:text-white">
                              {application.fullName}
                            </p>
                            <p className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                              Application #{application.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-slate-300">
                          <Mail size={14} className="shrink-0 text-gray-400" />
                          {application.email}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                          <MapPin size={13} className="shrink-0" />
                          {application.location}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-gray-800 dark:text-slate-200">
                          {application.agency || "Independent"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                          {application.specialty}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                        {application.experience}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                        {formatDate(application.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={application.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => viewApplication(application)}
                            title="View application"
                            aria-label={`View ${application.fullName}'s application`}
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#034361] dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-800 dark:hover:bg-sky-500/10 dark:hover:text-sky-300"
                          >
                            <Eye size={16} />
                          </button>

                          {application.status === "PENDING" && (
                            <>
                              <button
                                onClick={() =>
                                  openDecision(application, "APPROVED")
                                }
                                title="Approve application"
                                aria-label={`Approve ${application.fullName}`}
                                className="rounded-lg border border-emerald-200 p-2 text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                              >
                                <Check size={16} />
                              </button>

                              <button
                                onClick={() =>
                                  openDecision(application, "REJECTED")
                                }
                                title="Reject application"
                                aria-label={`Reject ${application.fullName}`}
                                className="rounded-lg border border-rose-200 p-2 text-rose-600 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-500/10"
                              >
                                <X size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredApplications.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-16 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                          <FileText size={23} />
                        </div>
                        <p className="mt-3 font-semibold text-gray-800 dark:text-white">
                          No applications found
                        </p>
                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                          There are no applications matching your search or filter.
                        </p>
                        <button
                          onClick={resetFilters}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <RotateCcw size={14} />
                          Reset filters
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-100 px-4 py-3 dark:border-slate-700 sm:px-5">
              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredApplications.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(Number(size));
                  setCurrentPage(1);
                }}
                pageSizes={[5, 10, 20, 50, 100]}
                showPageSize={true}
                showSummary={true}
              />
            </div>

            <div className="flex flex-col gap-2 border-t border-gray-100 px-5 py-4 text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Showing {paginatedApplications.length} of{" "}
                {filteredApplications.length} filtered applications (
                {applications.length} total)
              </span>
              <span>TALPLACE · Agent Applications</span>
            </div>
          </>
        )}
      </section>

      {/* Application details modal */}
      {selectedApplication && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1725]/60 p-3 backdrop-blur-sm sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-modal-title"
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900 sm:px-6">
              <div>
                <h2
                  id="application-modal-title"
                  className="text-lg font-bold text-[#1d2d42] dark:text-white"
                >
                  Application Details
                </h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  Application #{selectedApplication.id}
                </p>
              </div>
              <button
                onClick={closeDetails}
                aria-label="Close application details"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              {detailsLoading && (
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                  <LoaderCircle size={17} className="animate-spin" />
                  Loading full application details...
                </div>
              )}

              <div className="flex flex-col gap-4 rounded-2xl bg-gray-50 p-5 dark:bg-slate-800 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#e9f2f5] text-xl font-bold text-[#034361] dark:bg-sky-500/15 dark:text-sky-300">
                  {getInitials(selectedApplication.fullName)}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-xl font-bold text-[#1d2d42] dark:text-white">
                    {selectedApplication.fullName}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                    {selectedApplication.agency || "Independent Agent"}
                  </p>
                  <div className="mt-3">
                    <StatusBadge status={selectedApplication.status} />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-4 text-sm font-bold text-gray-800 dark:text-white">
                  Applicant Information
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailRow
                    icon={Mail}
                    label="Email address"
                    value={selectedApplication.email}
                  />
                  <DetailRow
                    icon={Phone}
                    label="Phone number"
                    value={selectedApplication.phone}
                  />
                  <DetailRow
                    icon={MapPin}
                    label="Location"
                    value={selectedApplication.location}
                  />
                  <DetailRow
                    icon={Building2}
                    label="Agency"
                    value={selectedApplication.agency || "Independent"}
                  />
                  <DetailRow
                    icon={BriefcaseBusiness}
                    label="Experience"
                    value={selectedApplication.experience}
                  />
                  <DetailRow
                    icon={ShieldCheck}
                    label="Specialty"
                    value={selectedApplication.specialty}
                  />
                  <DetailRow
                    icon={CalendarDays}
                    label="Date submitted"
                    value={formatDate(selectedApplication.createdAt)}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-slate-700">
                <h4 className="text-sm font-bold text-gray-800 dark:text-white">
                  Applicant Bio
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600 dark:text-slate-300">
                  {selectedApplication.bio || "No bio provided."}
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-slate-700">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 dark:text-white">
                      Identity Verification
                    </h4>
                    <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                      Submitted identity document. Handle this information as confidential.
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#034361] dark:text-sky-300">
                    <ShieldCheck size={15} />
                    Private document
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailRow
                    icon={FileText}
                    label="ID type"
                    value={selectedApplication.idType}
                  />
                  <DetailRow
                    icon={ShieldCheck}
                    label="ID number"
                    value={selectedApplication.idNumber}
                  />
                </div>

                <button
                  onClick={() => viewDocument(selectedApplication)}
                  disabled={documentLoading}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#034361]/20 bg-[#034361]/5 px-4 py-2.5 text-sm font-semibold text-[#034361] transition hover:bg-[#034361]/10 disabled:cursor-not-allowed disabled:opacity-50 dark:border-sky-800 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
                >
                  {documentLoading ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Eye size={16} />
                  )}
                  {documentLoading ? "Loading document..." : "View ID document"}
                </button>

                {documentError && (
                  <p className="mt-3 text-sm text-rose-600 dark:text-rose-300">
                    {documentError}
                  </p>
                )}

                {documentUrl && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 dark:border-slate-700">
                    <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                      <span className="text-xs font-semibold text-gray-600 dark:text-slate-300">
                        Document preview
                      </span>
                      <a
                        href={documentUrl}
                        download={`agent-application-${selectedApplication.id}-document`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#034361] hover:underline dark:text-sky-300"
                      >
                        <Download size={14} />
                        Download
                      </a>
                    </div>

                    {documentType.includes("pdf") ? (
                      <iframe
                        src={documentUrl}
                        title="Applicant identity document"
                        className="h-[450px] w-full bg-white"
                      />
                    ) : documentType.startsWith("image/") ? (
                      <img
                        src={documentUrl}
                        alt="Applicant identity document"
                        className="max-h-[450px] w-full bg-gray-100 object-contain dark:bg-slate-800"
                      />
                    ) : (
                      <div className="p-4 text-sm text-gray-600 dark:text-slate-300">
                        This file type cannot be previewed here. Use Download to view it.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {selectedApplication.adminNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Admin review note
                  </h4>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-800 dark:text-amber-300">
                    {selectedApplication.adminNote}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4 dark:border-slate-700">
                {selectedApplication.status === "PENDING" && (
                  <>
                    <button
                      onClick={() =>
                        openDecision(selectedApplication, "REJECTED")
                      }
                      className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-500/10"
                    >
                      Reject application
                    </button>
                    <button
                      onClick={() =>
                        openDecision(selectedApplication, "APPROVED")
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <Check size={16} />
                      Approve application
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve / reject confirmation */}
      {decisionApplication && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) {
              setDecisionApplication(null);
              setActionError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:p-6"
          >
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full ${
                decision === "APPROVED"
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
              }`}
            >
              {decision === "APPROVED" ? (
                <CheckCircle2 size={22} />
              ) : (
                <AlertCircle size={22} />
              )}
            </div>

            <h2
              id="decision-title"
              className="mt-4 text-lg font-bold text-[#1d2d42] dark:text-white"
            >
              {decision === "APPROVED"
                ? "Approve this application?"
                : "Reject this application?"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-slate-400">
              {decision === "APPROVED" ? (
                <>
                  Approving{" "}
                  <strong className="text-gray-800 dark:text-slate-100">
                    {decisionApplication.fullName}
                  </strong>{" "}
                  will create or update their agent profile, verify the profile,
                  and change their account role to AGENT.
                </>
              ) : (
                <>
                  You are about to reject{" "}
                  <strong className="text-gray-800 dark:text-slate-100">
                    {decisionApplication.fullName}
                  </strong>
                  's application. Please provide a reason for the decision.
                </>
              )}
            </p>

            <div className="mt-5">
              <label
                htmlFor="admin-note"
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200"
              >
                {decision === "APPROVED"
                  ? "Admin note (optional)"
                  : "Reason for rejection"}
                {decision === "REJECTED" && (
                  <span className="text-rose-500"> *</span>
                )}
              </label>
              <textarea
                id="admin-note"
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                rows={4}
                placeholder={
                  decision === "APPROVED"
                    ? "Add an optional note..."
                    : "Explain why this application is being rejected..."
                }
                className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            {actionError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {actionError}
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => {
                  setDecisionApplication(null);
                  setActionError("");
                }}
                disabled={actionLoading}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                onClick={submitDecision}
                disabled={actionLoading}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  decision === "APPROVED"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {actionLoading && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                {actionLoading
                  ? "Saving..."
                  : decision === "APPROVED"
                    ? "Confirm approval"
                    : "Confirm rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
