
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  FilePenLine,
  AlertCircle,
  Archive,
  RefreshCw,
  Plus,
  ArrowUpRight,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
  Handshake,
} from "lucide-react";
import Link from "next/link";
import UnifiedPropertyTable from "./UnifiedPropertyTable";
import AgentMarketingAuthorizations from "./AgentMarketingAuthorizations";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
const PAGE_SIZE = 12;

const statusCards = [
  {
    id: "all",
    label: "Total listings",
    icon: Building2,
    color: "text-[#034361]",
    background: "bg-blue-50 dark:bg-blue-950/30",
  },
  {
    id: "PUBLISHED",
    label: "Published",
    icon: CheckCircle2,
    color: "text-emerald-600",
    background: "bg-emerald-50 dark:bg-emerald-950/30",
  },
  {
    id: "DRAFT",
    label: "Drafts",
    icon: FilePenLine,
    color: "text-amber-600",
    background: "bg-amber-50 dark:bg-amber-950/30",
  },
  {
    id: "PENDING_REVIEW",
    label: "Pending review",
    icon: Clock,
    color: "text-amber-600",
    background: "bg-amber-50 dark:bg-amber-950/30",
  },
  {
    id: "REJECTED",
    label: "Rejected",
    icon: AlertCircle,
    color: "text-red-600",
    background: "bg-red-50 dark:bg-red-950/30",
  },
  {
    id: "ARCHIVED",
    label: "Archived",
    icon: Archive,
    color: "text-slate-600 dark:text-slate-300",
    background: "bg-slate-100 dark:bg-slate-800",
  },
];

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Unable to load your listings.");
  }

  return data;
}

