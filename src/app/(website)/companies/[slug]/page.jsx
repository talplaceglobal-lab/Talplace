"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  MapPin,
  Globe,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Menu,
  X,
  Phone,
  Mail,
  Star,
  Home,
  BriefcaseBusiness,
  Search,
  SlidersHorizontal,
  BedDouble,
  ChartNoAxesCombined,
} from "lucide-react";
import PropertyGrid from "@/component/properties/PropertyGrid";
import CustomPagination from "@/component/admin/CustomPagination";
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const PAGE_SIZE = 12;

const INITIAL_FILTERS = {
  listingType: "",
  propertyType: "",
  location: "",
  minPrice: "",
  maxPrice: "",
  bedrooms: "",
};

const PROPERTY_TYPES = [
  ["", "All property types"],
  ["apartment", "Apartment"],
  ["house", "House"],
  ["detached house", "Detached house"],
  ["semi detached house", "Semi-detached house"],
  ["terraced house", "Terraced house"],
  ["bungalow", "Bungalow"],
  ["duplex", "Duplex"],
  ["land", "Land"],
  ["office", "Office"],
  ["commercial", "Commercial"],
  ["shop", "Shop"],
  ["warehouse", "Warehouse"],
  ["other", "Other"],
];

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mb-8 max-w-3xl">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A88416]">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#01163f] dark:text-white sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export default function CompanyProfilePage() {
  const params = useParams();
  const slug = params?.slug;

  const [company, setCompany] = useState(null);
  const [storefront, setStorefront] = useState(null);
  const [reviewStats, setReviewStats] = useState({
    total: 0,
    averageRating: 0,
    ratingDistribution: [],
    monthlyTrend: [],
  });
  const [propertyStats, setPropertyStats] = useState({
    total: 0,
    byListingType: [],
    byPropertyType: [],
  });
  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterDraft, setFilterDraft] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadProfile = useCallback(
    async (page = 1, signal, filters = appliedFilters) => {
      if (!slug) return;

      setLoading(true);
      setError("");

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        Object.entries(filters).forEach(([key, value]) => {
          if (value !== "" && value !== null && value !== undefined) {
            query.set(key, String(value));
          }
        });

        const response = await fetch(
          `${API_URL}/api/companies/public/${encodeURIComponent(slug)}?${query}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load this company website."
          );
        }

        setCompany(data.company || null);
        setStorefront(data.storefront || null);
        setReviewStats({
          total: Number(data.reviewStats?.total || 0),
          averageRating: Number(data.reviewStats?.averageRating || 0),
          ratingDistribution: Array.isArray(data.reviewStats?.ratingDistribution)
            ? data.reviewStats.ratingDistribution
            : [],
          monthlyTrend: Array.isArray(data.reviewStats?.monthlyTrend)
            ? data.reviewStats.monthlyTrend
            : [],
        });
        setPropertyStats({
          total: Number(data.propertyStats?.total || 0),
          byListingType: Array.isArray(data.propertyStats?.byListingType)
            ? data.propertyStats.byListingType
            : [],
          byPropertyType: Array.isArray(data.propertyStats?.byPropertyType)
            ? data.propertyStats.byPropertyType
            : [],
        });
        setProperties(
          Array.isArray(data.properties) ? data.properties : []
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
        if (err.name === "AbortError") return;

        console.error("Load public company profile failed:", err);
        setError(err.message || "Something went wrong. Please try again.");
        setCompany(null);
        setStorefront(null);
        setReviewStats({
          total: 0,
          averageRating: 0,
          ratingDistribution: [],
          monthlyTrend: [],
        });
        setPropertyStats({
          total: 0,
          byListingType: [],
          byPropertyType: [],
        });
        setProperties([]);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [slug, appliedFilters]
  );

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      loadProfile(1, controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProfile]);

  const handlePageChange = (page) => {
    loadProfile(page, undefined, appliedFilters);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateFilter = (key, value) => {
    setFilterDraft((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setAppliedFilters({ ...filterDraft });
    setShowFilters(false);
  };

  const resetFilters = () => {
    setFilterDraft(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setShowFilters(false);
  };

  const content = storefront?.content || {};
  const hero = content.hero || {};
  const about = content.about || {};
  const contact = content.contact || {};

  const location = company
    ? [company.city, company.state, company.country]
      .filter(Boolean)
      .join(", ")
    : "";

  const logoSrc = company?.logoUrl
    ? /^https?:\/\//i.test(company.logoUrl)
      ? company.logoUrl
      : `${API_URL}${company.logoUrl}`
    : "";

  const websiteUrl = contact.website || company?.website
    ? (() => {
      const value = contact.website || company.website;
      return /^https?:\/\//i.test(value) ? value : `https://${value}`;
    })()
    : "";

  const email = contact.email || company?.email || "";
  const phone = contact.phone || company?.phone || "";
  const address = contact.address || company?.address || "";
  const aboutBody = about.body || company?.description || "";
  const heroHeadline = hero.headline || company?.name || "Welcome";
  const heroSubtitle =
    hero.subtitle || company?.description || "Discover our properties and services.";
  const heroImage = hero.imageUrl || "";

  const heroCtaUrl = hero.ctaUrl || "#properties";
  const heroCtaIsExternal = /^https?:\/\//i.test(heroCtaUrl);
  const services = Array.isArray(content.services) ? content.services : [];
  const sections = Array.isArray(content.sections) ? content.sections : [];
  const values = about.values
    ? about.values.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)
    : [];


  return (
    <div className="min-h-screen bg-white text-slate-800 dark:bg-[#071525] dark:text-slate-100">
      {company && !error && (
        <>
          <header className="absolute inset-x-0 top-0 z-50 border-0 bg-transparent px-3 pt-3">
            <div className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-4 rounded-full border border-white/60 bg-white/95 px-4 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-[#102033]/95 sm:px-6 lg:px-8">
              <Link
                href="#home"
                className="flex min-w-0 items-center gap-3"
                onClick={() => setMobileMenuOpen(false)}
              >
                {logoSrc ? (
                  <Image
                    src={logoSrc}
                    alt={`${company.name} logo`}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-11 w-11 rounded-xl object-contain"
                  />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#034361] text-white">
                    <Building2 size={23} />
                  </span>
                )}

                <span className="min-w-0">
                  <span className="block truncate text-sm font-extrabold text-[#01163f] dark:text-white sm:text-base">
                    {company.name}
                  </span>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    TALPLACE Verified
                  </span>
                </span>
              </Link>

              <nav className="hidden items-center gap-7 lg:flex">
                {[
                  ["Home", "#home"],
                  ["About", "#about"],
                  ["Analytics", "#analytics"],
                  ["Properties", "#properties"],
                  ["Contact", "#contact"],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    className="text-base font-semibold text-[#01163f] transition-colors hover:text-[#A88416] dark:text-slate-200 dark:hover:text-[#E5C65B]"
                  >
                    {label}
                  </a>
                ))}
              </nav>

              <div className="hidden items-center gap-3 lg:flex">
                <Link
                  href="/listings/new"
                  className="inline-flex items-center gap-2 rounded-full bg-[#C9A227] px-5 py-3 text-sm font-bold text-[#01163f] transition hover:bg-[#b18c1d]"
                >
                  Post Property <ArrowRight size={16} />
                </Link>
              </div>

              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((current) => !current)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#01163f] transition hover:bg-slate-100 dark:border-white/15 dark:text-white dark:hover:bg-white/10 lg:hidden"
              >
                {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
              </button>
            </div>

            {mobileMenuOpen && (
              <nav className="border-t border-slate-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-[#08182a] lg:hidden">
                <div className="mx-auto flex max-w-7xl flex-col gap-1">
                  {[
                    ["Home", "#home"],
                    ["About", "#about"],
                    ["Analytics", "#analytics"],
                    ["Properties", "#properties"],
                    ["Contact", "#contact"],
                  ].map(([label, href]) => (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                    >
                      {label}
                    </a>
                  ))}

                  <Link
                    href="/listings/new"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-4 py-3 text-sm font-bold text-[#01163f]"
                  >
                    Post Property <ArrowRight size={16} />
                  </Link>
                </div>
              </nav>
            )}
          </header>

          <main>
            <section
              id="home"
              className="relative isolate flex min-h-[620px] items-end overflow-hidden bg-[#01163f] pb-16 pt-28 sm:min-h-[680px] sm:pb-20 lg:min-h-[720px]"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
                style={
                  heroImage
                    ? { backgroundImage: `url("${heroImage}")` }
                    : {
                      backgroundImage:
                        "radial-gradient(circle at 80% 20%, rgba(201,162,39,0.3), transparent 35%), linear-gradient(120deg, #01163f, #034361)",
                    }
                }
              />

              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-r from-[#01163f]/90 via-[#01163f]/60 to-[#01163f]/10"
              />

              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-t from-[#01163f]/50 via-transparent to-[#01163f]/10"
              />

              <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
                <div>
                  <div className="mb-5 flex items-center gap-3">
                    <span className="h-[2px] w-8 bg-[#E5C65B]" />
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E5C65B]">
                      {company.category || "TALPLACE Verified Company"}
                    </span>
                  </div>

                  <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-7xl">
                    {heroHeadline}
                  </h1>

                  {heroSubtitle && (
                    <p className="mt-5 max-w-5xl whitespace-pre-line text-sm leading-7 text-white/85 sm:text-base sm:leading-8 lg:text-lg">
                      {heroSubtitle}
                    </p>
                  )}

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    {heroCtaIsExternal ? (
                      <a
                        href={heroCtaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#C9A227] px-7 py-3.5 text-sm font-bold text-[#01163f] shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-[#E5C65B]"
                      >
                        {hero.ctaLabel || "Explore our properties"}
                        <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                      </a>
                    ) : (
                      <a
                        href={heroCtaUrl}
                        className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#C9A227] px-7 py-3.5 text-sm font-bold text-[#01163f] shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-[#E5C65B]"
                      >
                        {hero.ctaLabel || "Explore our properties"}
                        <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                      </a>
                    )}

                    <a
                      href="#contact"
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/70 bg-white/10 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white hover:text-[#01163f]"
                    >
                      Contact us <ArrowRight size={16} />
                    </a>
                  </div>

                  {location && (
                    <div className="mt-8 flex items-center gap-2 text-sm font-medium text-white/80">
                      <MapPin size={17} className="text-[#E5C65B]" />
                      {location}
                    </div>
                  )}

                  <div className="mt-7 inline-flex items-center gap-2 text-xs font-medium text-white/80">
                    <ShieldCheck size={16} className="text-[#E5C65B]" />
                    Verified and approved on TALPLACE
                  </div>
                </div>
              </div>
            </section>

            <section className="border-b border-blue-100 bg-[#034361] px-4 py-5 dark:border-blue-400/10 dark:bg-[#10283b] sm:px-6 lg:px-8">
              <div className="mx-auto flex max-w-7xl items-start gap-3">
                <Image
                  src="/badge1.png"
                  alt="Verified"
                  width={24}
                  height={24}
                  className="h-9 w-9 shrink-0 object-cover"
                />
                <div>
                  <h2 className="text-sm font-bold text-white">
                    About company approval
                  </h2>
                  <p className="mt-1 text-xs leading-6 text-slate-200 sm:text-sm">
                    This company has been approved on TALPLACE. Company registration approval is separate from property title verification and does not mean every property displayed here has been independently verified.
                  </p>
                </div>
              </div>
            </section>

            {/* ABOUT SECTION */}
            <section
              id="about"
              className="relative scroll-mt-24 overflow-hidden bg-[#f8fafc] px-4 py-20 dark:bg-[#08182a] sm:px-6 lg:px-8 lg:py-28"
            >
              <div className="pointer-events-none absolute -right-32 top-20 h-96 w-96 rounded-full bg-[#C9A227]/[0.06] blur-3xl" />
              <div className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-[#034361]/[0.06] blur-3xl" />

              <div className="relative mx-auto max-w-7xl">
                <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
                  <div className="relative mx-auto w-full max-w-xl lg:mx-0">
                    <div className="relative min-h-[360px] overflow-hidden rounded-[28px] bg-slate-100 shadow-2xl dark:bg-[#102033] sm:min-h-[470px]">
                      {about.imageUrl ? (
                        <Image
                          src={about.imageUrl}
                          alt={`${company.name} company`}
                          fill
                          unoptimized
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-contain object-center"
                        />
                      ) : (
                        <div className="flex min-h-[360px] items-center justify-center bg-gradient-to-br from-[#01163f] via-[#034361] to-[#0c7184] sm:min-h-[470px]">
                          {logoSrc ? (
                            <Image
                              src={logoSrc}
                              alt={`${company.name} logo`}
                              width={150}
                              height={150}
                              unoptimized
                              className="h-32 w-32 rounded-2xl bg-white p-4 object-contain shadow-2xl"
                            />
                          ) : (
                            <Building2 size={100} className="text-white/30" />
                          )}
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#01163f]/65 via-transparent to-transparent" />

                      <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-9">
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          <ShieldCheck size={19} className="text-[#E5C65B]" />
                          TALPLACE Verified Company
                        </div>
                        <h3 className="mt-3 max-w-sm text-2xl font-bold text-white sm:text-3xl">
                          Building trust through quality and commitment.
                        </h3>
                      </div>
                    </div>

                    <div className="absolute -bottom-7 right-3 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-[#102b40] sm:-right-7 sm:p-5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                        <CheckCircle2 size={27} />
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-[#01163f] dark:text-white">
                          Verified Company
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Approved on TALPLACE
                        </p>
                      </div>
                    </div>

                    <div className="absolute -left-4 -top-4 -z-10 h-28 w-28 rounded-tl-[30px] border-l-4 border-t-4 border-[#C9A227] sm:-left-6 sm:-top-6" />
                  </div>

                  <div className="pt-5 lg:pt-0">
                    <div className="flex items-center gap-3">
                      <span className="h-[2px] w-9 bg-[#C9A227]" />
                      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#A88416] dark:text-[#E5C65B]">
                        Discover Our Company
                      </p>
                    </div>

                    <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#01163f] dark:text-white sm:text-4xl lg:text-5xl">
                      {about.heading || `Who We Are at ${company.name}`}
                    </h2>

                    <p className="mt-6 whitespace-pre-line text-base leading-8 text-slate-600 dark:text-slate-300">
                      {aboutBody ||
                        `${company.name} is committed to providing quality services and creating meaningful experiences for our customers.`}
                    </p>

                    <div className="mt-8 space-y-5">
                      {location && (
                        <div className="flex items-start gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-white/10 dark:text-[#E5C65B]">
                            <MapPin size={21} />
                          </div>
                          <div>
                            <h3 className="font-bold text-[#01163f] dark:text-white">
                              Our Location
                            </h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                              {location}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:text-[#E5C65B]">
                          <ShieldCheck size={21} />
                        </div>
                        <div>
                          <h3 className="font-bold text-[#01163f] dark:text-white">
                            Trusted and Approved
                          </h3>
                          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                            Our company registration has been reviewed and approved on TALPLACE.
                          </p>
                        </div>
                      </div>
                    </div>

                    <a
                      href="#contact"
                      className="group mt-9 inline-flex items-center gap-3 rounded-full bg-[#034361] px-7 py-4 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-[#022f45] dark:bg-[#C9A227] dark:text-[#01163f] dark:hover:bg-[#E5C65B]"
                    >
                      Get to know us
                      <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                    </a>
                  </div>
                </div>

                {(about.history || about.mission || about.vision) && (
                  <div className="mt-24">
                    <div className="mb-10 max-w-2xl">
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#A88416] dark:text-[#E5C65B]">
                        What Drives Us
                      </p>
                      <h3 className="mt-3 text-2xl font-extrabold text-[#01163f] dark:text-white sm:text-3xl">
                        The foundation of our company
                      </h3>
                      <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
                        Discover the story, purpose and direction behind our work.
                      </p>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                      {about.history && (
                        <article className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-[#102033]">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:bg-white/10 dark:text-[#E5C65B]">
                            <Building2 size={23} />
                          </div>
                          <h4 className="mt-6 text-lg font-extrabold text-[#01163f] dark:text-white">
                            Our History
                          </h4>
                          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
                            {about.history}
                          </p>
                        </article>
                      )}

                      {about.mission && (
                        <article className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-[#102033]">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:text-[#E5C65B]">
                            <ChartNoAxesCombined size={23} />
                          </div>
                          <h4 className="mt-6 text-lg font-extrabold text-[#01163f] dark:text-white">
                            Our Mission
                          </h4>
                          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
                            {about.mission}
                          </p>
                        </article>
                      )}

                      {about.vision && (
                        <article className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-[#102033] md:col-span-2 lg:col-span-1">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                            <Globe size={23} />
                          </div>
                          <h4 className="mt-6 text-lg font-extrabold text-[#01163f] dark:text-white">
                            Our Vision
                          </h4>
                          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
                            {about.vision}
                          </p>
                        </article>
                      )}
                    </div>
                  </div>
                )}

                {values.length > 0 && (
                  <div className="mt-20 rounded-[28px] bg-[#01163f] p-7 sm:p-10 lg:p-12">
                    <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E5C65B]">
                          What Matters to Us
                        </p>
                        <h3 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
                          Our Core Values
                        </h3>
                        <p className="mt-4 max-w-md text-sm leading-7 text-white/65">
                          The principles that guide our decisions, shape our culture and define how we serve our customers.
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        {values.map((value, index) => (
                          <div
                            key={`${value}-${index}`}
                            className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-5 transition hover:bg-white/[0.1]"
                          >
                            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-[#E5C65B]" />
                            <p className="text-sm font-semibold leading-6 text-white">
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ANALYTICS SECTION */}
            <section
              id="analytics"
              className="scroll-mt-24 bg-[#f1f8f8] px-4 py-16 dark:bg-[#091b2b] sm:px-6 lg:px-8"
            >
              <div className="mx-auto max-w-7xl">
                <SectionHeading
                  eyebrow="At a glance"
                  title="Company overview"
                  description="A data-driven snapshot of this company's public presence and activity on TALPLACE."
                />

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      title: "Public listings",
                      value: propertyStats.total,
                      subtitle: "Available property listings",
                      icon: <Home size={21} />,
                      color: "bg-[#e1f2f2] text-[#176875] dark:bg-[#176875]/20 dark:text-[#62c3c9]",
                    },
                    {
                      title: "Average rating",
                      value: Number(reviewStats.averageRating || 0).toFixed(1),
                      suffix: "/ 5",
                      subtitle: `${reviewStats.total || 0} customer reviews`,
                      icon: <Star size={21} />,
                      color: "bg-orange-50 text-[#ef8730] dark:bg-orange-400/10 dark:text-orange-300",
                    },
                    {
                      title: "Company status",
                      value: "Verified",
                      subtitle: "Company registration status",
                      icon: <ShieldCheck size={21} />,
                      color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
                    },
                    {
                      title: "Category",
                      value: company.category || "Real estate",
                      subtitle: "Company industry",
                      icon: <BriefcaseBusiness size={21} />,
                      color: "bg-amber-50 text-[#c99a16] dark:bg-amber-400/10 dark:text-amber-300",
                    },
                  ].map((item, index) => (
                    <div
                      key={item.title}
                      className="group rounded-3xl border border-white bg-white p-6 shadow-[0_8px_30px_rgba(15,45,60,0.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_15px_35px_rgba(15,45,60,0.09)] dark:border-white/10 dark:bg-[#10283b]"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                          {item.title}
                        </p>
                        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.color}`}>
                          {item.icon}
                        </div>
                      </div>

                      <div className="mt-6 flex items-baseline gap-1">
                        <p className={`font-extrabold tracking-tight text-[#174b58] dark:text-white ${index === 3 ? "text-xl" : "text-3xl"}`}>
                          {item.value}
                        </p>
                        {item.suffix && (
                          <span className="text-sm font-semibold text-slate-400">
                            {item.suffix}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                        {item.subtitle}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-12">
                  {/* REVIEW ACTIVITY */}
                  <div className="rounded-3xl border border-white bg-white p-5 shadow-[0_8px_30px_rgba(15,45,60,0.05)] dark:border-white/10 dark:bg-[#10283b] sm:p-7 xl:col-span-7">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#23818b] dark:text-[#72cbd0]">
                          Performance
                        </span>
                        <h3 className="mt-2 text-xl font-bold text-[#174b58] dark:text-white">
                          Review activity
                        </h3>
                        <p className="mt-1 text-sm text-slate-400 dark:text-slate-400">
                          Monthly verified customer reviews over the last 12 months.
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#e5f3f3] px-3 py-2 text-xs font-semibold text-[#176875] dark:bg-[#176875]/20 dark:text-[#72cbd0]">
                        Last 12 months
                      </div>
                    </div>

                    {reviewStats.total > 0 ? (
                      <div className="mt-7 h-[290px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={reviewStats.monthlyTrend}
                            margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="reviewAreaGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#247b83" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#247b83" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.10)" strokeDasharray="4 5" />
                            <XAxis
                              dataKey="month"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: "#94a3b8", fontSize: 10 }}
                              tickFormatter={(value) => {
                                const date = new Date(`${value}-01T00:00:00`);
                                return Number.isNaN(date.getTime())
                                  ? value
                                  : date.toLocaleDateString("en", { month: "short" });
                              }}
                              interval="preserveStartEnd"
                            />
                            <YAxis
                              allowDecimals={false}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: "#94a3b8", fontSize: 10 }}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#10283b",
                                borderRadius: "12px",
                                border: "1px solid rgba(255,255,255,0.12)",
                                color: "#f8fafc",
                                boxShadow: "0 8px 25px rgba(0,0,0,0.25)",
                                fontSize: "12px",
                              }}
                              labelStyle={{ color: "#E5C65B" }}
                              itemStyle={{ color: "#f8fafc" }}
                              formatter={(value) => [value, "Reviews"]}
                            />
                            <Area
                              type="monotone"
                              dataKey="count"
                              name="Reviews"
                              stroke="#247b83"
                              strokeWidth={3}
                              fill="url(#reviewAreaGradient)"
                              activeDot={{
                                r: 6,
                                fill: "#f28c38",
                                stroke: "#fff",
                                strokeWidth: 3,
                              }}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="flex h-[290px] items-center justify-center text-sm text-slate-400">
                        Review activity will appear when customers submit verified reviews.
                      </div>
                    )}
                  </div>

                  {/* RATING DISTRIBUTION */}
                  <div className="rounded-3xl border border-white bg-white p-5 shadow-[0_8px_30px_rgba(15,45,60,0.05)] dark:border-white/10 dark:bg-[#10283b] sm:p-7 xl:col-span-5">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ef8730]">
                        Customer feedback
                      </span>
                      <h3 className="mt-2 text-xl font-bold text-[#174b58] dark:text-white">
                        Customer rating distribution
                      </h3>
                      <p className="mt-1 text-sm text-slate-400 dark:text-slate-400">
                        Verified and approved reviews by star rating.
                      </p>
                    </div>

                    {reviewStats.total > 0 ? (
                      <>
                        <div className="mt-6 h-[235px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={reviewStats.ratingDistribution}
                              layout="vertical"
                              margin={{ top: 5, right: 15, left: 0, bottom: 5 }}
                              barSize={19}
                            >
                              <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.10)" strokeDasharray="4 5" />
                              <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10 }} />
                              <YAxis
                                type="category"
                                dataKey="rating"
                                width={55}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(value) => `${value} star`}
                                tick={{ fill: "#94a3b8", fontSize: 11 }}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#10283b",
                                  borderRadius: "12px",
                                  border: "1px solid rgba(255,255,255,0.12)",
                                  color: "#f8fafc",
                                  fontSize: "12px",
                                }}
                                labelStyle={{ color: "#E5C65B" }}
                                itemStyle={{ color: "#f8fafc" }}
                                formatter={(value) => [value, "Reviews"]}
                              />
                              <Bar dataKey="count" name="Reviews" fill="#f28c38" radius={[0, 8, 8, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
                          <span className="text-sm text-slate-400">Total reviews</span>
                          <span className="text-lg font-bold text-[#174b58] dark:text-white">
                            {reviewStats.total}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex h-[290px] items-center justify-center text-sm text-slate-400">
                        No verified customer ratings yet.
                      </div>
                    )}
                  </div>

                  {/* LISTINGS BY PURPOSE */}
                  <div className="rounded-3xl border border-white bg-white p-5 shadow-[0_8px_30px_rgba(15,45,60,0.05)] dark:border-white/10 dark:bg-[#10283b] sm:p-7 xl:col-span-5">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c99a16] dark:text-[#E5C65B]">
                        Portfolio insights
                      </span>
                      <h3 className="mt-2 text-xl font-bold text-[#174b58] dark:text-white">
                        Listings by purpose
                      </h3>
                      <p className="mt-1 text-sm text-slate-400 dark:text-slate-400">
                        Breakdown of currently authorized public listings.
                      </p>
                    </div>

                    {propertyStats.total > 0 && propertyStats.byListingType.length > 0 ? (
                      <div className="mt-5 grid items-center gap-3 sm:grid-cols-2">
                        <div className="h-[245px] min-w-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={propertyStats.byListingType}
                                dataKey="count"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={62}
                                outerRadius={92}
                                paddingAngle={4}
                                stroke="none"
                              >
                                {propertyStats.byListingType.map((entry, index) => (
                                  <Cell
                                    key={`${entry.name}-${index}`}
                                    fill={["#247b83", "#f28c38", "#f5c542", "#729da0", "#64748b"][index % 5]}
                                  />
                                ))}
                              </Pie>
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#10283b",
                                  borderRadius: "12px",
                                  border: "1px solid rgba(255,255,255,0.12)",
                                  color: "#f8fafc",
                                  fontSize: "12px",
                                }}
                                labelStyle={{ color: "#E5C65B" }}
                                itemStyle={{ color: "#f8fafc" }}
                                formatter={(value) => [value, "Listings"]}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="space-y-4">
                          {propertyStats.byListingType.map((entry, index) => {
                            const colors = ["#247b83", "#f28c38", "#f5c542", "#729da0", "#64748b"];
                            const percentage = propertyStats.total > 0
                              ? (entry.count / propertyStats.total) * 100
                              : 0;

                            return (
                              <div key={`${entry.name}-${index}`}>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span
                                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: colors[index % colors.length] }}
                                    />
                                    <span className="truncate text-xs font-medium capitalize text-slate-500 dark:text-slate-300">
                                      {String(entry.name).replaceAll("_", " ")}
                                    </span>
                                  </div>
                                  <span className="text-xs font-bold text-[#174b58] dark:text-white">
                                    {entry.count}
                                  </span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${percentage}%`,
                                      backgroundColor: colors[index % colors.length],
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-[290px] items-center justify-center text-sm text-slate-400">
                        No public listings available for this breakdown.
                      </div>
                    )}
                  </div>

                  {/* PROPERTY TYPES */}
                  <div className="rounded-3xl border border-white bg-white p-5 shadow-[0_8px_30px_rgba(15,45,60,0.05)] dark:border-white/10 dark:bg-[#10283b] sm:p-7 xl:col-span-7">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#247b83] dark:text-[#72cbd0]">
                          Property insights
                        </span>
                        <h3 className="mt-2 text-xl font-bold text-[#174b58] dark:text-white">
                          Listings by property type
                        </h3>
                        <p className="mt-1 text-sm text-slate-400 dark:text-slate-400">
                          Property types represented in the company's public portfolio.
                        </p>
                      </div>
                      <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-[#c99a16] dark:bg-amber-400/10 dark:text-amber-300">
                        {propertyStats.total} listings
                      </div>
                    </div>

                    {propertyStats.total > 0 && propertyStats.byPropertyType.length > 0 ? (
                      <div className="mt-6 h-[270px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={propertyStats.byPropertyType}
                            layout="vertical"
                            margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
                            barSize={18}
                          >
                            <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.10)" strokeDasharray="4 5" />
                            <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 10 }} />
                            <YAxis
                              type="category"
                              dataKey="name"
                              width={115}
                              axisLine={false}
                              tickLine={false}
                              tickFormatter={(value) =>
                                String(value)
                                  .replaceAll("_", " ")
                                  .toLowerCase()
                                  .replace(/\b\w/g, (letter) => letter.toUpperCase())
                              }
                              tick={{ fill: "#94a3b8", fontSize: 11 }}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#10283b",
                                borderRadius: "12px",
                                border: "1px solid rgba(255,255,255,0.12)",
                                color: "#f8fafc",
                                fontSize: "12px",
                              }}
                              labelStyle={{ color: "#E5C65B" }}
                              itemStyle={{ color: "#f8fafc" }}
                              formatter={(value) => [value, "Listings"]}
                            />
                            <Bar dataKey="count" name="Listings" fill="#247b83" radius={[0, 8, 8, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="flex h-[270px] items-center justify-center text-sm text-slate-400">
                        No public property types to display yet.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* SERVICES */}
            {services.length > 0 && (
              <section className="bg-white px-4 py-16 dark:bg-[#071525] sm:px-6 lg:px-8 lg:py-20">
                <div className="mx-auto max-w-7xl">
                  <SectionHeading
                    eyebrow="What we do"
                    title="Our services"
                    description="Explore the services offered by this company."
                  />
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {services.map((service, index) => (
                      <article
                        key={`${service.title || "service"}-${index}`}
                        className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-[#102033]"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#034361] text-white">
                          <BriefcaseBusiness size={22} />
                        </div>
                        <h3 className="mt-5 text-lg font-bold text-[#01163f] dark:text-white">
                          {service.title}
                        </h3>
                        {service.description && (
                          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
                            {service.description}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ADDITIONAL COMPANY SECTIONS */}
            {sections.length > 0 && (
              <section className="bg-[#f5f7fa] px-4 py-16 dark:bg-[#0b1c30] sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-12">
                  {sections.map((section, index) => (
                    <article
                      key={section.id || `${section.title || "section"}-${index}`}
                      className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-14 ${index % 2 === 1 ? "lg:[&>div:first-child]:order-2" : ""}`}
                    >
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A88416] dark:text-[#E5C65B]">
                          Discover more
                        </p>
                        <h2 className="mt-2 text-2xl font-bold text-[#01163f] dark:text-white sm:text-3xl">
                          {section.title}
                        </h2>
                        <p className="mt-4 whitespace-pre-line text-sm leading-8 text-slate-600 dark:text-slate-300">
                          {section.body}
                        </p>
                      </div>

                      {section.imageUrl && (
                        <div className="relative min-h-[240px] overflow-hidden rounded-2xl bg-slate-200 dark:bg-[#102033]">
                          <Image
                            src={section.imageUrl}
                            alt={section.title || "Company website section"}
                            width={1200}
                            height={800}
                            unoptimized
                            className="h-full max-h-[420px] min-h-[240px] w-full object-cover"
                          />
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* PROPERTY LISTINGS */}
            <section id="properties" className="scroll-mt-24 bg-white px-4 py-16 dark:bg-[#071525] sm:px-6 lg:px-8 lg:py-20">
              <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <SectionHeading
                    eyebrow="Explore properties"
                    title="Properties marketed by this company"
                    description={`${propertyStats.total} ${pagination.total === 1 ? "property" : "properties"} currently available for public display.`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowFilters((current) => !current)}
                    aria-expanded={showFilters}
                    className="mb-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#01163f] dark:border-white/15 dark:bg-[#102033] dark:text-white dark:hover:bg-white/5 lg:hidden"
                  >
                    <SlidersHorizontal size={17} />
                    {showFilters ? "Hide filters" : "Show filters"}
                  </button>
                </div>

                <div className="grid items-start gap-7 lg:grid-cols-[270px_minmax(0,1fr)]">
                  <aside className={`${showFilters ? "block" : "hidden"} rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033] lg:sticky lg:top-28 lg:block`}>
                    <div className="mb-5 flex items-center gap-2">
                      <SlidersHorizontal size={18} className="text-[#A88416] dark:text-[#E5C65B]" />
                      <h3 className="font-bold text-[#01163f] dark:text-white">
                        Filter properties
                      </h3>
                    </div>

                    <form onSubmit={applyFilters} className="space-y-4">
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Listing type
                        <select
                          value={filterDraft.listingType}
                          onChange={(event) => updateFilter("listingType", event.target.value)}
                          className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 outline-none transition focus:border-[#034361] dark:border-white/15 dark:bg-[#071525] dark:text-white dark:focus:border-[#E5C65B]"
                        >
                          <option value="">All listing types</option>
                          <option value="sale">For sale</option>
                          <option value="rent">For rent</option>
                          <option value="shortlet">Shortlet</option>
                        </select>
                      </label>

                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Property type
                        <select
                          value={filterDraft.propertyType}
                          onChange={(event) => updateFilter("propertyType", event.target.value)}
                          className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 outline-none transition focus:border-[#034361] dark:border-white/15 dark:bg-[#071525] dark:text-white dark:focus:border-[#E5C65B]"
                        >
                          {PROPERTY_TYPES.map(([value, label]) => (
                            <option key={value || "all"} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Location
                        <input
                          type="text"
                          value={filterDraft.location}
                          onChange={(event) => updateFilter("location", event.target.value)}
                          placeholder="Enter an area or city"
                          className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/15 dark:bg-[#071525] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#E5C65B] dark:focus:ring-[#E5C65B]/10"
                        />
                      </label>

                      <div>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Price range
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min="0"
                            value={filterDraft.minPrice}
                            onChange={(event) => updateFilter("minPrice", event.target.value)}
                            placeholder="Min price"
                            aria-label="Minimum price"
                            className="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#034361] dark:border-white/15 dark:bg-[#071525] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#E5C65B]"
                          />
                          <input
                            type="number"
                            min="0"
                            value={filterDraft.maxPrice}
                            onChange={(event) => updateFilter("maxPrice", event.target.value)}
                            placeholder="Max price"
                            aria-label="Maximum price"
                            className="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#034361] dark:border-white/15 dark:bg-[#071525] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#E5C65B]"
                          />
                        </div>
                      </div>

                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Minimum bedrooms
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={filterDraft.bedrooms}
                          onChange={(event) => updateFilter("bedrooms", event.target.value)}
                          placeholder="Any number"
                          className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#034361] dark:border-white/15 dark:bg-[#071525] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-[#E5C65B]"
                        />
                      </label>

                      <button
                        type="submit"
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#034361] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#022f45] dark:bg-[#C9A227] dark:text-[#01163f] dark:hover:bg-[#E5C65B]"
                      >
                        <Search size={16} /> Apply filters
                      </button>

                      <button
                        type="button"
                        onClick={resetFilters}
                        className="min-h-10 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/5"
                      >
                        Clear all filters
                      </button>
                    </form>
                  </aside>

                  <div className="min-w-0">
                    {loading ? (
                      <PropertyGrid
                        properties={[]}
                        loading={true}
                        detailsBasePath="/properties"
                      />
                    ) : properties.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-16 text-center dark:border-white/15 dark:bg-[#102033]">
                        <Building2 className="mx-auto text-slate-400" size={42} />
                        <h3 className="mt-4 text-lg font-bold text-[#01163f] dark:text-white">
                          No matching property listings
                        </h3>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                          Try changing your filters, or check again later for new properties from this company.
                        </p>
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-5 rounded-lg bg-[#034361] px-5 py-3 text-sm font-bold text-white dark:bg-[#C9A227] dark:text-[#01163f]"
                        >
                          Clear filters
                        </button>
                      </div>
                    ) : (
                      <PropertyGrid
                        properties={properties}
                        loading={false}
                        detailsBasePath="/properties"
                      />
                    )}

                    {!loading && pagination.totalPages > 1 && (
                      <div className="mt-10">
                        <CustomPagination
                          currentPage={pagination.page}
                          totalItems={propertyStats.total}
                          pageSize={PAGE_SIZE}
                          onPageChange={handlePageChange}
                          showPageSize={false}
                          showSummary={true}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* CONTACT SECTION */}
            <section id="contact" className="scroll-mt-24 bg-[#01163f] px-4 py-16 text-white sm:px-6 lg:px-8 lg:py-20">
              <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:gap-16">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E5C65B]">
                    Get in touch
                  </p>
                  <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                    Let&apos;s talk about your property needs.
                  </h2>
                  <p className="mt-5 max-w-xl text-sm leading-8 text-white/70">
                    Contact {company.name} to learn more about our services and available properties.
                  </p>
                  <Link
                    href="/listings/new"
                    className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-4 text-sm font-extrabold text-[#01163f] transition hover:bg-[#e1bd4b]"
                  >
                    Post a property <ArrowRight size={17} />
                  </Link>
                </div>

                <div className="space-y-4">
                  {email && (
                    <a href={`mailto:${email}`} className="flex items-start gap-4 rounded-xl border border-white/15 bg-white/5 p-5 transition hover:bg-white/10">
                      <Mail size={21} className="mt-0.5 shrink-0 text-[#E5C65B]" />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-white/50">Email</span>
                        <span className="mt-1 block break-all text-sm font-semibold">{email}</span>
                      </span>
                    </a>
                  )}

                  {phone && (
                    <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="flex items-start gap-4 rounded-xl border border-white/15 bg-white/5 p-5 transition hover:bg-white/10">
                      <Phone size={21} className="mt-0.5 shrink-0 text-[#E5C65B]" />
                      <span>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-white/50">Phone</span>
                        <span className="mt-1 block text-sm font-semibold">{phone}</span>
                      </span>
                    </a>
                  )}

                  {address && (
                    <div className="flex items-start gap-4 rounded-xl border border-white/15 bg-white/5 p-5">
                      <MapPin size={21} className="mt-0.5 shrink-0 text-[#E5C65B]" />
                      <span>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-white/50">Office address</span>
                        <span className="mt-1 block whitespace-pre-line text-sm font-semibold">{address}</span>
                      </span>
                    </div>
                  )}

                  {websiteUrl && (
                    <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 rounded-xl border border-white/15 bg-white/5 p-5 transition hover:bg-white/10">
                      <Globe size={21} className="mt-0.5 shrink-0 text-[#E5C65B]" />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-white/50">Website</span>
                        <span className="mt-1 block break-all text-sm font-semibold">{websiteUrl}</span>
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </section>
          </main>

          {/* FOOTER */}
          <footer className="border-t border-slate-200 bg-white px-5 py-7 dark:border-white/10 dark:bg-[#08182a] sm:px-8">
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
                <div className="text-center sm:text-left">
                  <p className="text-base font-bold tracking-tight text-[#01163f] dark:text-white">
                    {company.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Verified Company on TALPLACE
                  </p>
                </div>

                <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-slate-500 dark:text-slate-400">
                  <a href="/" className="transition-colors hover:text-[#C9A227]">Home</a>
                  <a href="#about" className="transition-colors hover:text-[#C9A227]">About</a>
                  <a href="#properties" className="transition-colors hover:text-[#C9A227]">Properties</a>
                  <a href="#contact" className="transition-colors hover:text-[#C9A227]">Contact</a>
                  <Link href="/companies" className="transition-colors hover:text-[#C9A227]">
                    Companies
                  </Link>
                </nav>
              </div>

              <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400 dark:border-white/10 sm:flex-row">
                <p>
                  © {new Date().getFullYear()} {company.name}. All rights reserved.
                </p>
                <p>
                  Powered by{" "}
                  <span className="font-semibold tracking-wide text-[#C9A227]">
                    TALPLACE
                  </span>
                </p>
              </div>
            </div>
          </footer>
        </>
      )}

      {loading && !company && (
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <div className="w-full max-w-xl animate-pulse">
            <div className="h-8 w-48 rounded bg-slate-200 dark:bg-white/10" />
            <div className="mt-5 h-14 w-full rounded bg-slate-200 dark:bg-white/10" />
            <div className="mt-3 h-5 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
            <div className="mt-8 h-12 w-40 rounded bg-slate-200 dark:bg-white/10" />
          </div>
        </div>
      )}

      {error && !loading && (
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#102033]">
            <Building2 size={42} className="mx-auto text-slate-400" />
            <h1 className="mt-5 text-2xl font-bold text-[#01163f] dark:text-white">
              Unable to load company website
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">
              {error}
            </p>
            <button
              type="button"
              onClick={() => loadProfile(1, undefined, appliedFilters)}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#022f45] dark:bg-[#C9A227] dark:text-[#01163f] dark:hover:bg-[#E5C65B]"
            >
              <RefreshCw size={16} /> Try again
            </button>
            <Link
              href="/companies"
              className="mt-4 block text-sm font-semibold text-[#034361] hover:underline dark:text-[#E5C65B]"
            >
              Back to company directory
            </Link>
          </div>
        </div>
      )}
    </div>
  );

}

