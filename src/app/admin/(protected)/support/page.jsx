
"use client";

import { useMemo, useEffect, useState } from "react";
import {
  MessageCircle,
  Clock3,
  CheckCircle2,
  FileText,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Send,
  Paperclip,
  UserRound,
  Package,
  Building2,
  Flag,
  Headset,
  Download,
  MoreVertical,
  CalendarDays,
  CircleAlert,
} from "lucide-react";
import { getSupportSocket } from "@/lib/supportSocket";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function supportRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || "Support request failed."
    );
  }

  return data;
}



function StatusBadge({ status }) {
  const styles = {
    Open: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300",
    "In Progress":
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
    Resolved:
      "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap items-center rounded-full border px-2.5 py-1 text-xs font-bold ${styles[status] || styles.Open
        }`}
    >
      {status}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const styles = {
    High: "text-red-600",
    Medium: "text-amber-600",
    Low: "text-gray-500 dark:text-gray-400",
  };

  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span
        className={`h-2 w-2 rounded-full ${priority === "High"
          ? "bg-red-500"
          : priority === "Medium"
            ? "bg-amber-500"
            : "bg-gray-400"
          }`}
      />
      <span className={styles[priority]}>{priority}</span>
    </span>
  );
}

function StatCard({ title, value, description, icon: Icon, color }) {
  const colors = {
    blue: "border-blue-100 bg-blue-50/50 text-blue-600 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300",
    amber: "border-amber-100 bg-amber-50/50 text-amber-600 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300",
    green: "border-green-100 bg-green-50/50 text-green-600 dark:border-green-900/40 dark:bg-green-950/20 dark:text-green-300",
    purple: "border-purple-100 bg-purple-50/50 text-purple-600 dark:border-purple-900/40 dark:bg-purple-950/20 dark:text-purple-300",
  };

  const iconColors = {
    blue: "bg-blue-100 dark:bg-blue-900/40",
    amber: "bg-amber-100 dark:bg-amber-900/40",
    green: "bg-green-100 dark:bg-green-900/40",
    purple: "bg-purple-100 dark:bg-purple-900/40",
  };

  return (
    <div className={`rounded-xl border p-4 sm:p-5 ${colors[color]}`}>
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconColors[color]}`}
        >
          <Icon size={22} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
            {title}
          </p>
          <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={16} className="mt-0.5 shrink-0 text-gray-500" />
      <span className="w-[92px] shrink-0 text-xs text-gray-500 dark:text-gray-400">
        {label}
      </span>
      <div className="min-w-0 text-xs font-semibold text-gray-800 dark:text-gray-200">
        {children}
      </div>
    </div>
  );
}

