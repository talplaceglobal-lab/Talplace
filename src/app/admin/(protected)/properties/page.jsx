
"use client";
import {
  Search,
  SlidersHorizontal,
  Building2,
  Clock3,
  CheckCircle2,
  Flag,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Eye,
  Check,
  X,
  MoreHorizontal,
  ChevronDown,
  CalendarDays,
  UserRound,
  RotateCcw,
  House,
  AlertCircle,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";
import { useEffect, useMemo, useState } from "react";



const filters = ["All", "Pending", "Approved", "Rejected", "Reported"];

// API BASE URL
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function formatPrice(price, listingType) {
  const amount = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(price);

  return `₦${amount}${listingType === "Rent" ? "/yr" : ""}`;
}

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  const styles = {
    Pending:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
    Approved:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
    Rejected:
      "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
    Reported:
      "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] ||
        "bg-gray-100 text-gray-700 ring-gray-200 dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-600"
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

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [listingType, setListingType] = useState("All");
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [notice, setNotice] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [rejectingId, setRejectingId] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stats = useMemo(
    () => ({
      total: properties.length,
      pending: properties.filter((p) => p.status === "Pending").length,
      approved: properties.filter((p) => p.status === "Approved").length,
      reported: properties.filter((p) => p.reported).length,
    }),
    [properties]
  );

  const filteredProperties = useMemo(() => {
    const query = search.trim().toLowerCase();

    return properties.filter((property) => {
      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "Reported"
          ? property.reported
          : property.status === activeFilter);

      const matchesType =
        listingType === "All" || property.listingType === listingType;

      const matchesSearch =
        !query ||
        [
          property.id,
          property.title,
          property.location,
          property.owner,
          property.propertyType,
        ].some((value) => value.toLowerCase().includes(query));

      return matchesFilter && matchesType && matchesSearch;
    });
  }, [properties, activeFilter, listingType, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProperties.length / pageSize)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProperties = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;

    return filteredProperties.slice(startIndex, startIndex + pageSize);
  }, [filteredProperties, safeCurrentPage, pageSize]);

  function resetPagination() {
    setCurrentPage(1);
  }

  function handlePageSizeChange(newSize) {
    setPageSize(newSize);
    setCurrentPage(1);
  }

  function updateProperty(id, changes, message) {
    setProperties((current) =>
      current.map((property) =>
        property.id === id ? { ...property, ...changes } : property
      )
    );

    setNotice(message);
    setSelectedProperty(null);
    setRejectingId(null);
    setRejectReason("");
  }

  async function approveProperty(property) {
    try {
      setSavingId(property.id);
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/properties/${property.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            status: "PUBLISHED",
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to approve this property."
        );
      }

      // Update the frontend only after the database confirms success.
      setProperties((current) =>
        current.map((item) =>
          item.id === property.id
            ? {
              ...item,
              status: "Approved",
              reported: false,
            }
            : item
        )
      );

      setNotice(`"${property.title}" has been approved successfully.`);
      setSelectedProperty(null);
    } catch (error) {
      console.error("Approve property error:", error);

      setNotice(
        error.message || "Something went wrong while approving this property."
      );
    } finally {
      setSavingId(null);
    }
  }

  function rejectProperty(id) {
    if (!rejectReason.trim()) {
      setNotice("Please enter a reason for rejecting this property.");
      return;
    }

    updateProperty(
      id,
      { status: "Rejected", rejectionReason: rejectReason.trim() },
      "Property rejected. The rejection reason has been saved locally."
    );
  }

  function toggleReported(property) {
    const reported = !property.reported;

    updateProperty(
      property.id,
      { reported },
      reported
        ? "Property flagged for review."
        : "Property removed from the reported list."
    );
  }

  async function toggleFeatured(property) {
    const newFeaturedStatus = !property.featured;

    try {
      setSavingId(property.id);
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/properties/${property.id}/flags`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            featured: newFeaturedStatus,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update featured status."
        );
      }

      setProperties((current) =>
        current.map((item) =>
          item.id === property.id
            ? { ...item, featured: data.property.featured }
            : item
        )
      );

      setSelectedProperty((current) =>
        current?.id === property.id
          ? { ...current, featured: data.property.featured }
          : current
      );

      setNotice(
        newFeaturedStatus
          ? "Property added to featured listings."
          : "Property removed from featured listings."
      );
    } catch (error) {
      console.error("Toggle featured property error:", error);
      setNotice(error.message || "Unable to update featured status.");
    } finally {
      setSavingId(null);
    }
  }



  async function toggleVerified(property) {
    const newVerifiedStatus = !property.verified;

    try {
      setSavingId(property.id);
      setNotice("");

      const response = await fetch(
        `${API_URL}/api/admin/properties/${property.id}/flags`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            verified: newVerifiedStatus,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update verification status."
        );
      }

      setProperties((current) =>
        current.map((item) =>
          item.id === property.id
            ? {
              ...item,
              verified: data.property.verified,
              verifiedAt: data.property.verifiedAt || null,
            }
            : item
        )
      );

      setSelectedProperty((current) =>
        current?.id === property.id
          ? {
            ...current,
            verified: data.property.verified,
            verifiedAt: data.property.verifiedAt || null,
          }
          : current
      );

      setNotice(
        newVerifiedStatus
          ? "Property successfully verified."
          : "Property verification removed."
      );
    } catch (error) {
      console.error("Toggle verified property error:", error);
      setNotice(error.message || "Unable to update verification status.");
    } finally {
      setSavingId(null);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchProperties() {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch(
          `${API_URL}/api/admin/properties`,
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
            data.message || "Unable to load properties."
          );
        }

        const mappedProperties = (data.properties || []).map(
          (property) => ({
            id: property.id,
            title: property.title || "Untitled property",

            location: [
              property.address,
              property.city,
              property.state,
            ]
              .filter(Boolean)
              .join(", ") || property.country || "Location not provided",

            price: Number(property.price || 0),

            listingType:
              property.listingType === "SALE"
                ? "Sale"
                : property.listingType === "RENT"
                  ? "Rent"
                  : "Short Let",

            propertyType:
              property.type === "DUPLEX"
                ? "Duplex"
                : property.type === "HOUSE"
                  ? "House"
                  : property.type === "APARTMENT"
                    ? "Apartment"
                    : property.type === "SHORT_LET"
                      ? "Short Let"
                      : property.type || "Other",

            bedrooms: property.bedrooms ?? 0,
            bathrooms: property.bathrooms ?? 0,

            size: property.area
              ? `${property.area} ${property.areaUnit || "sqm"}`
              : "Not specified",

            owner: property.ownerName || "Unknown owner",
            role: property.ownerRole || "User",

            submitted: property.createdAt
              ? String(property.createdAt).slice(0, 10)
              : "",

            status:
              property.status === "PUBLISHED"
                ? "Approved"
                : property.status === "DRAFT"
                  ? "Pending"
                  : "Archived",

            image: property.image || "",

            description:
              property.description || "No description provided.",

            featured: Boolean(property.featured),
            verified: Boolean(property.verified),
            verifiedAt: property.verifiedAt || null,

            // Reported status is managed separately.
            reported: false,

            rejectionReason: "",
          })
        );

        if (!cancelled) {
          setProperties(mappedProperties);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error.message || "Something went wrong while loading properties."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProperties();

    return () => {
      cancelled = true;
    };
  }, [API_URL]);

  return (
    <div className="properties-page min-h-screen min-w-0 space-y-6 text-slate-800 transition-colors duration-300 dark:text-slate-100">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
            <House size={16} />
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#034361] dark:text-sky-400">
              Properties
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1d2d42] dark:text-white sm:text-3xl">
            Property Management
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Review, approve, and manage properties listed on TALPLACE.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <CalendarDays size={16} />
          <span>
            {new Date().toLocaleDateString("en-NG", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      {/* Feedback notification */}
      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-[#034361]/20 bg-sky-50 px-4 py-3 text-sm text-[#034361] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-sky-100 dark:hover:bg-sky-900"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Properties"
          value={stats.total}
          subtitle="All submitted listings"
          icon={Building2}
          iconStyle="bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
        />

        <StatCard
          title="Pending Approval"
          value={stats.pending}
          subtitle="Awaiting admin review"
          icon={Clock3}
          iconStyle="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
        />

        <StatCard
          title="Approved Listings"
          value={stats.approved}
          subtitle="Approved in this list"
          icon={CheckCircle2}
          iconStyle="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
        />

        <StatCard
          title="Reported Properties"
          value={stats.reported}
          subtitle="Flagged for investigation"
          icon={Flag}
          iconStyle="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
        />
      </div>

      {/* Main table section */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">
        {/* Table toolbar */}
        <div className="border-b border-gray-200 p-4 transition-colors dark:border-slate-700 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1d2d42] dark:text-white">
                All Listings
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                {filteredProperties.length}{" "}
                {filteredProperties.length === 1
                  ? "property"
                  : "properties"}{" "}
                found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 sm:min-w-[250px]">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    resetPagination();
                  }}
                  placeholder="Search properties..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
                />
              </div>

              <label className="relative">
                <SlidersHorizontal
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400"
                />

                <select
                  value={listingType}
                  onChange={(event) => {
                    setListingType(event.target.value);
                    resetPagination();
                  }}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-sky-500 sm:w-auto"
                >
                  <option value="All">All listing types</option>
                  <option value="Sale">For Sale</option>
                  <option value="Rent">For Rent</option>
                  <option value="Short Let">Short Let</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
              </label>
            </div>
          </div>

          {/* Status filters */}
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            {filters.map((filter) => {
              const count =
                filter === "All"
                  ? properties.length
                  : filter === "Reported"
                    ? properties.filter((p) => p.reported).length
                    : properties.filter((p) => p.status === filter).length;

              const active = activeFilter === filter;

              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => {
                    setActiveFilter(filter);
                    resetPagination();
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${active
                    ? "bg-[#034361] text-white shadow-sm"
                    : "bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                >
                  {filter}

                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs ${active
                      ? "bg-white/15 text-white"
                      : "bg-white text-gray-500 dark:bg-slate-700 dark:text-slate-300"
                      }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Properties table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80 dark:border-slate-700 dark:bg-slate-800/70">
                {[
                  "Property",
                  "Owner / Agent",
                  "Price",
                  "Submitted",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-slate-400 first:pl-5"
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
              {paginatedProperties.map((property) => (
                <tr
                  key={property.id}
                  className="transition hover:bg-gray-50/70 dark:hover:bg-slate-800/60"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={property.image}
                        alt={property.title}
                        className="h-[68px] w-[90px] shrink-0 rounded-xl border border-gray-100 object-cover dark:border-slate-700"
                      />

                      <div className="min-w-0 max-w-[270px]">
                        <p className="line-clamp-2 text-sm font-bold text-[#1d2d42] dark:text-white">
                          {property.title}
                        </p>

                        <p className="mt-1.5 flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
                          <MapPin size={13} className="shrink-0" />
                          <span className="truncate">{property.location}</span>
                        </p>

                        <p className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                          ID: {property.id}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[#034361] dark:bg-sky-500/15 dark:text-sky-300">
                        <UserRound size={17} />
                      </div>

                      <div>
                        <p className="max-w-[150px] truncate text-sm font-semibold text-gray-800 dark:text-slate-200">
                          {property.owner}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                          {property.role}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <p className="whitespace-nowrap text-sm font-bold text-[#1d2d42] dark:text-white">
                      {formatPrice(property.price, property.listingType)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                      For {property.listingType.toLowerCase()}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600 dark:text-slate-300">
                    {formatDate(property.submitted)}
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <StatusBadge status={property.status} />

                      {property.reported && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 dark:text-orange-400">
                          <Flag size={12} />
                          Reported
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedProperty(property)}
                        title="View property"
                        aria-label={`View ${property.title}`}
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#034361] dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-800 dark:hover:bg-sky-950 dark:hover:text-sky-300"
                      >
                        <Eye size={16} />
                      </button>

                      {property.status === "Pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => approveProperty(property)}
                            disabled={savingId === property.id}
                            title="Approve property"
                            aria-label={`Approve ${property.title}`}
                            className="rounded-lg border border-emerald-200 p-2 text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950"
                          >
                            {savingId === property.id ? (
                              <span className="block h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                            ) : (
                              <Check size={16} />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(property.id);
                              setRejectReason("");
                            }}
                            title="Reject property"
                            aria-label={`Reject ${property.title}`}
                            className="rounded-lg border border-rose-200 p-2 text-rose-600 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950"
                          >
                            <X size={16} />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleReported(property)}
                        title={
                          property.reported
                            ? "Unflag property"
                            : "Flag property"
                        }
                        aria-label={
                          property.reported
                            ? "Unflag property"
                            : "Flag property"
                        }
                        className={`rounded-lg border p-2 transition ${property.reported
                          ? "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-500/15 dark:text-orange-300"
                          : "border-gray-200 text-gray-500 hover:bg-orange-50 hover:text-orange-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-orange-950 dark:hover:text-orange-300"
                          }`}
                      >
                        <Flag size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleVerified(property)}
                        disabled={savingId === property.id}
                        title={
                          property.verified
                            ? "Remove verification"
                            : "Verify property"
                        }
                        aria-label={
                          property.verified
                            ? `Remove verification from ${property.title}`
                            : `Verify ${property.title}`
                        }
                        className={`inline-flex items-center justify-center rounded-lg border px-3 py-2 transition ${property.verified
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-gray-200 text-gray-500 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-emerald-950 dark:hover:text-emerald-300"
                          }`}
                      >
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold">
                          <CheckCircle2 size={16} />
                          {property.verified ? "Verified" : "Verify"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFeatured(property)}
                        disabled={savingId === property.id}
                        title={
                          property.featured
                            ? "Remove featured status"
                            : "Feature property"
                        }
                        aria-label="Toggle featured status"
                        className={`rounded-lg border p-2 transition ${property.featured
                          ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                          : "border-gray-200 text-gray-500 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-amber-950 dark:hover:text-amber-300"
                          }`}
                      >
                        <MoreHorizontal size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredProperties.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                      <Building2 size={23} />
                    </div>

                    <p className="mt-3 font-semibold text-gray-800 dark:text-white">
                      No properties found
                    </p>

                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                      Try another search term or change your filters.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setActiveFilter("All");
                        setListingType("All");
                        setCurrentPage(1);
                      }}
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

        {/* Reusable pagination */}
        <div className="px-4 transition-colors dark:bg-slate-900 sm:px-5">
          <CustomPagination
            currentPage={safeCurrentPage}
            totalItems={filteredProperties.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </section>

      {/* Property details modal */}
      {selectedProperty && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProperty(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="property-modal-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-transparent bg-white text-slate-800 shadow-2xl transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-slate-700 sm:px-6">
              <div>
                <h2
                  id="property-modal-title"
                  className="text-lg font-bold text-[#1d2d42] dark:text-white"
                >
                  Property Details
                </h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  Listing ID: {selectedProperty.id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                aria-label="Close property details"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <img
                src={selectedProperty.image}
                alt={selectedProperty.title}
                className="h-56 w-full rounded-xl object-cover sm:h-72"
              />

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedProperty.status} />

                  {selectedProperty.reported && (
                    <StatusBadge status="Reported" />
                  )}

                  {selectedProperty.featured && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                      Featured
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-xl font-bold text-[#1d2d42] dark:text-white">
                  {selectedProperty.title}
                </h3>

                <p className="mt-2 flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400">
                  <MapPin size={16} />
                  {selectedProperty.location}
                </p>

                <p className="mt-3 text-2xl font-bold text-[#034361] dark:text-sky-400">
                  {formatPrice(
                    selectedProperty.price,
                    selectedProperty.listingType
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-800">
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Property type
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-slate-200">
                    {selectedProperty.propertyType}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-800">
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Listing type
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-slate-200">
                    {selectedProperty.listingType}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-800">
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Property size
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-gray-800 dark:text-slate-200">
                    <Maximize2 size={14} />
                    {selectedProperty.size}
                  </p>
                </div>

                {selectedProperty.bedrooms > 0 && (
                  <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-800">
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Bedrooms
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-gray-800 dark:text-slate-200">
                      <BedDouble size={14} />
                      {selectedProperty.bedrooms}
                    </p>
                  </div>
                )}

                {selectedProperty.bathrooms > 0 && (
                  <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-800">
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Bathrooms
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-gray-800 dark:text-slate-200">
                      <Bath size={14} />
                      {selectedProperty.bathrooms}
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-gray-50 p-3 dark:bg-slate-800">
                  <p className="text-xs text-gray-500 dark:text-slate-400">
                    Date submitted
                  </p>
                  <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-slate-200">
                    {formatDate(selectedProperty.submitted)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-gray-800 dark:text-slate-200">
                  Description
                </h4>
                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-slate-300">
                  {selectedProperty.description}
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Submitted by
                </p>
                <p className="mt-2 font-semibold text-[#1d2d42] dark:text-white">
                  {selectedProperty.owner}
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  {selectedProperty.role}
                </p>
              </div>

              {selectedProperty.rejectionReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/40">
                  <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                    Rejection reason
                  </p>
                  <p className="mt-1 text-sm text-rose-700 dark:text-rose-200">
                    {selectedProperty.rejectionReason}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => toggleVerified(selectedProperty)}
                  disabled={savingId === selectedProperty.id}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    selectedProperty.verified
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-gray-200 text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-emerald-950 dark:hover:text-emerald-300"
                  }`}
                >
                  {savingId === selectedProperty.id
                    ? "Saving..."
                    : selectedProperty.verified
                      ? "Remove verification"
                      : "Activate verification"}
                </button>

                <button
                  type="button"
                  onClick={() => toggleFeatured(selectedProperty)}
                  disabled={savingId === selectedProperty.id}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {selectedProperty.featured
                    ? "Remove featured"
                    : "Mark featured"}
                </button>

                {selectedProperty.status === "Pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingId(selectedProperty.id);
                        setSelectedProperty(null);
                        setRejectReason("");
                      }}
                      className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950"
                    >
                      Reject
                    </button>

                    <button
                      type="button"
                      onClick={() => approveProperty(selectedProperty)}
                      disabled={savingId === selectedProperty.id}
                      className="rounded-xl bg-[#034361] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-700 dark:hover:bg-sky-600"
                    >
                      {savingId === selectedProperty.id
                        ? "Approving..."
                        : "Approve property"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection modal */}
      {rejectingId && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0b1725]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setRejectingId(null);
              setRejectReason("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
            className="w-full max-w-md rounded-2xl border border-transparent bg-white p-5 text-slate-800 shadow-2xl transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:p-6"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <AlertCircle size={22} />
            </div>

            <h2
              id="reject-modal-title"
              className="mt-4 text-lg font-bold text-[#1d2d42] dark:text-white"
            >
              Reject property listing?
            </h2>

            <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-slate-400">
              Provide a reason so the property owner or agent knows what needs
              to be corrected.
            </p>

            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={4}
              placeholder="e.g. Please provide valid ownership documents..."
              className="mt-4 w-full resize-y rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-rose-500 dark:focus:ring-rose-900/40"
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectingId(null);
                  setRejectReason("");
                }}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => rejectProperty(rejectingId)}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
              >
                Confirm rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