export default function MyListingsDashboard({
  activeSection = "overview",
}) {
  const [listings, setListings] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("properties");
  const [pendingAuthorizationCount, setPendingAuthorizationCount] =
    useState(null);

  const [counts, setCounts] = useState({
    all: 0,
    PUBLISHED: 0,
    DRAFT: 0,
    PENDING_REVIEW: 0,
    REJECTED: 0,
    ARCHIVED: 0,
  });

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const handlePendingCountChange = useCallback((count) => {
    setPendingAuthorizationCount(count);
  }, []);

  const loadCurrentUser = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setCurrentUser(null);
        return;
      }

      setCurrentUser(data.user || null);
    } catch (err) {
      console.error("Load dashboard user error:", err);
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadCurrentUser();
    }, 0);

    const handleAuthChange = () => {
      void loadCurrentUser();
    };

    window.addEventListener("authChanged", handleAuthChange);

    return () => {
      window.clearTimeout(initialLoad);
      window.removeEventListener("authChanged", handleAuthChange);
    };
  }, [loadCurrentUser]);

  useEffect(() => {
    const filterMap = {
      overview: "all",
      all: "all",
      published: "PUBLISHED",
      drafts: "DRAFT",
      pending: "PENDING_REVIEW",
      "pending-review": "PENDING_REVIEW",
      rejected: "REJECTED",
      archived: "ARCHIVED",
      "marketing-authorizations": "all",
    };

    const timeout = window.setTimeout(() => {
      setActiveFilter(filterMap[activeSection] || "all");
      setPage(1);
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [activeSection]);


  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (activeSection === "marketing-authorizations") {
        setActiveTab("authorizations");
      } else {
        setActiveTab("properties");
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [activeSection]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timeout);
  }, [searchInput]);

  const loadListings = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        if (activeFilter !== "all") {
          params.set("status", activeFilter);
        }

        if (search) {
          params.set("search", search);
        }

        const response = await fetch(
          `${API_URL}/api/properties/my-listings?${params.toString()}`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        const data = await readResponse(response);

        setListings(Array.isArray(data.listings) ? data.listings : []);

        setCounts({
          all: Number(data.stats?.all) || 0,
          PUBLISHED: Number(data.stats?.PUBLISHED) || 0,
          DRAFT: Number(data.stats?.DRAFT) || 0,
          PENDING_REVIEW: Number(data.stats?.PENDING_REVIEW) || 0,
          REJECTED: Number(data.stats?.REJECTED) || 0,
          ARCHIVED: Number(data.stats?.ARCHIVED) || 0,
        });

        setPagination({
          page: Number(data.pagination?.page) || page,
          limit: Number(data.pagination?.limit) || PAGE_SIZE,
          total: Number(data.pagination?.total) || 0,
          totalPages: Number(data.pagination?.totalPages) || 0,
          hasNextPage: Boolean(data.pagination?.hasNextPage),
          hasPreviousPage: Boolean(data.pagination?.hasPreviousPage),
        });
      } catch (err) {
        console.error("Unified My Listings error:", err);
        setError(err.message || "Unable to load your listings.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeFilter, search, page]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadListings();
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [loadListings]);

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const activeFilterLabel =
    activeFilter === "all"
      ? "All listings"
      : `${activeFilter.charAt(0)}${activeFilter
        .slice(1)
        .toLowerCase()
        .replace(/_/g, " ")} listings`;

  const isAgent = currentUser?.role === "AGENT";

  return (
    <div className="space-y-6">
      {/* Dashboard header - only show in My Properties */}
      {activeTab === "properties" && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c9a227]">
              Property management
            </p>

            <h2 className="mt-2 text-2xl font-extrabold text-[#01163f] dark:text-white sm:text-3xl">
              My Listings
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Manage your properties and authorized marketing activities from
              one workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadListings(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              href="/properties/create"
              className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#034361] dark:bg-[#c9a227] dark:text-[#01163f]"
            >
              <Plus size={18} />
              Add property
            </Link>
          </div>
        </div>
      )}

      {/* Main workspace tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <div className="flex flex-wrap gap-5 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("properties")}
            className={`inline-flex items-center gap-2 border-b-2 px-2 py-4 text-sm font-bold transition ${activeTab === "properties"
              ? "border-[#c9a227] text-[#01163f] dark:text-white"
              : "border-transparent text-slate-500 hover:text-[#034361] dark:text-slate-400"
              }`}
          >
            <Building2 size={18} />
            My Properties
          </button>


        </div>
      </div>

      {/* Properties workspace */}
      {activeTab === "properties" && (
        <section className="space-y-6">
          {/* Statistics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {statusCards.map(
              ({ id, label, icon: Icon, color, background }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleFilterChange(id)}
                  className={`rounded-2xl border p-4 text-left transition ${activeFilter === id
                    ? "border-[#c9a227] ring-1 ring-[#c9a227]/30"
                    : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
                    } bg-white dark:bg-[#131e30]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${background}`}
                    >
                      <Icon size={20} className={color} />
                    </div>

                    {activeFilter === id && (
                      <CheckCircle2 size={17} className="text-[#c9a227]" />
                    )}
                  </div>

                  <p className="mt-4 text-2xl font-extrabold text-[#01163f] dark:text-white">
                    {loading ? "0" : counts[id]}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {label}
                  </p>
                </button>
              )
            )}
          </div>

          {/* Error feedback */}
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              <div className="flex items-center gap-2">
                <AlertCircle size={19} />
                {error}
              </div>

              <button
                type="button"
                onClick={() => loadListings()}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Listings heading */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#01163f] dark:text-white">
                {activeFilterLabel}
              </h3>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {loading
                  ? "Loading your listings..."
                  : `${pagination.total} ${pagination.total === 1 ? "listing" : "listings"
                  } found`}
              </p>
            </div>

            {activeFilter !== "all" && (
              <button
                type="button"
                onClick={() => handleFilterChange("all")}
                className="text-sm font-semibold text-[#034361] hover:text-[#c9a227] dark:text-slate-300"
              >
                Clear filter
              </button>
            )}
          </div>

          {/* Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-xl">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by title, address or location..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-11 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/20 dark:border-slate-700 dark:bg-[#131e30] dark:text-white"
              />

              {searchInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X size={17} />
                </button>
              )}
            </div>
          </div>



          <UnifiedPropertyTable
            listings={listings}
            loading={loading}
            onRefresh={() => loadListings(true)}
          />

          {/* Pagination */}
          {!loading && !error && pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Page {pagination.page} of {pagination.totalPages}
                {" Â· "}
                {pagination.total} total
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage || loading}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={!pagination.hasNextPage || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#01163f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#034361] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#c9a227] dark:text-[#01163f]"
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}

          {/* Information */}
          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <ArrowUpRight size={16} className="mt-0.5 shrink-0" />
            Property changes may require review before they appear publicly
            on TALPLACE.
          </div>
        </section>
      )}

      {/* Marketing Authorizations workspace */}
      {activeTab === "authorizations" && !authLoading && isAgent && (
        <section className="min-w-0">
          <AgentMarketingAuthorizations
            onPendingCountChange={handlePendingCountChange}
          />
        </section>
      )}

      {/* Authentication loading */}
      {authLoading && (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-700 dark:bg-[#131e30] dark:text-slate-400">
          <RefreshCw size={17} className="animate-spin" />
          Loading account workspace...
        </div>
      )}
    </div>
  );
}

