"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShieldCheck,
  Clock3,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  MapPin,
  Mail,
  Phone,
  CalendarDays,
  FileText,
  UserRound,
  Building2,
  Check,
  ChevronDown,
} from "lucide-react";
import CustomPagination from "@/component/admin/CustomPagination";


const statusStyles = {
  Pending:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  Approved:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  Rejected:
    "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
};



function formatSubmittedDate(value) {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not provided";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status] || statusStyles.Pending
        }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
        </div>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function ReviewModal({ request, onClose, onDecision }) {
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  if (!request) return null;

  const isPending = request.status === "Pending";

  function rejectRequest() {
    if (!rejectionReason.trim()) return;

    onDecision(request.id, "Rejected", rejectionReason.trim());
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl dark:bg-[#102033]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Review verification
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Request ID: {request.id}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close verification details"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#034361]/10 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
              {request.role === "Agent" ? (
                <UserRound size={27} />
              ) : (
                <Building2 size={27} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="break-words text-xl font-bold text-gray-900 dark:text-white">
                {request.name}
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {request.role}
              </p>
              <div className="mt-2">
                <StatusBadge status={request.status} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                label: "Email address",
                value: request.email,
                icon: Mail,
              },
              {
                label: "Phone number",
                value: request.phone,
                icon: Phone,
              },
              {
                label: "Location",
                value: request.location,
                icon: MapPin,
              },
              {
               value: formatSubmittedDate(request.submitted),
              },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-xl border border-gray-200 p-4 dark:border-white/10"
              >
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <Icon size={16} />
                  <span className="text-xs">{label}</span>
                </div>
                <p className="mt-2 break-words text-sm font-semibold text-gray-900 dark:text-white">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-white/10 dark:text-gray-300">
                <FileText size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  Submitted document
                </h4>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {request.documentType}
                </p>
                <p className="mt-2 break-all text-xs text-gray-500 dark:text-gray-400">
                  {request.documentName}
                </p>
                <p className="mt-3 text-xs leading-5 text-amber-700 dark:text-amber-400">
                  Demo record only. Connect this request to a securely stored
                  document before reviewing the actual evidence.
                </p>
              </div>
            </div>
          </div>

          {request.licenseNumber && (
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Registration / license reference
              </p>
              <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                {request.licenseNumber}
              </p>
            </div>
          )}

          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
              Applicant notes
            </h4>
            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              {request.notes}
            </p>
          </div>

          {showRejectForm && isPending && (
            <div className="rounded-xl border border-red-200 p-4 dark:border-red-500/30">
              <label
                htmlFor="rejection-reason"
                className="text-sm font-semibold text-gray-900 dark:text-white"
              >
                Reason for rejection
              </label>

              <textarea
                id="rejection-reason"
                value={rejectionReason}
                onChange={(event) =>
                  setRejectionReason(event.target.value)
                }
                rows={3}
                placeholder="Explain what needs to be corrected..."
                className="mt-2 w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 outline-none focus:border-red-400 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
              />

              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Give the applicant a clear reason and any steps needed to
                resubmit.
              </p>
            </div>
          )}

          {isPending ? (
            <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 dark:border-white/10 sm:flex-row sm:justify-end">
              <button
                onClick={() => {
                  if (showRejectForm) {
                    rejectRequest();
                  } else {
                    setShowRejectForm(true);
                  }
                }}
                disabled={showRejectForm && !rejectionReason.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <XCircle size={17} />
                {showRejectForm ? "Confirm rejection" : "Reject request"}
              </button>

              <button
                onClick={() => onDecision(request.id, "Approved")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-semibold text-white hover:bg-[#02344b] dark:bg-[#D4AF37] dark:text-gray-950 dark:hover:bg-[#e5c34d]"
              >
                <Check size={17} />
                Approve request
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-white/5 dark:text-gray-300">
              This request has already been {request.status.toLowerCase()}.

              {request.rejectionReason && (
                <p className="mt-2">
                  <strong>Rejection reason:</strong>{" "}
                  {request.rejectionReason}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminVerificationPage() {
  const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [notice, setNotice] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);



  useEffect(() => {
    let cancelled = false;

    async function loadRequests() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/admin/verification`,
          { credentials: "include" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load verification requests."
          );
        }

        const mappedRequests = (data.requests || []).map((item) => ({
          ...item,
          role: item.applicantRole,
          name: item.name || "Unnamed applicant",
          email: item.email || "No email provided",
          phone: item.phone || "Not provided",
          location: item.location || "Not provided",
          submitted: item.submitted,
          documentName: item.documentName || "Document not provided",
          documentType: item.documentType || "Not specified",
          licenseNumber: item.licenseNumber || "",
          notes: item.notes || "No applicant notes provided.",
        }));

        if (!cancelled) {
          setRequests(mappedRequests);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load verification requests.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRequests();

    return () => {
      cancelled = true;
    };
  }, []);


  const stats = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter(
        (item) => item.status === "Pending"
      ).length,
      approved: requests.filter(
        (item) => item.status === "Approved"
      ).length,
      rejected: requests.filter(
        (item) => item.status === "Rejected"
      ).length,
    }),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((item) => {
      const matchesSearch = [
        item.id,
        item.name,
        item.email,
        item.location,
        item.role,
      ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesRole =
        roleFilter === "All" || item.role === roleFilter;

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [requests, search, statusFilter, roleFilter]);

  // Reset to the first page when the search or filters change.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, roleFilter]);

  // Keep only the requests belonging to the current page.
  const paginatedRequests = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredRequests.slice(startIndex, startIndex + pageSize);
  }, [filteredRequests, currentPage, pageSize]);

  async function handleDecision(id, status, rejectionReason = "") {
    const request = requests.find((item) => item.id === id);

    if (!request || request.status !== "Pending" || saving) return;

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/verification/${encodeURIComponent(id)}/decision`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status,
            ...(status === "Rejected" ? { rejectionReason } : {}),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not save the verification decision."
        );
      }

      const updatedRequest = {
        ...request,
        ...data.request,
        status: data.request.status,
        rejectionReason: data.request.rejectionReason || "",
      };

      setRequests((current) =>
        current.map((item) =>
          item.id === id ? { ...item, ...updatedRequest } : item
        )
      );

      setSelectedRequest((current) =>
        current?.id === id
          ? { ...current, ...updatedRequest }
          : current
      );

      setNotice(
        `${request.name}'s verification request was ${status.toLowerCase()} successfully.`
      );
    } catch (err) {
      setError(err.message || "Failed to save the decision.");
    } finally {
      setSaving(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("All");
    setRoleFilter("All");
    setCurrentPage(1);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 dark:bg-[#0b1727] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div>
          <p className="text-sm font-semibold text-[#034361] dark:text-[#D4AF37]">
            TRUST &amp; SAFETY
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            Verification Center
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Review identity, ownership, and professional verification requests.
          </p>
        </div>

        {notice && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} />
              {notice}
            </div>

            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 hover:bg-emerald-100 dark:hover:bg-white/10"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total requests"
            value={stats.total}
            icon={ShieldCheck}
            color="bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
          />
          <StatCard
            title="Pending review"
            value={stats.pending}
            icon={Clock3}
            color="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
          />
          <StatCard
            title="Approved"
            value={stats.approved}
            icon={CheckCircle2}
            color="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
          />
          <StatCard
            title="Rejected"
            value={stats.rejected}
            icon={XCircle}
            color="bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
          />
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
          <div className="flex flex-col gap-4 border-b border-gray-200 p-4 dark:border-white/10 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Verification requests
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Review each request and record a decision.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex">
              <div className="relative sm:col-span-2 xl:w-72">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, request ID..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-white dark:focus:border-[#D4AF37]"
                />
              </div>

              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter by verification status"
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-9 text-sm text-gray-700 outline-none dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 sm:w-44"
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
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  aria-label="Filter by applicant type"
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-9 text-sm text-gray-700 outline-none dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 sm:w-44"
                >
                  <option value="All">All applicant types</option>
                  <option value="Agent">Agents</option>
                  <option value="Property Owner">Property owners</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
              </div>
            </div>
          </div>

          {loading && (
            <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              Loading verification requests...
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-gray-50 dark:bg-white/[0.03]">
                <tr className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-4 font-semibold">Applicant</th>
                  <th className="px-5 py-4 font-semibold">Applicant type</th>
                  <th className="px-5 py-4 font-semibold">Document</th>
                  <th className="px-5 py-4 font-semibold">Submitted</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {paginatedRequests.map((request) => (
                  <tr
                    key={request.id}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                          {request.role === "Agent" ? (
                            <UserRound size={20} />
                          ) : (
                            <Building2 size={20} />
                          )}
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {request.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {request.email}
                          </p>
                          <p className="mt-1 text-[11px] text-gray-400">
                            {request.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {request.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <FileText
                          size={17}
                          className="shrink-0 text-gray-400"
                        />
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                            {request.documentType}
                          </p>
                          <p className="mt-1 max-w-48 truncate text-xs text-gray-500 dark:text-gray-400">
                            {request.documentName}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {formatSubmittedDate(request.submitted)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={request.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button
                          onClick={() => setSelectedRequest(request)}
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-[#034361] hover:text-[#034361] dark:border-white/10 dark:text-gray-200 dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37]"
                        >
                          <Eye size={15} />
                          Review
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredRequests.length === 0 && (
              <div className="px-5 py-16 text-center">
                <ShieldCheck
                  size={30}
                  className="mx-auto text-gray-400"
                />
                <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
                  No verification requests found
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Try another search or change your filters.
                </p>
                <button
                  onClick={resetFilters}
                  className="mt-4 text-sm font-semibold text-[#034361] hover:underline dark:text-[#D4AF37]"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {/* Pagination controls */}
          <div className="border-t border-gray-200 px-4 py-3 dark:border-white/10 sm:px-5">
            <CustomPagination
              currentPage={currentPage}
              totalItems={filteredRequests.length}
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

          {/* Results footer */}
          <div className="flex flex-col gap-2 border-t border-gray-200 px-5 py-4 text-sm text-gray-500 dark:border-white/10 dark:text-gray-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {paginatedRequests.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {requests.length}
              </span>{" "}
              total requests
            </p>
            <p>Verification records are loaded from the backend.</p>
          </div>
        </div>
      </div>

      <ReviewModal
        key={selectedRequest?.id || "no-request"}
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onDecision={handleDecision}
      />
    </div>
  );
}