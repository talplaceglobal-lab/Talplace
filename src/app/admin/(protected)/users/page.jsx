
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  UserRoundCheck,
  UserRound,
  ShieldCheck,
  Clock3,
  MapPin,
  Mail,
  Phone,
  CalendarDays,
  Eye,
  CheckCircle2,
  X,
  ChevronDown,
  SlidersHorizontal,
  Ban,
  RotateCcw,
  AlertCircle,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

const initialUsers = [
  {
    id: "USR-001",
    name: "Adebayo Johnson",
    email: "adebayo@example.com",
    phone: "+234 801 234 5678",
    role: "Agent",
    status: "Active",
    verification: "Verified",
    location: "Lekki, Lagos",
    joined: "2026-10-18",
    properties: 12,
    avatar: "AJ",
  },
  {
    id: "USR-002",
    name: "Grace Okafor",
    email: "grace@example.com",
    phone: "+234 802 345 6789",
    role: "Property Owner",
    status: "Active",
    verification: "Verified",
    location: "Victoria Island, Lagos",
    joined: "2026-10-16",
    properties: 3,
    avatar: "GO",
  },
  {
    id: "USR-003",
    name: "Samuel Ade",
    email: "samuel@example.com",
    phone: "+234 803 456 7890",
    role: "Property Seeker",
    status: "Active",
    verification: "Pending",
    location: "Ikeja, Lagos",
    joined: "2026-10-15",
    properties: 0,
    avatar: "SA",
  },
  {
    id: "USR-004",
    name: "Fatima Bello",
    email: "fatima@example.com",
    phone: "+234 804 567 8901",
    role: "Agent",
    status: "Pending",
    verification: "Pending",
    location: "Abuja, FCT",
    joined: "2026-10-14",
    properties: 5,
    avatar: "FB",
  },
  {
    id: "USR-005",
    name: "Chidi Nwosu",
    email: "chidi@example.com",
    phone: "+234 805 678 9012",
    role: "Property Owner",
    status: "Suspended",
    verification: "Unverified",
    location: "Enugu, Enugu",
    joined: "2026-10-12",
    properties: 2,
    avatar: "CN",
  },
  {
    id: "USR-006",
    name: "Tolu Williams",
    email: "tolu@example.com",
    phone: "+234 806 789 0123",
    role: "Property Seeker",
    status: "Active",
    verification: "Verified",
    location: "Yaba, Lagos",
    joined: "2026-10-10",
    properties: 0,
    avatar: "TW",
  },
  {
    id: "USR-007",
    name: "Ibrahim Musa",
    email: "ibrahim@example.com",
    phone: "+234 807 890 1234",
    role: "Agent",
    status: "Active",
    verification: "Pending",
    location: "Kano, Kano",
    joined: "2026-10-08",
    properties: 8,
    avatar: "IM",
  },
  {
    id: "USR-008",
    name: "Ngozi Eze",
    email: "ngozi@example.com",
    phone: "+234 808 901 2345",
    role: "Property Owner",
    status: "Active",
    verification: "Verified",
    location: "Port Harcourt, Rivers",
    joined: "2026-10-05",
    properties: 1,
    avatar: "NE",
  },
];

const roleFilters = [
  "All Roles",
  "Agent",
  "Property Owner",
  "Property Seeker",
];

