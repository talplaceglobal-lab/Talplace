"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  UserRound,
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
  CheckCircle2,
  Home,
  UserCheck,
} from "lucide-react";
import CustomPagination from "@/component/admin/CustomPagination";



const statusStyles = {
  Active:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  Suspended:
    "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  Verified:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  Pending:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  Unverified:
    "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status] || statusStyles.Unverified
        }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>
        <div className="rounded-xl bg-[#034361]/10 p-3 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function OwnerModal({ owner, onClose, onVerify, onToggleStatus }) {
  if (!owner) return null;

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
              Owner details
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Review owner account information
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
            aria-label="Close owner details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#034361]/10 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
              {owner.type === "Company" ? (
                <Building2 size={30} />
              ) : (
                <UserRound size={30} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="break-words text-xl font-bold text-gray-900 dark:text-white">
                {owner.name}
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {owner.type} property owner · Owner #{owner.id}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusBadge status={owner.verification} />
                <StatusBadge status={owner.status} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: "Email address", value: owner.email, icon: Mail },
              { label: "Phone number", value: owner.phone, icon: Phone },
              { label: "Location", value: owner.location, icon: MapPin },
              {
                label: "Date joined",
                value: new Date(
                  owner.joined + "T00:00:00"
                ).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }),
                icon: CalendarDays,
              },
              { label: "Listed properties", value: owner.properties, icon: Home },
              { label: "Account type", value: owner.type, icon: UserRound },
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

          <div>
            <h4 className="mb-2 text-sm font-bold text-gray-900 dark:text-white">
              About owner
            </h4>
            <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">
              {owner.description}
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 dark:border-white/10 sm:flex-row sm:flex-wrap sm:justify-end">
            {owner.verification !== "Verified" && (
              <button
                onClick={() => onVerify(owner.id)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-semibold text-white hover:bg-[#02344b] dark:bg-[#D4AF37] dark:text-gray-950 dark:hover:bg-[#e5c34d]"
              >
                <Check size={17} />
                Mark as verified
              </button>
            )}
            <button
              onClick={() => onToggleStatus(owner.id)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${owner.status === "Suspended"
                  ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-400"
                  : "border-red-200 text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400"
                }`}
            >
              {owner.status === "Suspended" ? (
                <>
                  <RotateCcw size={17} /> Reactivate account
                </>
              ) : (
                <>
                  <Ban size={17} /> Suspend account
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminOwnersPage() {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [notice, setNotice] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);


  const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  useEffect(() => {
    let cancelled = false;

    async function fetchOwners() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/admin/owners`, {
          method: "GET",
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load owners.");
        }

        if (!cancelled) {
          setOwners(data.owners || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load owners.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchOwners();

    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(
    () => ({
      total: owners.length,
      verified: owners.filter(
        (owner) => owner.verification === "Verified"
      ).length,
      pending: owners.filter(
        (owner) => owner.verification === "Pending"
      ).length,
      suspended: owners.filter(
        (owner) => owner.status === "Suspended"
      ).length,
      properties: owners.reduce(
        (total, owner) => total + owner.properties,
        0
      ),
    }),
    [owners]
  );

  const filteredOwners = useMemo(() => {
    const query = search.trim().toLowerCase();

    return owners.filter((owner) => {
      const matchesSearch = [
        owner.name,
        owner.email,
        owner.phone,
        owner.location,
      ].some((value) => value.toLowerCase().includes(query));

      const matchesVerification =
        verificationFilter === "All" ||
        owner.verification === verificationFilter;

      const matchesStatus =
        statusFilter === "All" || owner.status === statusFilter;

      const matchesType =
        typeFilter === "All" || owner.type === typeFilter;

      return (
        matchesSearch &&
        matchesVerification &&
        matchesStatus &&
        matchesType
      );
    });
  }, [owners, search, verificationFilter, statusFilter, typeFilter]);

  // Reset pagination whenever search or filters change.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, verificationFilter, statusFilter, typeFilter]);

  // Only show owners belonging to the current page.
  const paginatedOwners = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredOwners.slice(startIndex, startIndex + pageSize);
  }, [filteredOwners, currentPage, pageSize]);

  async function verifyOwner(id) {
    try {
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/owners/${encodeURIComponent(id)}/verification`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ emailVerified: true }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to verify owner.");
      }

      setOwners((current) =>
        current.map((owner) =>
          owner.id === id
            ? { ...owner, verification: "Verified" }
            : owner
        )
      );

      setSelectedOwner((current) =>
        current?.id === id
          ? { ...current, verification: "Verified" }
          : current
      );

      setNotice(data.message);
    } catch (err) {
      setNotice(err.message || "Unable to verify owner.");
    }
  }

  async function toggleOwnerStatus(id) {
    const target = owners.find((owner) => owner.id === id);
    if (!target) return;

    const isActive = target.status === "Suspended";

    try {
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/owners/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isActive }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update owner status.");
      }

      const nextStatus = isActive ? "Active" : "Suspended";

      setOwners((current) =>
        current.map((owner) =>
          owner.id === id ? { ...owner, status: nextStatus } : owner
        )
      );

      setSelectedOwner((current) =>
        current?.id === id
          ? { ...current, status: nextStatus }
          : current
      );

      setNotice(data.message);
    } catch (err) {
      setNotice(err.message || "Unable to update owner status.");
    }
  }

  function resetFilters() {
    setSearch("");
    setVerificationFilter("All");
    setStatusFilter("All");
    setTypeFilter("All");
    setCurrentPage(1);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 dark:bg-[#0b1727] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#034361] dark:text-[#D4AF37]">
              USER MANAGEMENT
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Property Owners
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Manage owner accounts, review verification, and monitor listings.
            </p>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 dark:border-white/10 dark:bg-[#102033] dark:text-gray-200">
            <Users size={18} />
            {stats.total} owners
          </div>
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
            title="Total owners"
            value={stats.total}
            icon={Users}
            description="Registered owner accounts"
          />
          <StatCard
            title="Verified owners"
            value={stats.verified}
            icon={ShieldCheck}
            description="Owners marked as verified"
          />
          <StatCard
            title="Pending verification"
            value={stats.pending}
            icon={Clock3}
            description="Awaiting review"
          />
          <StatCard
            title="Suspended accounts"
            value={stats.suspended}
            icon={AlertCircle}
            description="Accounts currently suspended"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
              <Home size={22} />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Properties listed by owners
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {stats.properties}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300">
              <UserCheck size={22} />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Individual and company owners
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {owners.filter((owner) => owner.type === "Individual").length}
                <span className="mx-2 text-sm font-normal text-gray-400">
                  individual
                </span>
                {owners.filter((owner) => owner.type === "Company").length}
                <span className="ml-2 text-sm font-normal text-gray-400">
                  companies
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
          <div className="border-b border-gray-200 p-4 dark:border-white/10 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  All property owners
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Search and manage registered owners.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex">
                <div className="relative sm:col-span-2 xl:w-64">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search owners..."
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-white dark:focus:border-[#D4AF37]"
                  />
                </div>

                {[
                  {
                    value: verificationFilter,
                    setter: setVerificationFilter,
                    options: ["All", "Verified", "Pending", "Unverified"],
                    label: "Verification",
                  },
                  {
                    value: statusFilter,
                    setter: setStatusFilter,
                    options: ["All", "Active", "Suspended"],
                    label: "Account status",
                  },
                  {
                    value: typeFilter,
                    setter: setTypeFilter,
                    options: ["All", "Individual", "Company"],
                    label: "Owner type",
                  },
                ].map((filter) => (
                  <div key={filter.label} className="relative">
                    <select
                      value={filter.value}
                      onChange={(event) => filter.setter(event.target.value)}
                      aria-label={filter.label}
                      className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 dark:focus:border-[#D4AF37] xl:w-40"
                    >
                      {filter.options.map((option) => (
                        <option key={option} value={option}>
                          {option === "All"
                            ? `All ${filter.label.toLowerCase()}`
                            : option}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>


          {loading && (
            <p className="p-5 text-sm text-gray-500 dark:text-gray-400">
              Loading property owners...
            </p>
          )}

          {!loading && error && (
            <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
              <button
                onClick={() => window.location.reload()}
                className="ml-3 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-gray-50 dark:bg-white/[0.03]">
                <tr className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-4 font-semibold">Owner</th>
                  <th className="px-5 py-4 font-semibold">Location</th>
                  <th className="px-5 py-4 font-semibold">Properties</th>
                  <th className="px-5 py-4 font-semibold">Verification</th>
                  <th className="px-5 py-4 font-semibold">Account</th>
                  <th className="px-5 py-4 font-semibold">Joined</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {paginatedOwners.map((owner) => (
                  <tr
                    key={owner.id}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-sm font-bold text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                          {owner.type === "Company" ? (
                            <Building2 size={20} />
                          ) : (
                            owner.name
                              .split(" ")
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join("")
                              .toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {owner.name}
                          </p>
                          <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500 dark:text-gray-400">
                            {owner.email}
                          </p>
                          <span className="mt-1 inline-block text-[11px] text-gray-400">
                            {owner.type}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <MapPin size={15} className="shrink-0 text-gray-400" />
                        {owner.location}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                        <Home size={16} className="text-gray-400" />
                        {owner.properties}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={owner.verification} />
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={owner.status} />
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {new Date(
                        owner.joined + "T00:00:00"
                      ).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button
                          onClick={() => setSelectedOwner(owner)}
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#034361] hover:text-[#034361] dark:border-white/10 dark:text-gray-200 dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37]"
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

            {filteredOwners.length === 0 && (
              <div className="px-5 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-white/5">
                  <Search size={24} />
                </div>
                <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
                  No owners found
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Try changing your search or filters.
                </p>
                <button
                  onClick={resetFilters}
                  className="mt-4 text-sm font-semibold text-[#034361] hover:underline dark:text-[#D4AF37]"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>

          {/* Pagination controls */}
          <div className="border-t border-gray-200 px-4 py-3 dark:border-white/10 sm:px-5">
            <CustomPagination
              currentPage={currentPage}
              totalItems={filteredOwners.length}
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
                {paginatedOwners.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {owners.length}
              </span>{" "}
              total owners
            </p>
            <p>Demo data · Changes are not saved to a backend</p>
          </div>
        </div>
      </div>

      <OwnerModal
        owner={selectedOwner}
        onClose={() => setSelectedOwner(null)}
        onVerify={verifyOwner}
        onToggleStatus={toggleOwnerStatus}
      />
    </div>
  );
}