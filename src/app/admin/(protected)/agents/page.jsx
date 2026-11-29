
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  ShieldCheck,
  Clock3,
  MapPin,
  Mail,
  Phone,
  CalendarDays,
  Building2,
  Eye,
  Check,
  X,
  Ban,
  RotateCcw,
  ChevronDown,
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

// Change this in your .env.local if your backend uses another URL.
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const statusOptions = ["All Statuses", "Active", "Suspended"];

const verificationOptions = [
  "All Verification",
  "Verified",
  "Pending",
];

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "AG"
  );
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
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
      data.message || `Request failed with status ${response.status}.`
    );
  }

  return data;
}

function StatusBadge({ status }) {
  const styles = {
    Active:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-800",
    Suspended:
      "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-800",
    Pending:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-800",
    Verified:
      "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-800",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        styles[status] ||
        "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status || "Not available"}
    </span>
  );
}

function AgentAvatar({ agent, large = false }) {
  const size = large
    ? "h-20 w-20 text-2xl"
    : "h-11 w-11 text-sm";

  if (agent.avatar) {
    return (
      <img
        src={agent.avatar}
        alt={`${agent.name}'s profile`}
        className={`${size} shrink-0 rounded-full border border-gray-200 object-cover dark:border-slate-700`}
      />
    );
  }

  return (
    <div
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-[#e9f2f5] font-bold text-[#034361] dark:bg-sky-500/15 dark:text-sky-300`}
    >
      {getInitials(agent.name)}
    </div>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, iconStyle }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900 sm:p-5">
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

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [verificationFilter, setVerificationFilter] =
    useState("All Verification");

  const [selectedAgent, setSelectedAgent] = useState(null);
  const [confirmAgent, setConfirmAgent] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Fetch real agents from the backend.
  const fetchAgents = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await apiRequest("/api/admin/agents");

      if (!Array.isArray(data.agents)) {
        throw new Error("The server returned an invalid agents response.");
      }

      const normalizedAgents = data.agents.map((agent) => ({
        ...agent,
        id: agent.id,
        name: agent.name || "Unnamed Agent",
        agency: agent.agency || "Independent Agent",
        email: agent.email || "Not provided",
        phone: agent.phone || "Not provided",
        location: agent.location || "Not provided",
        joined: agent.joined || null,
        status: agent.isActive ? "Active" : "Suspended",
        verification: agent.isVerified ? "Verified" : "Pending",
        properties: Number(agent.properties) || 0,
        avatar: agent.avatar || "",
        licenseNumber: agent.licenseNumber || "Not submitted",
        experience: agent.experience || "Not provided",
        description: agent.description || "No agent description provided.",
        verificationNote: agent.verificationNote || "",
      }));

      setAgents(normalizedAgents);

      // Keep an open profile in sync after refreshing the list.
      setSelectedAgent((current) => {
        if (!current) return null;

        return (
          normalizedAgents.find((agent) => agent.id === current.id) || null
        );
      });
    } catch (error) {
      setLoadError(error.message || "Failed to load agents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const stats = useMemo(
    () => ({
      total: agents.length,
      verified: agents.filter(
        (agent) => agent.verification === "Verified"
      ).length,
      pending: agents.filter(
        (agent) => agent.verification === "Pending"
      ).length,
      suspended: agents.filter(
        (agent) => agent.status === "Suspended"
      ).length,
    }),
    [agents]
  );

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return agents.filter((agent) => {
      const searchableValues = [
        agent.id,
        agent.name,
        agent.agency,
        agent.email,
        agent.phone,
        agent.location,
        agent.licenseNumber,
      ];

      const matchesSearch =
        !query ||
        searchableValues.some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "All Statuses" ||
        agent.status === statusFilter;

      const matchesVerification =
        verificationFilter === "All Verification" ||
        agent.verification === verificationFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesVerification
      );
    });
  }, [agents, search, statusFilter, verificationFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, verificationFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAgents.length / pageSize)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedAgents = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredAgents.slice(
      startIndex,
      startIndex + pageSize
    );
  }, [filteredAgents, currentPage, pageSize]);

  // Update the local UI only after the backend confirms success.
  async function updateAgent(id, changes, message, endpoint, payload) {
    if (actionLoading) return;

    setActionLoading(true);
    setActionError("");
    setNotice("");

    try {
      await apiRequest(endpoint, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      setAgents((current) =>
        current.map((agent) =>
          agent.id === id ? { ...agent, ...changes } : agent
        )
      );

      setSelectedAgent((current) =>
        current?.id === id
          ? { ...current, ...changes }
          : current
      );

      setConfirmAgent(null);
      setNotice(message);
    } catch (error) {
      setActionError(
        error.message || "The action could not be completed."
      );
    } finally {
      setActionLoading(false);
    }
  }

  function verifyAgent(agent) {
    if (agent.verification === "Verified") return;

    updateAgent(
      agent.id,
      {
        isVerified: true,
        verification: "Verified",
        verificationNote: "",
      },
      `${agent.name} has been verified successfully.`,
      `/api/admin/agents/${encodeURIComponent(agent.id)}/verification`,
      {
        isVerified: true,
        verificationNote: "",
      }
    );
  }

  function changeAccountStatus(agent) {
    if (actionLoading) return;

    if (agent.status === "Suspended") {
      updateAgent(
        agent.id,
        { isActive: true, status: "Active" },
        `${agent.name}'s account has been reactivated.`,
        `/api/admin/agents/${encodeURIComponent(agent.id)}/status`,
        { isActive: true }
      );
    } else {
      setActionError("");
      setConfirmAgent(agent);
    }
  }

  function confirmSuspension() {
    if (!confirmAgent || actionLoading) return;

    updateAgent(
      confirmAgent.id,
      { isActive: false, status: "Suspended" },
      `${confirmAgent.name}'s account has been suspended.`,
      `/api/admin/agents/${encodeURIComponent(confirmAgent.id)}/status`,
      { isActive: false }
    );
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("All Statuses");
    setVerificationFilter("All Verification");
    setCurrentPage(1);
  }

  return (
    <div className="min-h-screen min-w-0 space-y-6 text-slate-900 transition-colors duration-300 dark:text-slate-100">
      {/* Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
            <BriefcaseBusiness size={16} />
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#034361] dark:text-sky-400">
              Agents
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1d2d42] dark:text-white sm:text-3xl">
            Agent Management
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage registered agent accounts, verification, and property portfolios.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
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
            className="rounded p-1 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Action error */}
      {actionError && (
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
          title="Total Agents"
          value={stats.total}
          subtitle="Registered agent profiles"
          icon={Users}
          iconStyle="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400"
        />

        <StatCard
          title="Verified Agents"
          value={stats.verified}
          subtitle="Verification completed"
          icon={ShieldCheck}
          iconStyle="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
        />

        <StatCard
          title="Pending Verification"
          value={stats.pending}
          subtitle="Agents not yet verified"
          icon={Clock3}
          iconStyle="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
        />

        <StatCard
          title="Suspended Agents"
          value={stats.suspended}
          subtitle="Inactive agent accounts"
          icon={Ban}
          iconStyle="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
        />
      </div>

      {/* Agent listing */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-gray-200 p-4 dark:border-slate-700 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1d2d42] dark:text-white">
                All Agents
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {loading
                  ? "Loading agents..."
                  : `${filteredAgents.length} ${
                      filteredAgents.length === 1 ? "agent" : "agents"
                    } found`}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative sm:col-span-3 xl:col-span-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search agents..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <label className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
              </label>

              <label className="relative">
                <select
                  value={verificationFilter}
                  onChange={(event) =>
                    setVerificationFilter(event.target.value)
                  }
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {verificationOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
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

        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 px-5 py-16 text-center">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#034361] dark:text-sky-400"
            />
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Loading registered agents...
            </p>
          </div>
        )}

        {/* Fetch error */}
        {!loading && loadError && (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle size={23} />
            </div>

            <p className="mt-3 font-semibold text-gray-800 dark:text-white">
              Could not load agents
            </p>

            <p className="mt-2 max-w-lg text-sm text-gray-500 dark:text-slate-400">
              {loadError}
            </p>

            <button
              onClick={fetchAgents}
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
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Agent
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Contact / Location
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Properties
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Verification
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Account
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Joined
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {paginatedAgents.map((agent) => (
                    <tr
                      key={agent.id}
                      className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <AgentAvatar agent={agent} />

                          <div className="min-w-0">
                            <p className="font-semibold text-[#1d2d42] dark:text-white">
                              {agent.name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                              {agent.agency}
                            </p>

                            <p className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                              ID: {agent.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <p className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-slate-300">
                          <Mail
                            size={14}
                            className="shrink-0 text-gray-400 dark:text-slate-500"
                          />
                          {agent.email}
                        </p>

                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                          <MapPin size={13} className="shrink-0" />
                          {agent.location}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-sm font-bold text-[#034361] dark:bg-sky-500/10 dark:text-sky-300">
                          <Building2 size={16} />
                          {agent.properties}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={agent.verification} />
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={agent.status} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600 dark:text-slate-300">
                        {formatDate(agent.joined)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedAgent(agent)}
                            title="View agent"
                            aria-label={`View ${agent.name}`}
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#034361] dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-800 dark:hover:bg-sky-500/10 dark:hover:text-sky-300"
                          >
                            <Eye size={16} />
                          </button>

                          {agent.verification !== "Verified" &&
                            agent.status !== "Suspended" && (
                              <button
                                onClick={() => verifyAgent(agent)}
                                disabled={actionLoading}
                                title="Mark verified"
                                aria-label={`Verify ${agent.name}`}
                                className="rounded-lg border border-emerald-200 p-2 text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                              >
                                {actionLoading ? (
                                  <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Check size={16} />
                                )}
                              </button>
                            )}

                          <button
                            onClick={() => changeAccountStatus(agent)}
                            disabled={actionLoading}
                            title={
                              agent.status === "Suspended"
                                ? "Reactivate account"
                                : "Suspend account"
                            }
                            aria-label={
                              agent.status === "Suspended"
                                ? `Reactivate ${agent.name}`
                                : `Suspend ${agent.name}`
                            }
                            className={`rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              agent.status === "Suspended"
                                ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                                : "border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-500/10"
                            }`}
                          >
                            {agent.status === "Suspended" ? (
                              <RotateCcw size={16} />
                            ) : (
                              <Ban size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredAgents.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-16 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                          <Users size={23} />
                        </div>

                        <p className="mt-3 font-semibold text-gray-800 dark:text-white">
                          No agents found
                        </p>

                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                          Try another search or change the filters.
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

            {/* Pagination */}
            <div className="border-t border-gray-100 px-4 py-3 dark:border-slate-700 sm:px-5">
              <CustomPagination
                currentPage={currentPage}
                totalItems={filteredAgents.length}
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

            {/* Footer */}
            <div className="flex flex-col gap-2 border-t border-gray-100 px-5 py-4 text-xs text-gray-500 transition-colors dark:border-slate-700 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Showing {paginatedAgents.length} of {filteredAgents.length} filtered agents ({agents.length} total)
              </span>

              <span>TALPLACE · Agent Management</span>
            </div>
          </>
        )}
      </section>

      {/* Agent profile modal */}
      {selectedAgent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedAgent(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="agent-modal-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl transition-colors duration-300 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-slate-700 sm:px-6">
              <div>
                <h2
                  id="agent-modal-title"
                  className="text-lg font-bold text-[#1d2d42] dark:text-white"
                >
                  Agent Profile
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  Agent ID: {selectedAgent.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedAgent(null)}
                aria-label="Close profile"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-col items-center rounded-2xl bg-gray-50 p-5 text-center dark:bg-slate-800">
                <AgentAvatar agent={selectedAgent} large />

                <h3 className="mt-3 text-xl font-bold text-[#1d2d42] dark:text-white">
                  {selectedAgent.name}
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  {selectedAgent.agency}
                </p>

                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <StatusBadge status={selectedAgent.verification} />
                  <StatusBadge status={selectedAgent.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 p-3 dark:border-slate-700">
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Properties listed
                  </p>

                  <p className="mt-1 text-xl font-bold text-[#034361] dark:text-sky-300">
                    {selectedAgent.properties}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-100 p-3 dark:border-slate-700">
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Experience
                  </p>

                  <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-slate-100">
                    {selectedAgent.experience}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Mail
                    size={18}
                    className="mt-0.5 text-gray-400 dark:text-slate-500"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Email address
                    </p>

                    <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-slate-100">
                      {selectedAgent.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone
                    size={18}
                    className="mt-0.5 text-gray-400 dark:text-slate-500"
                  />
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Phone number
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-100">
                      {selectedAgent.phone}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin
                    size={18}
                    className="mt-0.5 text-gray-400 dark:text-slate-500"
                  />
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Location
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-100">
                      {selectedAgent.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={18}
                    className="mt-0.5 text-gray-400 dark:text-slate-500"
                  />
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      License / registration reference
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-100">
                      {selectedAgent.licenseNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CalendarDays
                    size={18}
                    className="mt-0.5 text-gray-400 dark:text-slate-500"
                  />
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Date registered
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-100">
                      {formatDate(selectedAgent.joined)}
                    </p>
                  </div>
                </div>
              </div>

              {selectedAgent.verificationNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Verification note
                  </h4>

                  <p className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-300">
                    {selectedAgent.verificationNote}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-gray-200 p-4 dark:border-slate-700">
                <h4 className="text-sm font-bold text-gray-800 dark:text-white">
                  Agent description
                </h4>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600 dark:text-slate-300">
                  {selectedAgent.description}
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4 dark:border-slate-700">
                {selectedAgent.verification !== "Verified" &&
                  selectedAgent.status !== "Suspended" && (
                    <button
                      onClick={() => verifyAgent(selectedAgent)}
                      disabled={actionLoading}
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                    >
                      {actionLoading && (
                        <LoaderCircle size={15} className="animate-spin" />
                      )}
                      Verify agent
                    </button>
                  )}

                <button
                  onClick={() => changeAccountStatus(selectedAgent)}
                  disabled={actionLoading}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${
                    selectedAgent.status === "Suspended"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {selectedAgent.status === "Suspended"
                    ? "Reactivate account"
                    : "Suspend account"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspension confirmation */}
      {confirmAgent && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) {
              setConfirmAgent(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="suspend-agent-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl transition-colors duration-300 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertCircle size={22} />
            </div>

            <h2
              id="suspend-agent-title"
              className="mt-4 text-lg font-bold text-[#1d2d42] dark:text-white"
            >
              Suspend this agent?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-slate-400">
              You are about to suspend{" "}
              <strong className="text-gray-800 dark:text-slate-100">
                {confirmAgent.name}
              </strong>
              . The agent account will be marked inactive in the database.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConfirmAgent(null)}
                disabled={actionLoading}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                onClick={confirmSuspension}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionLoading && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                {actionLoading ? "Saving..." : "Confirm suspension"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