export default function AdminSupportPage() {
  const [complaints, setComplaints] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [priorityFilter, setPriorityFilter] = useState("All Priorities");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("7");
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const activeComplaint =
    complaints.find((complaint) => complaint.id === activeId) || null;






  const loadConversations = async (preserveSelection = true) => {
    try {
      setError("");

      const data = await supportRequest("/api/admin/support");
      const rows = data.conversations || [];

      setComplaints((previous) => {
        const previousById = new Map(
          previous.map((item) => [item.id, item])
        );

        return rows.map((item) => {
          const existing = previousById.get(item.id);

          return {
            id: item.id,
            title: item.subject || "Live support",

            // Display the original complaint returned by the backend.
            description:
              item.originalMessage ||
              item.description ||
              existing?.description ||
              "No complaint submitted",

            date: item.createdAt
              ? new Date(item.createdAt).toLocaleDateString()
              : "",
            submittedAt: item.createdAt,

            updated: item.lastMessageAt
              ? new Date(item.lastMessageAt).toLocaleDateString()
              : "",
            updatedAt: item.lastMessageAt,

            status: item.status,
            priority: item.priority,
            module: "Live Support",
            branch: "Online",
            attachment: null,

            customer: item.customerName || "Customer",
            customerEmail: item.customerEmail,

            initials: (item.customerName || "C")
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase(),

            unreadCount: item.unreadCount || 0,

            // Preserve messages already loaded for this conversation.
            messages: existing?.messages || [],
          };
        });
      });

      setActiveId((current) => {
        if (
          preserveSelection &&
          current &&
          rows.some((item) => item.id === current)
        ) {
          return current;
        }

        return rows[0]?.id ?? null;
      });
    } catch (err) {
      setError(
        err.message || "Unable to load support conversations."
      );
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadConversations(false);
  }, []);



  useEffect(() => {
    if (!activeId) return;

    let cancelled = false;

    const loadMessages = async () => {
      try {
        const data = await supportRequest(
          `/api/support/conversations/${activeId}/messages`
        );

        if (cancelled) return;

        const messages = (data.messages ?? []).map((message) => ({
          id: message.id,
          sender:
            String(message.senderRole ?? "").toLowerCase() === "admin"
              ? "admin"
              : "customer",
          text: message.body,
          date: new Date(message.createdAt).toLocaleDateString(),
          time: new Date(message.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          createdAt: message.createdAt,
        }));

        setComplaints((previous) =>
          previous.map((item) =>
            item.id === activeId
              ? {
                ...item,
                messages,
              }
              : item
          )
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to load conversation messages."
          );
        }
      }
    };

    loadMessages();

    return () => {
      cancelled = true;
    };
  }, [activeId]);



  const stats = useMemo(
    () => ({
      open: complaints.filter((item) => item.status === "Open").length,
      progress: complaints.filter((item) => item.status === "In Progress").length,
      resolved: complaints.filter((item) => item.status === "Resolved").length,
      total: complaints.length,
    }),
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      const searchText =
        `${item.id} ${item.title} ${item.description} ${item.customer}`.toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "All Status" || item.status === statusFilter;
      const matchesPriority =
        priorityFilter === "All Priorities" ||
        item.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [complaints, search, statusFilter, priorityFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / Number(pageSize))
  );

  const currentPage = Math.min(page, totalPages);

  const visibleComplaints = filteredComplaints.slice(
    (currentPage - 1) * Number(pageSize),
    currentPage * Number(pageSize)
  );

  const updateComplaint = async (id, updates) => {
    try {
      setError("");

      const data = await supportRequest(`/api/admin/support/${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });

      setComplaints((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
              ...item,
              status: data.conversation.status,
              priority: data.conversation.priority,
            }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Could not update conversation.");
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();

    const body = replyText.trim();

    if (!body || !activeId || sending) return;

    try {
      setSending(true);
      setError("");

      const data = await supportRequest(
        `/api/support/conversations/${activeId}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body }),
        }
      );

      const message = data.message;

      const formattedMessage = {
        id: message.id,
        sender: "admin",
        text: message.body,
        date: new Date(message.createdAt).toLocaleDateString(),
        time: new Date(message.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        createdAt: message.createdAt,
      };

      setComplaints((previous) =>
        previous.map((item) =>
          item.id === activeId
            ? {
              ...item,
              status: "In Progress",
              description: body,
              updatedAt: message.createdAt,
              messages: [...(item.messages || []), formattedMessage],
            }
            : item
        )
      );

      setReplyText("");
    } catch (err) {
      setError(err.message || "Reply could not be sent.");
    } finally {
      setSending(false);
    }
  };





  useEffect(() => {
    const socket = getSupportSocket();

    const refreshInbox = () => {
      loadConversations(true);
    };

    const joinAdminRoom = () => {
      // The server adds verified administrators to support:admins.
      // No client-controlled admin room join is required.
      refreshInbox();
    };

    socket.on("connect", joinAdminRoom);
    socket.on("support:conversation", refreshInbox);

    socket.connect();

    return () => {
      socket.off("connect", joinAdminRoom);
      socket.off("support:conversation", refreshInbox);
    };
  }, []);




  const selectComplaint = (id) => {
    setActiveId(id);
    setMobileDetailsOpen(true);
  };

  const exportComplaints = () => {
    const headers = [
      "Ticket ID",
      "Complaint",
      "Customer",
      "Date Submitted",
      "Status",
      "Module",
      "Branch",
      "Priority",
    ];

    const rows = filteredComplaints.map((item) => [
      `#${item.id}`,
      item.title,
      item.customer,
      `${item.date} ${item.submittedAt}`,
      item.status,
      item.module,
      item.branch,
      item.priority,
    ]);

    const csvCell = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "talplace-support-complaints.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const inputClass =
    "rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-white";

  return (
    <div className="min-h-screen bg-gray-50 p-3 dark:bg-[#0b1422] sm:p-5 lg:p-7">
      <div className="mx-auto max-w-[1700px]">
        {/* Heading */}
        <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <Headset size={15} />
              <span>Admin</span>
              <ChevronRight size={13} />
              <span>Customer Support</span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              Customer Support
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Manage customer complaints, respond to requests, and resolve issues.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#034361] bg-white px-4 py-3 text-sm font-semibold text-[#034361] transition hover:bg-[#034361]/5 dark:border-[#D4AF37] dark:bg-[#102033] dark:text-[#D4AF37]"
            >
              <Download size={17} />
              Support Guide
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("All Status");
                setPriorityFilter("All Priorities");
                setPage(1);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#02344b]"
            >
              <MessageCircle size={17} />
              View All Complaints
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Open"
            value={stats.open}
            description="Needs attention"
            icon={MessageCircle}
            color="blue"
          />
          <StatCard
            title="In Progress"
            value={stats.progress}
            description="Being worked on"
            icon={Clock3}
            color="amber"
          />
          <StatCard
            title="Resolved"
            value={stats.resolved}
            description="Successfully addressed"
            icon={CheckCircle2}
            color="green"
          />
          <StatCard
            title="Total Complaints"
            value={stats.total}
            description="All complaints"
            icon={FileText}
            color="purple"
          />
        </div>

        {/* Main dashboard */}
        <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(390px,0.95fr)]">
          {/* Complaints table */}
          <section
            className={`min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033] ${mobileDetailsOpen ? "hidden xl:block" : "block"
              }`}
          >
            <div className="border-b border-gray-100 p-4 dark:border-white/10 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-gray-900 dark:text-white">
                    Complaints
                  </h2>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Review and manage support tickets
                  </p>
                </div>

                <button
                  type="button"
                  onClick={exportComplaints}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5"
                >
                  <Download size={14} />
                  Export
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search complaints..."
                    className={`${inputClass} w-full pl-10`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="min-w-0">
                    <span className="mb-1 block text-xs font-medium text-gray-500">
                      Filter by status
                    </span>
                    <select
                      value={statusFilter}
                      onChange={(event) => {
                        setStatusFilter(event.target.value);
                        setPage(1);
                      }}
                      className={`${inputClass} w-full`}
                    >
                      <option>All Status</option>
                      <option>Open</option>
                      <option>In Progress</option>
                      <option>Resolved</option>
                    </select>
                  </label>

                  <label className="min-w-0">
                    <span className="mb-1 block text-xs font-medium text-gray-500">
                      Priority
                    </span>
                    <select
                      value={priorityFilter}
                      onChange={(event) => {
                        setPriorityFilter(event.target.value);
                        setPage(1);
                      }}
                      className={`${inputClass} w-full`}
                    >
                      <option>All Priorities</option>
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-gray-50 dark:bg-[#0b1727]">
                  <tr className="border-b border-gray-100 dark:border-white/10">
                    {[
                      "Ticket ID",
                      "Complaint",
                      "Date Submitted",
                      "Status",
                      "Last Update",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-3 py-4 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {visibleComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      onClick={() => selectComplaint(complaint.id)}
                      className={`cursor-pointer border-b border-gray-100 transition hover:bg-gray-50 dark:border-white/5 dark:hover:bg-white/5 ${activeId === complaint.id
                        ? "bg-[#034361]/5 dark:bg-white/5"
                        : ""
                        }`}
                    >
                      <td className="px-3 py-4 align-top">
                        <span className="text-xs font-bold text-[#034361] dark:text-[#D4AF37]">
                          #{String(complaint.id).padStart(2, "0")}
                        </span>
                      </td>

                      <td className="max-w-[220px] px-3 py-4 align-top">
                        <p className="text-sm font-bold leading-5 text-gray-900 dark:text-white">
                          {complaint.title}
                        </p>
                        <p className="mt-1 line-clamp-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
                          {complaint.description}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 align-top">
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {complaint.date}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {complaint.submittedAt}
                        </p>
                      </td>

                      <td className="px-3 py-4 align-top">
                        <StatusBadge status={complaint.status} />
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 align-top">
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {complaint.updated}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {complaint.updatedAt}
                        </p>
                      </td>

                      <td className="px-3 py-4 align-top">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            selectComplaint(complaint.id);
                          }}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-[#034361] hover:text-[#034361] dark:border-white/10 dark:text-gray-200"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {visibleComplaints.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-14 text-center text-sm text-gray-500"
                      >
                        <MessageCircle
                          size={28}
                          className="mx-auto mb-3 text-gray-400"
                        />
                        No complaints match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-gray-100 p-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing{" "}
                {filteredComplaints.length
                  ? (currentPage - 1) * Number(pageSize) + 1
                  : 0}{" "}
                to{" "}
                {Math.min(
                  currentPage * Number(pageSize),
                  filteredComplaints.length
                )}{" "}
                of {filteredComplaints.length} complaints
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40 dark:border-white/10 dark:text-gray-300"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#034361] px-3 text-xs font-bold text-white">
                  {currentPage}
                </span>

                <span className="text-xs text-gray-500">of {totalPages}</span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40 dark:border-white/10 dark:text-gray-300"
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>

                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(event.target.value);
                    setPage(1);
                  }}
                  className={`${inputClass} py-2 text-xs`}
                  aria-label="Rows per page"
                >
                  <option value="5">5 / page</option>
                  <option value="7">7 / page</option>
                  <option value="10">10 / page</option>
                </select>
              </div>
            </div>
          </section>

          {/* Complaint details and conversation */}
          <section
            className={`flex min-h-[620px] min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033] xl:sticky xl:top-5 xl:h-[calc(100vh-40px)] xl:min-h-[700px] ${mobileDetailsOpen ? "flex" : "hidden xl:flex"
              }`}
          >
            {activeComplaint && (
              <>
                {/* Details heading */}
                <div className="shrink-0 border-b border-gray-100 p-4 dark:border-white/10 sm:p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMobileDetailsOpen(false)}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 xl:hidden dark:hover:bg-white/10"
                      aria-label="Back to complaints"
                    >
                      <ChevronLeft size={20} />
                    </button>

                    <h2 className="text-lg font-black text-gray-900 dark:text-white">
                      Complaint #{activeComplaint.id}
                    </h2>

                    <StatusBadge status={activeComplaint.status} />

                    <button
                      type="button"
                      onClick={() => setMobileDetailsOpen(false)}
                      className="ml-auto hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 xl:block dark:hover:bg-white/10"
                      aria-label="Close details"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <h3 className="text-sm font-bold leading-6 text-gray-900 dark:text-white">
                    {activeComplaint.title}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {activeComplaint.description}
                  </p>

                  <div className="mt-5 space-y-3">
                    <DetailItem icon={CalendarDays} label="Submitted on">
                      {activeComplaint.date}, {activeComplaint.submittedAt}
                    </DetailItem>

                    <DetailItem icon={Package} label="Module">
                      {activeComplaint.module}
                    </DetailItem>

                    <DetailItem icon={Building2} label="Branch">
                      {activeComplaint.branch}
                    </DetailItem>

                    <DetailItem icon={Flag} label="Priority">
                      <PriorityBadge priority={activeComplaint.priority} />
                    </DetailItem>

                    <DetailItem icon={Paperclip} label="Attachment">
                      {activeComplaint.attachment ? (
                        <button
                          type="button"
                          onClick={() =>
                            alert(
                              "Connect your file storage to preview or download attachments."
                            )
                          }
                          className="break-all text-[#034361] hover:underline dark:text-[#D4AF37]"
                        >
                          {activeComplaint.attachment}
                        </button>
                      ) : (
                        <span className="font-normal text-gray-400">
                          No attachment
                        </span>
                      )}
                    </DetailItem>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4 dark:border-white/10">
                    <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-gray-500">
                      <span className="shrink-0">Status</span>
                      <select
                        value={activeComplaint.status}
                        onChange={(event) =>
                          updateComplaint(activeId, {
                            status: event.target.value,
                          })
                        }
                        className={`${inputClass} min-w-0 flex-1 py-2 text-xs`}
                      >
                        <option>Open</option>
                        <option>In Progress</option>
                        <option>Resolved</option>
                      </select>
                    </label>

                    <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-gray-500">
                      <span className="shrink-0">Priority</span>
                      <select
                        value={activeComplaint.priority}
                        onChange={(event) =>
                          updateComplaint(activeId, {
                            priority: event.target.value,
                          })
                        }
                        className={`${inputClass} min-w-0 flex-1 py-2 text-xs`}
                      >
                        <option>Low</option>
                        <option>Medium</option>
                        <option>High</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Conversation header */}
                <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-white/10 sm:px-5">
                  <div>
                    <h3 className="text-sm font-bold text-[#034361] dark:text-[#D4AF37]">
                      Conversation
                    </h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {activeComplaint.customer}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateComplaint(activeId, { status: "Resolved" })
                    }
                    disabled={activeComplaint.status === "Resolved"}
                    className="rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-green-900 dark:text-green-300 dark:hover:bg-green-950/30"
                  >
                    Resolve
                  </button>
                </div>


                {/* Message thread */}
                <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto bg-gray-50/60 p-4 dark:bg-[#0b1727]/50 sm:p-5">
                  {activeComplaint.messages.map((item, index) => {
                    const isAdmin = item.sender === "admin";
                    const previous = activeComplaint.messages[index - 1];
                    const showDate = !previous || previous.date !== item.date;

                    return (
                      <div key={item.id} className="w-full">
                        {showDate && (
                          <div className="mb-5 flex items-center gap-3">
                            <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                            <span className="shrink-0 text-xs text-gray-500">
                              {item.date}
                            </span>
                            <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                          </div>
                        )}

                        <div
                          className={`flex w-full items-end gap-2 ${isAdmin ? "justify-end" : "justify-start"
                            }`}
                        >
                          {!isAdmin && (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                              {activeComplaint.initials}
                            </div>
                          )}

                          <div
                            className={`flex min-w-0 max-w-[85%] flex-col ${isAdmin ? "items-end" : "items-start"
                              }`}
                          >
                            <p className="mb-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                              {isAdmin ? "Support Team" : activeComplaint.customer}
                            </p>

                            <div
                              className={`break-words rounded-xl border px-3.5 py-3 text-xs leading-5 ${isAdmin
                                ? "rounded-br-sm border-green-100 bg-green-50 text-gray-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-gray-200"
                                : "rounded-bl-sm border-blue-100 bg-blue-50/80 text-gray-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-gray-200"
                                }`}
                            >
                              {item.text}

                              <p className="mt-2 text-right text-[9px] text-gray-500 dark:text-gray-400">
                                {item.time}
                              </p>
                            </div>
                          </div>

                          {isAdmin && (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700 dark:bg-green-900/40 dark:text-green-300">
                              AD
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {activeComplaint.messages.length === 0 && (
                    <p className="py-10 text-center text-sm text-gray-500">
                      No messages yet. Send a reply to start the conversation.
                    </p>
                  )}
                </div>



                {/* Reply form */}
                <form
                  onSubmit={sendReply}
                  className="shrink-0 border-t border-gray-100 bg-white p-3 dark:border-white/10 dark:bg-[#102033] sm:p-4"
                >
                  <div className="flex items-end gap-2 rounded-xl border border-gray-200 bg-white p-2 focus-within:border-[#034361] dark:border-white/10 dark:bg-[#0b1727]">
                    <textarea
                      value={replyText}
                      rows={2}
                      maxLength={5000}
                      onChange={(event) => setReplyText(event.target.value)}
                      placeholder="Type your reply..."
                      disabled={sending}
                      className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-xs leading-5 text-gray-800 outline-none placeholder:text-gray-400 disabled:opacity-50 dark:text-white"
                    />

                    <button
                      type="submit"
                      disabled={!replyText.trim() || sending || !activeId}
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#034361] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {sending ? "Sending..." : "Send"}
                      <Send size={14} />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs leading-4 text-gray-400">
                      Replying as Admin
                    </p>
                    <p className="text-xs text-gray-400">
                      Messages are saved to the support conversation.
                    </p>
                  </div>
                </form>

              </>
            )}
          </section>
        </div>

        {/* Support guide modal */}
        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="support-guide-title"
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#102033]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:text-[#D4AF37]">
                    <Headset size={22} />
                  </div>
                  <div>
                    <h2
                      id="support-guide-title"
                      className="font-black text-gray-900 dark:text-white"
                    >
                      Support Guide
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Managing TALPLACE support requests
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close support guide"
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4 text-sm leading-6 text-gray-600 dark:text-gray-300">
                <p>
                  <strong className="text-gray-900 dark:text-white">
                    1. Review the complaint.
                  </strong>{" "}
                  Select a ticket to review the customer&apos;s issue and
                  supporting details.
                </p>
                <p>
                  <strong className="text-gray-900 dark:text-white">
                    2. Respond to the customer.
                  </strong>{" "}
                  Use the conversation panel to send a reply or request more
                  information.
                </p>
                <p>
                  <strong className="text-gray-900 dark:text-white">
                    3. Update its status.
                  </strong>{" "}
                  Set the ticket to Open, In Progress, or Resolved as work
                  progresses.
                </p>
                <p>
                  <strong className="text-gray-900 dark:text-white">
                    4. Set priority.
                  </strong>{" "}
                  Use High for urgent issues, Medium for normal issues, and Low
                  for non-urgent requests.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full rounded-xl bg-[#034361] px-4 py-3 text-sm font-bold text-white hover:bg-[#02344b]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
