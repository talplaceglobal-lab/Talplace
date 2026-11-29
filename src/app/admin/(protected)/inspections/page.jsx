"use client";

import { useEffect, useMemo, useState } from "react";
import CustomPagination from "@/component/admin/CustomPagination";
import {
  Search,
  CalendarDays,
  Clock3,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  MapPin,
  Mail,
  Phone,
  UserRound,
  Building2,
  Home,
  ChevronDown,
  ClipboardList,
} from "lucide-react";



const statusStyles = {
  Pending:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  Scheduled:
    "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  Completed:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  Cancelled:
    "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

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

function StatCard({ title, value, icon: Icon, color, description }) {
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
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function InspectionModal({
  inspection,
  onClose,
  onUpdateStatus,
  saving = false,
}) {
  if (!inspection) return null;

  const canUpdate =
    inspection.status === "Pending" ||
    inspection.status === "Scheduled";

  const formattedDate = new Date(
    inspection.date + "T00:00:00"
  ).toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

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
              Inspection details
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Booking ID: {inspection.id}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close inspection details"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-[#034361]/10 p-3 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                <Building2 size={25} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="break-words text-lg font-bold text-gray-900 dark:text-white">
                  {inspection.property}
                </h3>

                <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <MapPin size={15} />
                  {inspection.location}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge status={inspection.status} />

                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 dark:bg-white/10 dark:text-gray-300">
                    {inspection.type} inspection
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <CalendarDays size={16} />
                <span className="text-xs">Inspection date</span>
              </div>

              <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                {formattedDate}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Clock3 size={16} />
                <span className="text-xs">Inspection time</span>
              </div>

              <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                {inspection.time}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
            <h4 className="mb-4 text-sm font-bold text-gray-900 dark:text-white">
              Property seeker
            </h4>

            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-gray-100 p-3 text-gray-600 dark:bg-white/10 dark:text-gray-300">
                <UserRound size={22} />
              </div>

              <div className="min-w-0">
                <p className="font-semibold text-gray-900 dark:text-white">
                  {inspection.seeker}
                </p>

                <p className="mt-2 flex items-start gap-2 break-all text-sm text-gray-500 dark:text-gray-400">
                  <Mail size={15} className="mt-0.5 shrink-0" />
                  {inspection.seekerEmail}
                </p>

                <p className="mt-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <Phone size={15} />
                  {inspection.seekerPhone}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Property owner
              </p>

              <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                {inspection.owner}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Assigned agent
              </p>

              <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                {inspection.agent}
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
              Booking notes
            </h4>

            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              {inspection.notes}
            </p>
          </div>

          {canUpdate ? (
            <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 dark:border-white/10 sm:flex-row sm:flex-wrap sm:justify-end">
              <button
                onClick={() =>
                  onUpdateStatus(inspection.id, "Cancelled")
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <XCircle size={17} />
                Cancel inspection
              </button>

              {inspection.status === "Pending" && (
                <button
                  onClick={() =>
                    onUpdateStatus(inspection.id, "Scheduled")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-500/30 dark:text-blue-400 dark:hover:bg-blue-500/10"
                >
                  <CalendarDays size={17} />
                  Confirm booking
                </button>
              )}

              <button
                onClick={() =>
                  onUpdateStatus(inspection.id, "Completed")
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-4 py-3 text-sm font-semibold text-white hover:bg-[#02344b] dark:bg-[#D4AF37] dark:text-gray-950 dark:hover:bg-[#e5c34d]"
              >
                <CheckCircle2 size={17} />
                Mark completed
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-white/5 dark:text-gray-300">
              This inspection is {inspection.status.toLowerCase()}. No
              further status changes are available in this demo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminInspectionsPage() {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedInspection, setSelectedInspection] = useState(null);
  const [notice, setNotice] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);





  useEffect(() => {
    let cancelled = false;

    async function fetchInspections() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/admin/inspections`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load inspections."
          );
        }

        if (!cancelled) {
          setInspections(
            (data.inspections || []).map((item) => ({
              ...item,
              date: item.date
                ? String(item.date).slice(0, 10)
                : "",
              time: item.time || "",
              notes: item.notes || "No notes provided.",
              seekerEmail: item.seekerEmail || "Not provided",
              seekerPhone: item.seekerPhone || "Not provided",
              owner: item.owner || "Not assigned",
              agent: item.agent || "Not assigned",
              location: item.location || "Location unavailable",
            }))
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load inspections.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInspections();

    return () => {
      cancelled = true;
    };
  }, []);



  const stats = useMemo(
    () => ({
      total: inspections.length,
      pending: inspections.filter(
        (item) => item.status === "Pending"
      ).length,
      scheduled: inspections.filter(
        (item) => item.status === "Scheduled"
      ).length,
      completed: inspections.filter(
        (item) => item.status === "Completed"
      ).length,
      cancelled: inspections.filter(
        (item) => item.status === "Cancelled"
      ).length,
    }),
    [inspections]
  );

  const filteredInspections = useMemo(() => {
    const query = search.trim().toLowerCase();

    return inspections.filter((item) => {
      const matchesSearch = [
        item.id,
        item.property,
        item.location,
        item.seeker,
        item.owner,
        item.agent,
      ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesType =
        typeFilter === "All" || item.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [inspections, search, statusFilter, typeFilter]);

  // Reset pagination when the search or filters change.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, typeFilter]);

  // Only display inspections for the current page.
  const paginatedInspections = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return filteredInspections.slice(
      startIndex,
      startIndex + pageSize
    );
  }, [filteredInspections, currentPage, pageSize]);

  async function updateInspectionStatus(id, status) {
    const inspection = inspections.find((item) => item.id === id);

    if (!inspection || saving) return;

    const allowed =
      inspection.status === "Pending" ||
      inspection.status === "Scheduled";

    if (!allowed) return;

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/inspections/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update inspection."
        );
      }

      setInspections((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, status: data.inspection.status }
            : item
        )
      );

      setSelectedInspection((current) =>
        current?.id === id
          ? { ...current, status: data.inspection.status }
          : current
      );

      setNotice(data.message || `Inspection ${id} updated successfully.`);
    } catch (err) {
      setError(err.message || "Failed to update inspection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 dark:bg-[#0b1727] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div>
          <p className="text-sm font-semibold text-[#034361] dark:text-[#D4AF37]">
            PROPERTY MANAGEMENT
          </p>

          <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            Inspections
          </h1>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Monitor property viewing bookings and manage inspection
            schedules.
          </p>
        </div>


        {loading && (
          <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600 dark:border-white/10 dark:bg-[#102033] dark:text-gray-300">
            Loading inspection bookings...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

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
            title="Total inspections"
            value={stats.total}
            icon={ClipboardList}
            description="All inspection bookings"
            color="bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
          />

          <StatCard
            title="Pending requests"
            value={stats.pending}
            icon={Clock3}
            description="Awaiting confirmation"
            color="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
          />

          <StatCard
            title="Scheduled"
            value={stats.scheduled}
            icon={CalendarDays}
            description="Confirmed viewings"
            color="bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
          />

          <StatCard
            title="Completed"
            value={stats.completed}
            icon={CheckCircle2}
            description="Completed inspections"
            color="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="rounded-xl bg-red-50 p-3 text-red-700 dark:bg-red-500/10 dark:text-red-300">
              <XCircle size={22} />
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Cancelled inspections
              </p>

              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {stats.cancelled}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300">
              <Home size={22} />
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Inspection type
              </p>

              <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                Physical and virtual viewings
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Manage both booking types in one place.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
          <div className="flex flex-col gap-4 border-b border-gray-200 p-4 dark:border-white/10 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                All inspections
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Search, review, and update inspection bookings.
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
                  placeholder="Search property, seeker, ID..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1727] dark:text-white dark:focus:border-[#D4AF37]"
                />
              </div>

              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  aria-label="Filter by inspection status"
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-9 text-sm text-gray-700 outline-none dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 sm:w-44"
                >
                  <option value="All">All statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
              </div>

              <div className="relative">
                <select
                  value={typeFilter}
                  onChange={(event) =>
                    setTypeFilter(event.target.value)
                  }
                  aria-label="Filter by inspection type"
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-3 pr-9 text-sm text-gray-700 outline-none dark:border-white/10 dark:bg-[#0b1727] dark:text-gray-200 sm:w-44"
                >
                  <option value="All">All types</option>
                  <option value="Physical">Physical</option>
                  <option value="Virtual">Virtual</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-gray-50 dark:bg-white/[0.03]">
                <tr className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-4 font-semibold">Property</th>
                  <th className="px-5 py-4 font-semibold">
                    Property seeker
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Date and time
                  </th>
                  <th className="px-5 py-4 font-semibold">Type</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {paginatedInspections.map((inspection) => (
                  <tr
                    key={inspection.id}
                    className="transition hover:bg-gray-50/80 dark:hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-[#034361]/10 p-2.5 text-[#034361] dark:bg-[#D4AF37]/10 dark:text-[#D4AF37]">
                          <Building2 size={20} />
                        </div>

                        <div>
                          <p className="max-w-[240px] text-sm font-semibold text-gray-900 dark:text-white">
                            {inspection.property}
                          </p>

                          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                            <MapPin size={13} />
                            {inspection.location}
                          </p>

                          <p className="mt-1 text-[11px] text-gray-400">
                            {inspection.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {inspection.seeker}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Owner: {inspection.owner}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {new Date(
                          inspection.date + "T00:00:00"
                        ).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <Clock3 size={13} />
                        {inspection.time}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-white/10 dark:text-gray-300">
                        {inspection.type}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={inspection.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button
                          onClick={() =>
                            setSelectedInspection(inspection)
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-[#034361] hover:text-[#034361] dark:border-white/10 dark:text-gray-200 dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37]"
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

            {!loading && !error && filteredInspections.length === 0 && (
              <div className="px-5 py-16 text-center">
                <CalendarDays
                  size={30}
                  className="mx-auto text-gray-400"
                />

                <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
                  No inspections found
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Try changing your search or filters.
                </p>

                <button
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                    setTypeFilter("All");
                  }}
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
              totalItems={filteredInspections.length}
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

          {/* Results summary */}
          <div className="flex flex-col gap-2 border-t border-gray-200 px-5 py-4 text-sm text-gray-500 dark:border-white/10 dark:text-gray-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {paginatedInspections.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {filteredInspections.length}
              </span>{" "}
              matching inspections
            </p>

            <p>Inspection bookings are managed from the database.</p>
          </div>
        </div>
      </div>

      <InspectionModal
        key={selectedInspection?.id || "no-inspection"}
        inspection={selectedInspection}
        onClose={() => setSelectedInspection(null)}
        onUpdateStatus={updateInspectionStatus}
        saving={saving}
      />
    </div>
  );
}