const statusFilters = [
  "All Statuses",
  "Active",
  "Pending",
  "Suspended",
];

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  const styles = {
    Active:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30",
    Pending:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30",
    Suspended:
      "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/30",
    Verified:
      "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-500/30",
    Unverified:
      "bg-gray-100 text-gray-600 ring-gray-200 dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] ||
        "bg-gray-100 text-gray-700 ring-gray-200 dark:bg-slate-700 dark:text-slate-300 dark:ring-slate-600"
        }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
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

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingId, setSavingId] = useState(null);

  const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
  ).replace(/\/+$/, "");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [verificationFilter, setVerificationFilter] = useState("All");

  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmUser, setConfirmUser] = useState(null);
  const [notice, setNotice] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const stats = useMemo(
    () => ({
      total: users.length,
      agents: users.filter((user) => user.role === "Agent").length,
      owners: users.filter((user) => user.role === "Property Owner").length,
      seekers: users.filter((user) => user.role === "Property Seeker").length,
      suspended: users.filter((user) => user.status === "Suspended").length,
    }),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        [
          user.id,
          user.name,
          user.email,
          user.phone,
          user.location,
          user.role,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesRole =
        roleFilter === "All Roles" || user.role === roleFilter;

      const matchesStatus =
        statusFilter === "All Statuses" || user.status === statusFilter;

      const matchesVerification =
        verificationFilter === "All" ||
        user.verification === verificationFilter;

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus &&
        matchesVerification
      );
    });
  }, [users, search, roleFilter, statusFilter, verificationFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, roleFilter, statusFilter, verificationFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredUsers.slice(startIndex, startIndex + pageSize);
  }, [filteredUsers, currentPage, pageSize]);



  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch(`${API_URL}/api/admin/users`, {
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load users.");
        }

        const mappedUsers = (data.users || []).map((user) => ({
          id: user.id,
          name: user.name || "Unnamed user",
          email: user.email || "",
          phone: user.phone || "Not provided",

          role:
            user.role === "AGENT"
              ? "Agent"
              : user.role === "LANDLORD"
                ? "Property Owner"
                : user.role === "SEEKER"
                  ? "Property Seeker"
                  : user.role,

          status: user.isActive ? "Active" : "Suspended",

          verification: user.emailVerified
            ? "Verified"
            : "Unverified",

          location: "Not provided",

          joined: user.createdAt
            ? String(user.createdAt).slice(0, 10)
            : "",

          properties: Number(user.properties || 0),

          avatar: (user.name || "U")
            .trim()
            .split(/\s+/)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
        }));

        if (!cancelled) {
          setUsers(mappedUsers);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error.message || "Unable to load users.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [API_URL]);

  async function updateUserOnServer(user, endpoint, body, successMessage) {
    if (savingId) return;

    try {
      setSavingId(user.id);
      setNotice("");
      setLoadError("");

      const response = await fetch(
        `${API_URL}/api/admin/users/${encodeURIComponent(user.id)}/${endpoint}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update user.");
      }

      const changes =
        endpoint === "status"
          ? { status: body.isActive ? "Active" : "Suspended" }
          : { verification: body.emailVerified ? "Verified" : "Unverified" };

      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? { ...item, ...changes } : item
        )
      );

      setSelectedUser((current) =>
        current?.id === user.id ? { ...current, ...changes } : current
      );

      setNotice(data.message || successMessage);
      setConfirmUser(null);
    } catch (error) {
      setNotice(error.message || "The update failed.");
    } finally {
      setSavingId(null);
    }
  }

  function verifyUser(user) {
    return updateUserOnServer(
      user,
      "verification",
      { emailVerified: true },
      `${user.name}'s email has been marked as verified.`
    );
  }

  function toggleAccountStatus(user) {
    if (savingId) return;

    if (user.status === "Suspended") {
      return updateUserOnServer(
        user,
        "status",
        { isActive: true },
        `${user.name}'s account has been reactivated.`
      );
    }

    setConfirmUser(user);
  }

  function confirmSuspend() {
    if (!confirmUser || savingId) return;

    return updateUserOnServer(
      confirmUser,
      "status",
      { isActive: false },
      `${confirmUser.name}'s account has been suspended.`
    );
  }

  function resetFilters() {
    setSearch("");
    setRoleFilter("All Roles");
    setStatusFilter("All Statuses");
    setVerificationFilter("All");
    setCurrentPage(1);
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white py-2.5 text-sm text-gray-700 outline-none transition-colors placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:focus:ring-sky-500/10";

  const iconButtonClass =
    "rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#034361] dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:bg-sky-500/10 dark:hover:text-sky-400";

  return (
    <div className="min-h-screen min-w-0 space-y-6 transition-colors duration-300">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
            <Users size={16} />
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#034361] dark:text-sky-400">Users</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1d2d42] dark:text-white sm:text-3xl">
            User Management
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage agents, property owners, and property seekers on TALPLACE.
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

      {/* Feedback message */}
      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Overview cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Users"
          value={stats.total}
          subtitle="All registered accounts"
          icon={Users}
          iconStyle="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400"
        />

        <StatCard
          title="Real Estate Agents"
          value={stats.agents}
          subtitle="Registered agents"
          icon={UserRoundCheck}
          iconStyle="bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400"
        />

        <StatCard
          title="Property Owners"
          value={stats.owners}
          subtitle="Owners on TALPLACE"
          icon={UserRound}
          iconStyle="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
        />

        <StatCard
          title="Suspended Accounts"
          value={stats.suspended}
          subtitle="Accounts currently suspended"
          icon={Ban}
          iconStyle="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
        />
      </div>

      {/* Role summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 transition-colors dark:border-slate-700 dark:bg-slate-900">
          <div>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Property Seekers
            </p>
            <p className="mt-1 text-xl font-bold text-[#1d2d42] dark:text-white">
              {stats.seekers}
            </p>
          </div>
          <div className="rounded-xl bg-sky-50 p-3 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
            <Search size={21} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 transition-colors dark:border-slate-700 dark:bg-slate-900">
          <div>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Awaiting Approval
            </p>
            <p className="mt-1 text-xl font-bold text-[#1d2d42] dark:text-white">
              {users.filter((user) => user.status === "Pending").length}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
            <Clock3 size={21} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 transition-colors dark:border-slate-700 dark:bg-slate-900">
          <div>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Verified Accounts
            </p>
            <p className="mt-1 text-xl font-bold text-[#1d2d42] dark:text-white">
              {users.filter((user) => user.verification === "Verified").length}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
            <ShieldCheck size={21} />
          </div>
        </div>
      </div>


      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          Loading platform users...
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {loadError}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Users table */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-gray-200 p-4 dark:border-slate-700 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1d2d42] dark:text-white">
                All Users
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {filteredUsers.length}{" "}
                {filteredUsers.length === 1 ? "account" : "accounts"} found
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex">
              <div className="relative min-w-0 xl:min-w-[230px]">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, ID..."
                  className={`${inputClass} pl-10 pr-3`}
                />
              </div>

              <label className="relative">
                <SlidersHorizontal
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400"
                />
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  className={`${inputClass} appearance-none pl-9 pr-9`}
                >
                  {roleFilters.map((role) => (
                    <option key={role} value={role}>
                      {role}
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
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className={`${inputClass} appearance-none px-3 pr-9`}
                >
                  {statusFilters.map((status) => (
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
                  className={`${inputClass} appearance-none px-3 pr-9`}
                >
                  <option value="All">All verification</option>
                  <option value="Verified">Verified</option>
                  <option value="Pending">Verification pending</option>
                  <option value="Unverified">Unverified</option>
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80 dark:border-slate-700 dark:bg-slate-800/80">
                {[
                  "User",
                  "Role",
                  "Account Status",
                  "Verification",
                  "Date Joined",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 first:pl-5 dark:text-slate-400"
                  >
                    {heading}
                  </th>
                ))}
                <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {!loading &&
                paginatedUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/60"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e9f2f5] text-sm font-bold text-[#034361] dark:bg-sky-500/15 dark:text-sky-300">
                          {user.avatar}
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-[#1d2d42] dark:text-slate-100">
                            {user.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                            {user.email}
                          </p>
                          <p className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                            ID: {user.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-semibold text-gray-700 dark:bg-slate-800 dark:text-slate-300">
                        {user.role}
                      </span>
                      {user.role !== "Property Seeker" && (
                        <p className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
                          {user.properties}{" "}
                          {user.properties === 1 ? "property" : "properties"}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={user.status} />
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={user.verification} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600 dark:text-slate-300">
                      {formatDate(user.joined)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          title="View user"
                          aria-label={`View ${user.name}`}
                          className={iconButtonClass}
                        >
                          <Eye size={16} />
                        </button>

                        {user.verification !== "Verified" &&
                          user.status !== "Suspended" && (
                            <button
                              type="button"
                              onClick={() => verifyUser(user)}
                              title="Mark verified"
                              aria-label={`Verify ${user.name}`}
                              className="rounded-lg border border-emerald-200 p-2 text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                            >
                              <ShieldCheck size={16} />
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => toggleAccountStatus(user)}
                          title={
                            user.status === "Suspended"
                              ? "Reactivate account"
                              : "Suspend account"
                          }
                          aria-label={
                            user.status === "Suspended"
                              ? `Reactivate ${user.name}`
                              : `Suspend ${user.name}`
                          }
                          className={`rounded-lg border p-2 transition ${user.status === "Suspended"
                            ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                            : "border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
                            }`}
                        >
                          {user.status === "Suspended" ? (
                            <RotateCcw size={16} />
                          ) : (
                            <Ban size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                      <Users size={23} />
                    </div>
                    <p className="mt-3 font-semibold text-gray-800 dark:text-slate-100">
                      No users found
                    </p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                      Try changing your search or filters.
                    </p>
                    <button
                      type="button"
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

        {/* Pagination controls */}
        <div className="border-t border-gray-100 px-4 py-3 transition-colors dark:border-slate-700 sm:px-5">
          <CustomPagination
            currentPage={currentPage}
            totalItems={filteredUsers.length}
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

        {/* Table footer */}
        <div className="flex flex-col gap-2 border-t border-gray-100 px-5 py-4 text-xs text-gray-500 transition-colors dark:border-slate-700 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing {paginatedUsers.length} of {filteredUsers.length} filtered
            users ({users.length} total)
          </span>
          <span>TALPLACE · User Management</span>
        </div>
      </section>

      {/* User details modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedUser(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-transparent bg-white shadow-2xl transition-colors dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-slate-700 sm:px-6">
              <div>
                <h2
                  id="user-modal-title"
                  className="text-lg font-bold text-[#1d2d42] dark:text-white"
                >
                  User Details
                </h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  Account ID: {selectedUser.id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-col items-center rounded-2xl bg-gray-50 p-5 text-center dark:bg-slate-800/70">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#e0edf2] text-2xl font-bold text-[#034361] dark:bg-sky-500/15 dark:text-sky-300">
                  {selectedUser.avatar}
                </div>

                <h3 className="mt-3 text-xl font-bold text-[#1d2d42] dark:text-white">
                  {selectedUser.name}
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  {selectedUser.role}
                </p>

                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <StatusBadge status={selectedUser.status} />
                  <StatusBadge status={selectedUser.verification} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                    <Mail size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Email address
                    </p>
                    <p className="mt-1 break-all text-sm font-medium text-gray-800 dark:text-slate-200">
                      {selectedUser.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                    <Phone size={17} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Phone number
                    </p>
                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-200">
                      {selectedUser.phone}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                    <MapPin size={17} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Location
                    </p>
                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-200">
                      {selectedUser.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                    <CalendarDays size={17} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Registration date
                    </p>
                    <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-200">
                      {formatDate(selectedUser.joined)}
                    </p>
                  </div>
                </div>

                {selectedUser.role !== "Property Seeker" && (
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-gray-100 p-2 text-gray-600 dark:bg-slate-800 dark:text-slate-300">
                      <Users size={17} />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 dark:text-slate-400">
                        Submitted properties
                      </p>
                      <p className="mt-1 text-sm font-medium text-gray-800 dark:text-slate-200">
                        {selectedUser.properties}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4 dark:border-slate-700">
                {selectedUser.verification !== "Verified" &&
                  selectedUser.status !== "Suspended" && (
                    <button
                      type="button"
                      onClick={() => verifyUser(selectedUser)}
                      className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
                    >
                      Mark verified
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => toggleAccountStatus(selectedUser)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${selectedUser.status === "Suspended"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                    }`}
                >
                  {selectedUser.status === "Suspended"
                    ? "Reactivate account"
                    : "Suspend account"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspension confirmation modal */}
      {confirmUser && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setConfirmUser(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="suspend-modal-title"
            className="w-full max-w-md rounded-2xl border border-transparent bg-white p-5 shadow-2xl transition-colors dark:border-slate-700 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <AlertCircle size={22} />
            </div>

            <h2
              id="suspend-modal-title"
              className="mt-4 text-lg font-bold text-[#1d2d42] dark:text-white"
            >
              Suspend this account?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-slate-400">
              You are about to suspend{" "}
              <strong className="text-gray-800 dark:text-slate-200">
                {confirmUser.name}
              </strong>
              . This demo only changes the account status in the current page.
              Connect the action to your backend before using it in production.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmUser(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmSuspend}
                disabled={Boolean(savingId)}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingId === confirmUser.id
                  ? "Processing..."
                  : "Confirm suspension"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
