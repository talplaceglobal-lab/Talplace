
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";

import {
  Building2,
  CheckCircle2,
  MapPin,
  Search,
  ArrowRight,
  Globe,
  RefreshCw,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
} from "lucide-react";

import CustomPagination from "@/component/admin/CustomPagination";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export default function CompaniesPage() {
  const [companies, setCompanies] = useState([]);

  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");

  const [locationFilter, setLocationFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("az");
  const [viewMode, setViewMode] = useState("grid");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
  });

  // Fetch companies
  const loadCompanies = useCallback(async (page = 1, term = "") => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
      });

      if (term.trim()) {
        params.set("search", term.trim());
      }

      const response = await fetch(
        `${API_URL}/api/companies/public?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load companies.");
      }

      setCompanies(
        Array.isArray(data.companies) ? data.companies : []
      );

      setPagination(
        data.pagination || {
          page,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
        }
      );
    } catch (err) {
      console.error("Load public companies failed:", err);

      setError(
        err?.message || "Something went wrong. Please try again."
      );

      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial API request
  useEffect(() => {
    loadCompanies(1, "");
  }, [loadCompanies]);

  // Search
  const handleSearch = (event) => {
    event.preventDefault();

    const term = search.trim();

    setSubmittedSearch(term);
    setLocationFilter("all");

    loadCompanies(1, term);
  };

  // Pagination
  const handlePageChange = (page) => {
    loadCompanies(page, submittedSearch);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Location options
  const locationOptions = useMemo(() => {
    const locations = companies
      .map((company) =>
        [company.state, company.country]
          .filter(Boolean)
          .join(", ")
      )
      .filter(Boolean);

    return [...new Set(locations)].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [companies]);

  // Apply filters and sorting
  const filteredCompanies = useMemo(() => {
    let result = [...companies];

    if (locationFilter !== "all") {
      result = result.filter((company) => {
        const location = [company.state, company.country]
          .filter(Boolean)
          .join(", ");

        return location === locationFilter;
      });
    }

    result.sort((a, b) => {
      const comparison = (a.name || "").localeCompare(
        b.name || ""
      );

      return sortOrder === "az" ? comparison : -comparison;
    });

    return result;
  }, [companies, locationFilter, sortOrder]);

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setSubmittedSearch("");
    setLocationFilter("all");
    setSortOrder("az");

    loadCompanies(1, "");
  };

  const hasActiveFilters =
    submittedSearch !== "" ||
    locationFilter !== "all" ||
    sortOrder !== "az";

  // Render company
  const renderCompany = (company) => {
    const location = [
      company.city,
      company.state,
      company.country,
    ]
      .filter(Boolean)
      .join(", ");

    const logoUrl = company.logoUrl
      ? company.logoUrl.startsWith("http")
        ? company.logoUrl
        : `${API_URL}${company.logoUrl}`
      : null;

    return (
      <article
        key={company.id}
        className={`group flex rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-lg dark:border-white/10 dark:bg-[#102033] ${viewMode === "grid"
            ? "h-full flex-col p-5 sm:p-6"
            : "flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6"
          }`}
      >
        {/* Logo and verification */}
        <div
          className={`flex shrink-0 items-center gap-4 ${viewMode === "list" ? "sm:w-64" : ""
            }`}
        >
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-[#034361]/10 text-[#034361] dark:border-white/10 dark:bg-white/10 dark:text-[#E5C65B]">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={`${company.name} logo`}
                width={64}
                height={64}
                unoptimized
                className="h-full w-full object-contain"
                onError={(event) => {
                  event.currentTarget.style.display = "none";

                  event.currentTarget.parentElement
                    ?.querySelector("[data-logo-fallback]")
                    ?.classList.remove("hidden");
                }}
              />
            ) : null}

            <Building2
              size={27}
              data-logo-fallback
              className={logoUrl ? "hidden" : ""}
            />
          </div>

          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 size={14} />
              TALPLACE Verified
            </span>
          </div>
        </div>

        {/* Company information */}
        <div
          className={`min-w-0 ${viewMode === "list" ? "flex-1" : ""
            }`}
        >
          <h3 className="mt-4 break-words text-lg font-bold text-gray-900 dark:text-white">
            {company.name}
          </h3>

          {location && (
            <p className="mt-2 flex items-start gap-2 text-sm text-gray-500 dark:text-gray-400">
              <MapPin size={16} className="mt-0.5 shrink-0" />
              <span>{location}</span>
            </p>
          )}

          {company.address && (
            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
              {company.address}
            </p>
          )}

          {company.description && (
            <p
              className={`mt-4 text-sm leading-6 text-gray-600 dark:text-gray-300 ${viewMode === "grid"
                  ? "line-clamp-3"
                  : "line-clamp-2"
                }`}
            >
              {company.description}
            </p>
          )}

          {company.email && (
            <a
              href={`mailto:${company.email}`}
              className="mt-3 block break-all text-sm text-[#034361] hover:underline dark:text-[#E5C65B]"
            >
              {company.email}
            </a>
          )}

          {company.phone && (
            <a
              href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}
              className="mt-2 block text-sm text-[#034361] hover:underline dark:text-[#E5C65B]"
            >
              {company.phone}
            </a>
          )}

          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 break-all text-sm text-[#034361] hover:underline dark:text-[#E5C65B]"
            >
              <Globe size={15} className="shrink-0" />
              Company website
            </a>
          )}
        </div>

        {/* Profile button */}
        <div
          className={`${viewMode === "grid"
              ? "mt-auto pt-6"
              : "shrink-0 sm:w-56"
            }`}
        >
          <Link
            href={`/companies/${encodeURIComponent(company.slug)}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#034361] px-4 py-3 text-sm font-bold text-[#034361] transition hover:bg-[#034361] hover:text-white dark:border-[#E5C65B] dark:text-[#E5C65B] dark:hover:bg-[#E5C65B] dark:hover:text-[#071525]"
          >
            View company profile
            <ArrowRight size={17} />
          </Link>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-16 dark:bg-[#071525]">

      {/* HERO SECTION */}
      <section
        className="relative flex min-h-[520px] items-center justify-center overflow-hidden bg-cover bg-center bg-no-repeat px-4 py-20 text-white sm:min-h-[600px]"
        style={{
          backgroundImage: "url('/company-bg.jpg')",
        }}
      >
        {/* DARK OVERLAY */}
        <div className="absolute inset-0 bg-[#034361]/80" />

        {/* CONTENT */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">

          {/* BADGE */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2 text-sm font-medium backdrop-blur-sm">
            <Building2 size={17} />
            TALPLACE Company Directory
          </div>

          {/* HEADING */}
          <h1 className="max-w-4xl text-3xl font-bold leading-tight sm:text-4xl lg:text-6xl">
            Discover Approved Real Estate Companies
          </h1>

          {/* DESCRIPTION */}
          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/85 sm:text-base lg:text-lg">
            Explore companies registered on TALPLACE and discover
            the businesses behind property marketing and services.
          </p>

          {/* SEARCH */}
          <form
            onSubmit={handleSearch}
            className="mt-9 flex w-full max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3 px-4">
              <Search className="shrink-0 text-gray-400" size={21} />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search company name, city or state..."
                className="h-12 w-full min-w-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
                aria-label="Search companies"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-8 text-sm font-bold text-white transition hover:bg-[#ad891c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search size={17} />
              Search
            </button>
          </form>

        </div>
      </section>


      {/* COMPANY DIRECTORY */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:pt-14">
        {/* HEADER */}
        <div className="mb-7">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#A88416]">
            Company directory
          </p>

          <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            Approved companies
          </h2>

          {!loading && (
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {pagination.total}{" "}
              {pagination.total === 1 ? "company" : "companies"} found
            </p>
          )}
        </div>

        {/* FILTERS AND VIEW CONTROLS */}
        <div className="mb-7 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#102033]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                <SlidersHorizontal size={18} />
                Filters
              </div>

              {/* LOCATION */}
              <select
                value={locationFilter}
                onChange={(event) =>
                  setLocationFilter(event.target.value)
                }
                className="h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#071525] dark:text-white"
                aria-label="Filter by location"
              >
                <option value="all">All locations</option>

                {locationOptions.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>

              {/* SORT */}
              <select
                value={sortOrder}
                onChange={(event) =>
                  setSortOrder(event.target.value)
                }
                className="h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-700 outline-none focus:border-[#034361] dark:border-white/10 dark:bg-[#071525] dark:text-white"
                aria-label="Sort companies"
              >
                <option value="az">Name: A - Z</option>
                <option value="za">Name: Z - A</option>
              </select>

              {/* CLEAR FILTERS */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                  <X size={16} />
                  Clear filters
                </button>
              )}
            </div>

            {/* GRID / LIST TOGGLE */}
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                View:
              </span>

              <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-white/10 dark:bg-[#071525]">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  className={`inline-flex h-9 w-10 items-center justify-center rounded-lg transition ${viewMode === "grid"
                      ? "bg-[#034361] text-white shadow-sm"
                      : "text-gray-500 hover:text-[#034361] dark:text-gray-400 dark:hover:text-white"
                    }`}
                >
                  <LayoutGrid size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  className={`inline-flex h-9 w-10 items-center justify-center rounded-lg transition ${viewMode === "list"
                      ? "bg-[#034361] text-white shadow-sm"
                      : "text-gray-500 hover:text-[#034361] dark:text-gray-400 dark:hover:text-white"
                    }`}
                >
                  <List size={19} />
                </button>
              </div>
            </div>
          </div>

          {!loading && !error && (
            <div className="mt-4 border-t border-gray-100 pt-3 dark:border-white/10">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Showing {filteredCompanies.length} of{" "}
                {companies.length} companies on this page
              </p>
            </div>
          )}
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div
            className={`grid gap-5 ${viewMode === "grid"
                ? "sm:grid-cols-2 lg:grid-cols-3"
                : "grid-cols-1"
              }`}
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-2xl border border-gray-200 bg-white p-6 dark:border-white/10 dark:bg-[#102033]"
              >
                <div className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-white/10" />
                <div className="mt-5 h-5 w-3/4 rounded bg-gray-200 dark:bg-white/10" />
                <div className="mt-3 h-4 w-1/2 rounded bg-gray-200 dark:bg-white/10" />
                <div className="mt-6 h-4 w-full rounded bg-gray-200 dark:bg-white/10" />
              </div>
            ))}
          </div>
        ) : error ? (
          <>
            {/* ERROR STATE */}
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-500/20 dark:bg-red-500/10">
              <p className="font-semibold text-red-700 dark:text-red-300">
                {error}
              </p>

              <button
                type="button"
                onClick={() =>
                  loadCompanies(pagination.page || 1, submittedSearch)
                }
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#034361] px-5 py-3 text-sm font-semibold text-white"
              >
                <RefreshCw size={16} />
                Try again
              </button>
            </div>
          </>
        ) : filteredCompanies.length === 0 ? (
          <>
            {/* EMPTY STATE */}
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center dark:border-white/15 dark:bg-[#102033]">
              <Building2 className="mx-auto text-gray-400" size={42} />

              <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                No companies found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
                {hasActiveFilters
                  ? "Try changing your search or filters to find more companies."
                  : "There are no approved companies to display yet."}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 font-semibold text-[#034361] hover:underline dark:text-[#E5C65B]"
                >
                  Clear filters and view all companies
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            {/* COMPANY GRID / LIST */}
            <div
              className={`grid gap-5 ${viewMode === "grid"
                  ? "sm:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-1"
                }`}
            >
              {filteredCompanies.map((company) =>
                renderCompany(company)
              )}
            </div>

            {/* CUSTOM PAGINATION */}
            {pagination.totalPages > 1 && (
              <div className="mt-10">
                <CustomPagination
                  currentPage={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
