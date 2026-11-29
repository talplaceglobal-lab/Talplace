
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  ShieldAlert,
  StickyNote,
  User,
  XCircle,
} from "lucide-react";
import CustomPagination from "@/component/admin/CustomPagination";

// Change this if your backend uses a different URL.
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/$/, "");

const REPORTS_URL = `${API_BASE}/api/admin/misconduct-reports`;

const statusStyles = {
  Pending:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-800",
  "Under Review":
    "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-800",
  Resolved:
    "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-800",
  Dismissed:
    "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
};

const priorityStyles = {
  Critical:
    "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  High:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Medium:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  Low:
    "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300",
};

const inputStyles =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-500/10";

const mutedText = "text-gray-500 dark:text-slate-400";
const headingText = "text-gray-900 dark:text-white";
const secondaryText = "text-gray-800 dark:text-slate-200";
const dividerStyle = "border-gray-200 dark:border-slate-700";

function getErrorMessage(data, fallback) {
  return data?.message || data?.error || fallback;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, `Request failed (${response.status})`)
    );
  }

  return data;
}

// Supports common API response shapes.
// Adjust these mappings if your backend uses different column names.
function normalizeReport(report) {
  const reporter = report.reporter || report.reportedByUser || {};
  const reportedUser = report.reportedUser || report.targetUser || {};

  const rawStatus = String(report.status || "Pending");
  const statusMap = {
    pending: "Pending",
    "under review": "Under Review",
    under_review: "Under Review",
    resolved: "Resolved",
    dismissed: "Dismissed",
  };

  const rawPriority = String(report.priority || "Medium");
  const priorityMap = {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  };

  const createdAt =
    report.createdAt || report.created_at || report.date || null;

  return {
    ...report,
    id: String(report.id),
    title: report.title || report.subject || report.reason || "Untitled report",
    description: report.description || report.details || "",
    reportedUser:
      reportedUser.name ||
      report.reportedUserName ||
      report.reported_user_name ||
      "Unknown user",
    reportedUserEmail:
      reportedUser.email ||
      report.reportedUserEmail ||
      report.reported_user_email ||
      "",
    reportedBy:
      reporter.name ||
      report.reporterName ||
      report.reportedBy ||
      "Unknown reporter",
    reportedByEmail:
      reporter.email ||
      report.reporterEmail ||
      report.reportedByEmail ||
      "",
    role: reportedUser.role || report.reportedUserRole || report.role || "User",
    category: report.category || report.reason || "Other",
    status: statusMap[rawStatus.toLowerCase()] || rawStatus,
    priority: priorityMap[rawPriority.toLowerCase()] || rawPriority,
    date: createdAt
      ? new Date(createdAt).toLocaleDateString()
      : "—",
    location: report.location || reportedUser.location || "",
    messages: (report.messages || []).map((message) => ({
      ...message,
      sender:
        message.sender ||
        message.senderName ||
        message.author?.name ||
        "User",
      role: message.role || message.senderRole || message.author?.role || "Reporter",
      message: message.message || message.body || message.content || "",
      time: message.time || (
        message.createdAt || message.created_at
          ? new Date(
              message.createdAt || message.created_at
            ).toLocaleString()
          : ""
      ),
    })),
    notes: (report.notes || []).map((note) => ({
      ...note,
      author: note.author || note.authorName || note.user?.name || "Admin",
      text: note.text || note.note || note.content || "",
      date: note.date || (
        note.createdAt || note.created_at
          ? new Date(
              note.createdAt || note.created_at
            ).toLocaleString()
          : ""
      ),
    })),
    attachments: report.attachments || [],
  };
}

function getReportArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.reports)) return data.reports;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export default function MisconductReportsPage() {
  const [reports, setReports] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [activeTab, setActiveTab] = useState("conversation");
  const [reply, setReply] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const data = await apiRequest(REPORTS_URL);
      const items = getReportArray(data).map(normalizeReport);

      setReports(items);
      setSelectedId((currentId) => {
        if (currentId && items.some((item) => item.id === currentId)) {
          return currentId;
        }

        return items[0]?.id ?? null;
      });
    } catch (error) {
      setPageError(error.message || "Unable to load misconduct reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const loadReportDetails = useCallback(async (id) => {
    if (!id) return;

    setDetailLoading(true);
    setActionError("");

    try {
      const data = await apiRequest(
        `${REPORTS_URL}/${encodeURIComponent(id)}`
      );

      const rawReport = data.report || data.data || data;
      const detailedReport = normalizeReport(rawReport);

      setReports((current) =>
        current.map((report) =>
          report.id === String(id)
            ? { ...report, ...detailedReport }
            : report
        )
      );
    } catch (error) {
      setActionError(
        error.message || "Unable to load this report's details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadReportDetails(selectedId);
    }
  }, [selectedId, loadReportDetails]);

  const filteredReports = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return reports.filter((report) => {
      const matchesSearch =
        !search ||
        report.id.toLowerCase().includes(search) ||
        report.title.toLowerCase().includes(search) ||
        report.reportedUser.toLowerCase().includes(search) ||
        report.reportedBy.toLowerCase().includes(search) ||
        report.category.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" || report.status === statusFilter;

      const matchesRole =
        roleFilter === "All" || report.role === roleFilter;

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [reports, searchTerm, statusFilter, roleFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReports.length / pageSize)
  );

  const paginatedReports = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredReports.slice(startIndex, startIndex + pageSize);
  }, [filteredReports, currentPage, pageSize]);

  const selectedReport = reports.find(
    (report) => report.id === selectedId
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, roleFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  function handleSelectReport(report) {
    setSelectedId(report.id);
    setReply("");
    setInternalNote("");
    setActionError("");
    setSuccessMessage("");
  }

  async function handleStatusChange(status) {
    if (!selectedReport || saving) return;

    const previousStatus = selectedReport.status;
    setActionError("");
    setSuccessMessage("");
    setSaving(true);

    // Update the UI immediately; restore the previous status on failure.
    setReports((current) =>
      current.map((report) =>
        report.id === selectedReport.id ? { ...report, status } : report
      )
    );

    try {
      await apiRequest(
        `${REPORTS_URL}/${encodeURIComponent(selectedReport.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setSuccessMessage("Report status updated successfully.");
      await loadReports();
    } catch (error) {
      setReports((current) =>
        current.map((report) =>
          report.id === selectedReport.id
            ? { ...report, status: previousStatus }
            : report
        )
      );
      setActionError(error.message || "Unable to update report status.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendReply() {
    if (!selectedReport || !reply.trim() || saving) return;

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await apiRequest(
        `${REPORTS_URL}/${encodeURIComponent(selectedReport.id)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ message: reply.trim() }),
        }
      );

      setReply("");
      setSuccessMessage("Reply sent successfully.");
      await loadReportDetails(selectedReport.id);
      await loadReports();
    } catch (error) {
      setActionError(error.message || "Unable to send reply.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddNote() {
    if (!selectedReport || !internalNote.trim() || saving) return;

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await apiRequest(
        `${REPORTS_URL}/${encodeURIComponent(selectedReport.id)}/notes`,
        {
          method: "POST",
          body: JSON.stringify({ text: internalNote.trim() }),
        }
      );

      setInternalNote("");
      setSuccessMessage("Internal note added successfully.");
      await loadReportDetails(selectedReport.id);
    } catch (error) {
      setActionError(error.message || "Unable to add internal note.");
    } finally {
      setSaving(false);
    }
  }

  const stats = [
    {
      label: "Total Reports",
      value: reports.length,
      icon: <FileText size={20} />,
      color:
        "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
    },
    {
      label: "Pending",
      value: reports.filter((report) => report.status === "Pending").length,
      icon: <Clock size={20} />,
      color:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
    {
      label: "Under Review",
      value: reports.filter((report) => report.status === "Under Review").length,
      icon: <ShieldAlert size={20} />,
      color:
        "bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
    },
    {
      label: "Resolved",
      value: reports.filter((report) => report.status === "Resolved").length,
      icon: <CheckCircle2 size={20} />,
      color:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className={`mb-2 flex items-center gap-2 text-sm ${mutedText}`}>
              <span>Dashboard</span><span>/</span><span>Moderation</span><span>/</span>
              <span className="font-medium text-gray-900 dark:text-sky-400">
                Misconduct Reports
              </span>
            </div>
            <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${headingText}`}>
              Misconduct Reports
            </h1>
            <p className={`mt-2 text-sm ${mutedText}`}>
              Review reports, investigate incidents, and manage user misconduct.
            </p>
          </div>

          <div className={`flex items-center gap-2 rounded-xl border bg-white px-4 py-3 transition-colors dark:bg-slate-900 ${dividerStyle}`}>
            <Flag size={18} className="text-red-500 dark:text-red-400" />
            <div>
              <p className={`text-xs ${mutedText}`}>Reports requiring attention</p>
              <p className={`text-lg font-bold ${headingText}`}>
                {reports.filter((report) =>
                  ["Pending", "Under Review"].includes(report.status)
                ).length}
              </p>
            </div>
          </div>
        </div>

        {pageError && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
            <span>{pageError}</span>
            <button
              type="button"
              onClick={loadReports}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {actionError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {actionError}
          </div>
        )}

        {successMessage && (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            {successMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className={`rounded-2xl border bg-white p-5 shadow-sm transition-colors duration-300 dark:bg-slate-900 ${dividerStyle}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${mutedText}`}>{stat.label}</p>
                  <p className={`mt-2 text-3xl font-bold ${headingText}`}>{stat.value}</p>
                </div>
                <div className={`rounded-xl p-3 ${stat.color}`}>{stat.icon}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className={`min-w-0 overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors duration-300 dark:bg-slate-900 ${dividerStyle}`}>
            <div className={`border-b p-5 ${dividerStyle}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className={`text-lg font-semibold ${headingText}`}>All Reports</h2>
                  <p className={`mt-1 text-sm ${mutedText}`}>Browse and manage submitted reports.</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                    {filteredReports.length} reports
                  </span>
                  <button
                    type="button"
                    onClick={loadReports}
                    disabled={loading}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    {loading ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search reports..."
                    className={`${inputStyles} pl-10 pr-3`}
                  />
                </div>
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={inputStyles}>
                  <option value="All">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Dismissed">Dismissed</option>
                </select>
                <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className={inputStyles}>
                  <option value="All">All roles</option>
                  <option value="Agent">Agent</option>
                  <option value="Landlord">Landlord</option>
                  <option value="Tenant">Tenant</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/80">
                  <tr className={`border-b ${dividerStyle}`}>
                    {["Report", "Reported user", "Priority", "Status", "Date"].map((heading) => (
                      <th key={heading} className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {loading && reports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={`px-5 py-12 text-center text-sm ${mutedText}`}>
                        Loading misconduct reports...
                      </td>
                    </tr>
                  ) : paginatedReports.map((report) => {
                    const isSelected = selectedId === report.id;

                    return (
                      <tr
                        key={report.id}
                        onClick={() => handleSelectReport(report)}
                        className={`cursor-pointer transition-colors ${isSelected ? "bg-blue-50 dark:bg-blue-500/10" : "bg-white dark:bg-slate-900"} hover:bg-blue-50/60 dark:hover:bg-slate-800/80`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 rounded-lg p-2 ${["Critical", "High"].includes(report.priority) ? "bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400" : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400"}`}>
                              <AlertTriangle size={17} />
                            </div>
                            <div className="min-w-0">
                              <p className={`font-semibold ${headingText}`}>{report.title}</p>
                              <p className={`mt-1 text-xs ${mutedText}`}>{report.id} · {report.category}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className={`text-sm font-medium ${secondaryText}`}>{report.reportedUser}</p>
                          <p className={`mt-1 text-xs ${mutedText}`}>{report.role}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyles[report.priority] || "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                            {report.priority}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[report.status] || "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"}`}>
                            {report.status}
                          </span>
                        </td>
                        <td className={`whitespace-nowrap px-5 py-4 text-sm ${mutedText}`}>{report.date}</td>
                      </tr>
                    );
                  })}

                  {!loading && paginatedReports.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center">
                        <Search size={28} className="mx-auto text-gray-300 dark:text-slate-600" />
                        <p className={`mt-3 font-medium ${headingText}`}>No reports found</p>
                        <p className={`mt-1 text-sm ${mutedText}`}>Submitted reports will appear here. Try changing your search or filters.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className={`border-t px-4 py-4 dark:bg-slate-900 sm:px-5 ${dividerStyle}`}>
              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredReports.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(Number(size));
                  setCurrentPage(1);
                }}
                pageSizes={[5, 10, 20, 50, 100]}
                showPageSize
                showSummary
              />
            </div>
          </section>

          <section className={`min-w-0 overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors duration-300 dark:bg-slate-900 ${dividerStyle}`}>
            {selectedReport ? (
              <>
                <div className={`border-b p-5 ${dividerStyle}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-semibold uppercase tracking-wide ${mutedText}`}>{selectedReport.id}</span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[selectedReport.status] || ""}`}>
                          {selectedReport.status}
                        </span>
                      </div>
                      <h2 className={`mt-3 text-xl font-bold ${headingText}`}>{selectedReport.title}</h2>
                      <p className={`mt-2 text-sm leading-6 ${mutedText}`}>{selectedReport.description || "No description provided."}</p>
                      {detailLoading && <p className={`mt-2 text-xs ${mutedText}`}>Refreshing report details...</p>}
                    </div>
                    <div className="rounded-xl bg-red-50 p-3 text-red-500 dark:bg-red-500/10 dark:text-red-400">
                      <ShieldAlert size={22} />
                    </div>
                  </div>
                </div>

                <div className={`border-b p-5 ${dividerStyle}`}>
                  <label htmlFor="report-status" className={`mb-2 block text-sm font-semibold ${secondaryText}`}>
                    Update report status
                  </label>
                  <select
                    id="report-status"
                    value={selectedReport.status}
                    disabled={saving}
                    onChange={(event) => handleStatusChange(event.target.value)}
                    className={inputStyles}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Dismissed">Dismissed</option>
                  </select>
                </div>

                <div className={`border-b p-5 ${dividerStyle}`}>
                  <h3 className={`mb-4 font-semibold ${headingText}`}>Report information</h3>
                  <div className="space-y-4">
                    <DetailRow label="Category" value={selectedReport.category} />
                    <DetailRow label="Reported user" value={selectedReport.reportedUser} />
                    <DetailRow label="User email" value={selectedReport.reportedUserEmail} />
                    <DetailRow label="Reporter" value={selectedReport.reportedBy} />
                    <DetailRow label="Reporter email" value={selectedReport.reportedByEmail} />
                    <DetailRow label="Role" value={selectedReport.role} />
                    <DetailRow label="Date reported" value={selectedReport.date} />
                    <DetailRow label="Location" value={selectedReport.location} />
                  </div>
                </div>

                <div className={`border-b p-5 ${dividerStyle}`}>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className={`font-semibold ${headingText}`}>Attachments</h3>
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600 dark:bg-slate-800 dark:text-slate-300">{selectedReport.attachments?.length || 0}</span>
                  </div>
                  {selectedReport.attachments?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedReport.attachments.map((attachment, index) => (
                        <div key={attachment.id || index} className={`flex items-center gap-3 rounded-xl border p-3 ${dividerStyle}`}>
                          <Paperclip size={18} className="shrink-0 text-gray-400 dark:text-slate-500" />
                          <span className={`min-w-0 flex-1 truncate text-sm ${secondaryText}`}>{attachment.name || attachment.filename || attachment.originalName}</span>
                          {attachment.url && (
                            <a href={attachment.url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                              View
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center dark:border-slate-700">
                      <Paperclip size={22} className="mx-auto text-gray-300 dark:text-slate-600" />
                      <p className={`mt-2 text-sm ${mutedText}`}>No attachments submitted.</p>
                    </div>
                  )}
                </div>

                <div>
                  <div className={`flex border-b ${dividerStyle}`}>
                    <button type="button" onClick={() => setActiveTab("conversation")} className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-3 py-4 text-sm font-medium transition ${activeTab === "conversation" ? "border-blue-600 text-blue-600 dark:text-blue-400" : "border-transparent text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-white"}`}>
                      <MessageSquare size={17} /> Conversation
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-slate-800 dark:text-slate-300">{selectedReport.messages?.length || 0}</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab("notes")} className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-3 py-4 text-sm font-medium transition ${activeTab === "notes" ? "border-blue-600 text-blue-600 dark:text-blue-400" : "border-transparent text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-white"}`}>
                      <StickyNote size={17} /> Internal notes
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-slate-800 dark:text-slate-300">{selectedReport.notes?.length || 0}</span>
                    </button>
                  </div>

                  {activeTab === "conversation" ? (
                    <div className="p-5">
                      <div className="max-h-80 space-y-4 overflow-y-auto">
                        {selectedReport.messages?.length ? selectedReport.messages.map((message) => {
                          const isAdmin = String(message.role).toLowerCase().includes("admin");
                          return (
                            <div key={message.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                              <div className={`max-w-[90%] rounded-2xl p-3 ${isAdmin ? "rounded-br-sm bg-blue-600 text-white" : "rounded-bl-sm bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-slate-200"}`}>
                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-semibold">{message.sender}</span>
                                  <span className={`text-xs ${isAdmin ? "text-blue-100" : "text-gray-400 dark:text-slate-500"}`}>{message.time}</span>
                                </div>
                                <p className="whitespace-pre-wrap text-sm leading-6">{message.message}</p>
                              </div>
                            </div>
                          );
                        }) : (
                          <div className="py-8 text-center">
                            <MessageSquare size={26} className="mx-auto text-gray-300 dark:text-slate-600" />
                            <p className={`mt-2 text-sm ${mutedText}`}>No conversation yet.</p>
                          </div>
                        )}
                      </div>

                      <div className={`mt-5 border-t pt-4 ${dividerStyle}`}>
                        <label htmlFor="reply-message" className={`mb-2 block text-sm font-semibold ${secondaryText}`}>Send a reply</label>
                        <textarea id="reply-message" rows={3} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write your response..." className={`${inputStyles} resize-y py-3`} />
                        <div className="mt-3 flex justify-end">
                          <button type="button" onClick={handleSendReply} disabled={!reply.trim() || saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                            <Send size={16} /> {saving ? "Sending..." : "Send reply"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5">
                      <div className="max-h-80 space-y-3 overflow-y-auto">
                        {selectedReport.notes?.length ? selectedReport.notes.map((note) => (
                          <div key={note.id} className="rounded-xl border border-amber-100 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-500/5">
                            <div className="mb-2 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <User size={15} className="text-amber-700 dark:text-amber-400" />
                                <span className={`text-sm font-semibold ${secondaryText}`}>{note.author}</span>
                              </div>
                              <span className={`text-xs ${mutedText}`}>{note.date}</span>
                            </div>
                            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700 dark:text-slate-300">{note.text}</p>
                          </div>
                        )) : (
                          <div className="py-8 text-center">
                            <StickyNote size={26} className="mx-auto text-gray-300 dark:text-slate-600" />
                            <p className={`mt-2 text-sm ${mutedText}`}>No internal notes yet.</p>
                          </div>
                        )}
                      </div>

                      <div className={`mt-5 border-t pt-4 ${dividerStyle}`}>
                        <label htmlFor="internal-note" className={`mb-2 block text-sm font-semibold ${secondaryText}`}>Add an internal note</label>
                        <textarea id="internal-note" rows={3} value={internalNote} onChange={(event) => setInternalNote(event.target.value)} placeholder="Add investigation findings or notes..." className={`${inputStyles} resize-y py-3`} />
                        <div className="mt-3 flex justify-end">
                          <button type="button" onClick={handleAddNote} disabled={!internalNote.trim() || saving} className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50">
                            <StickyNote size={16} /> {saving ? "Saving..." : "Add note"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center">
                {loading ? (
                  <p className={`text-sm ${mutedText}`}>Loading report details...</p>
                ) : (
                  <>
                    <XCircle size={36} className="text-gray-300 dark:text-slate-600" />
                    <h3 className={`mt-3 font-semibold ${headingText}`}>No report selected</h3>
                    <p className={`mt-1 text-sm ${mutedText}`}>Select a report from the table to view its details.</p>
                  </>
                )}
              </div>
            )}
          </section>
        </div>

        <div className={`flex flex-col gap-2 text-sm ${mutedText} sm:flex-row sm:items-center sm:justify-between`}>
          <p>
            Showing {filteredReports.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            {"–"}{Math.min(currentPage * pageSize, filteredReports.length)} of {filteredReports.length} filtered reports
          </p>
          <p className="flex items-center gap-2"><ShieldAlert size={15} /> Misconduct reports management</p>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <span className="shrink-0 text-sm text-gray-500 dark:text-slate-400">{label}</span>
      <span className="break-words text-sm font-medium text-gray-800 dark:text-slate-200 sm:text-right">{value || "—"}</span>
    </div>
  );
}
