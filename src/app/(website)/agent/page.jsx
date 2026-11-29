
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  MapPin,
  BadgeCheck,
  Star,
  Phone,
  MessageCircle,
  ArrowRight,
  ArrowLeft,
  Users,
  ShieldCheck,
  Sparkles,
  Grid2X2,
  List,
  X,
  ChevronDown,
  BriefcaseBusiness,
} from "lucide-react";
import Image from "next/image";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const locations = [
  "All Locations",
  "Lagos",
  "Abuja",
  "Port Harcourt",
];

const specialtyOptions = [
  "Residential",
  "Luxury Homes",
  "Property Investment",
  "Rentals",
  "Sales & Investment",
  "Luxury & Commercial",
  "Commercial",
  "Property Management",
  "Land",
];

const inputClasses =
  "h-12 w-full rounded-xl border border-gray-200 bg-white text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] dark:border-slate-700 dark:bg-slate-900 dark:text-gray-100 dark:placeholder:text-slate-500 dark:focus:border-[#C9A227]";

const cardClasses =
  "overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-300 dark:border-slate-700 dark:bg-[#102236]";

function getAgentLocation(item, profile) {
  const city = item.city || profile.city || "";
  const state = item.state || profile.state || "";

  return {
    city: city || state || "Other",
    location:
      item.location ||
      profile.location ||
      [city, state].filter(Boolean).join(", ") ||
      "Nigeria",
  };
}

function normalizeAgent(item) {
  const user = item.user || item.User || {};
  const profile =
    item.agentProfile || item.profile || item.AgentProfile || item;

  const name =
    item.name ||
    user.name ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    "TALPLACE Agent";

  const specialties = Array.isArray(
    item.specialties || profile.specialties
  )
    ? item.specialties || profile.specialties
    : [];

  const { city, location } = getAgentLocation(item, profile);

  return {
    id: item.id ?? profile.id ?? user.id,
    name,
    company:
      item.company ||
      item.agencyName ||
      profile.agencyName ||
      "Independent Agent",
    city,
    location,
    image:
      item.image ||
      item.avatar ||
      item.imageUrl ||
      user.image ||
      user.avatar ||
      "/images/agent-placeholder.png",
    rating: Number(item.rating ?? 0),
    reviews: Number(item.reviewsCount ?? item.reviews ?? 0),
    properties: Number(
      item.propertyCount ??
      item.propertiesCount ??
      item._count?.properties ??
      profile._count?.properties ??
      item.properties?.length ??
      0
    ),
    verified: Boolean(
      item.isVerified ??
      profile.isVerified ??
      item.verified ??
      false
    ),
    featured: Boolean(item.featured ?? false),
    specialty:
      item.specialty ||
      profile.specialty ||
      specialties[0] ||
      "Real Estate",
    specialties,
    phone: item.phone || user.phone || "",
    email: item.email || user.email || "",
    experience:
      item.experience || profile.experience || "Not specified",
    about:
      item.bio ||
      item.about ||
      profile.bio ||
      "Contact this agent to learn more about their real estate services.",
  };
}

function getWhatsAppUrl(phone, agentName) {
  const number = String(phone || "").replace(/\D/g, "");

  if (!number) return null;

  const message = encodeURIComponent(
    `Hello ${agentName}, I found your profile on TALPLACE and would like to make an enquiry.`
  );

  return `https://wa.me/${number}?text=${message}`;
}

export default function AgentsPage() {
  const router = useRouter();

  const [agents, setAgents] = useState([]);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [agentsError, setAgentsError] = useState("");

  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Locations");
  const [specialty, setSpecialty] = useState("All Specialties");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [viewMode, setViewMode] = useState("grid");

  const [previewImage, setPreviewImage] = useState(null);
  const [previewName, setPreviewName] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAgents() {
      try {
        setAgentsLoading(true);
        setAgentsError("");

        const response = await fetch(`${API_URL}/api/agents`, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: controller.signal,
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load agents."
          );
        }

        const records = Array.isArray(result)
          ? result
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result.agents)
              ? result.agents
              : [];

        setAgents(records.map(normalizeAgent));
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch agents:", error);
          setAgentsError(
            error.message || "Unable to load agents."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setAgentsLoading(false);
        }
      }
    }

    fetchAgents();

    return () => controller.abort();
  }, []);

  const specialties = useMemo(
    () => [
      "All Specialties",
      ...new Set([
        ...specialtyOptions,
        ...agents.flatMap((agent) => [
          agent.specialty,
          ...agent.specialties,
        ]),
      ]),
    ],
    [agents]
  );

  const filteredAgents = useMemo(() => {
    const query = search.toLowerCase().trim();

    return agents.filter((agent) => {
      const searchMatch =
        !query ||
        agent.name.toLowerCase().includes(query) ||
        agent.company.toLowerCase().includes(query) ||
        agent.location.toLowerCase().includes(query) ||
        agent.specialty.toLowerCase().includes(query) ||
        agent.specialties.some((value) =>
          String(value).toLowerCase().includes(query)
        );

      const locationMatch =
        location === "All Locations" ||
        agent.city.toLowerCase() === location.toLowerCase() ||
        agent.location.toLowerCase().includes(location.toLowerCase());

      const specialtyMatch =
        specialty === "All Specialties" ||
        agent.specialty === specialty ||
        agent.specialties.includes(specialty);

      const verifiedMatch =
        !verifiedOnly || agent.verified;

      return (
        searchMatch &&
        locationMatch &&
        specialtyMatch &&
        verifiedMatch
      );
    });
  }, [agents, search, location, specialty, verifiedOnly]);

  function clearFilters() {
    setSearch("");
    setLocation("All Locations");
    setSpecialty("All Specialties");
    setVerifiedOnly(false);
  }

  function openImagePreview(agent) {
    setPreviewImage(agent.image);
    setPreviewName(agent.name);
  }

  function closeImagePreview() {
    setPreviewImage(null);
    setPreviewName("");
  }

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f6f8fa] text-gray-900 transition-colors duration-300 dark:bg-[#071521] dark:text-gray-100">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#081d4b] dark:bg-[#061326]">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-[#C9A227]/10 blur-3xl" />

        <div className="relative mx-auto flex min-h-[460px] w-full max-w-[1600px] items-center px-3 py-5 sm:px-5 lg:min-h-[620px] lg:px-7 lg:py-16 xl:px-10">
          <div className="relative z-10 w-full max-w-3xl lg:w-[58%]">
            <button
              type="button"
              onClick={() => router.back()}
              className="group mb-7 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 lg:mb-9"
            >
              <ArrowLeft
                size={18}
                className="transition-transform group-hover:-translate-x-0.5"
              />
              Back
            </button>

            <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl xl:text-6xl">
              Find a real estate agent you can trust
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base lg:text-lg">
              Connect with real estate professionals who
              can help you buy, rent, sell or invest with confidence.
            </p>

            <div className="mt-8 flex w-full max-w-3xl items-center rounded-2xl bg-white p-2 shadow-xl lg:mt-10">
              <Search size={19} className="ml-3 shrink-0 text-[#034361]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search agent, agency or specialty..."
                aria-label="Search agents"
                className="w-full bg-transparent px-3 py-3 text-sm font-medium text-gray-700 outline-none placeholder:text-gray-400 lg:text-base"
              />
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-0 right-[-30px] hidden h-full w-[48%] items-end justify-center lg:flex xl:right-0">
            <div className="absolute bottom-8 right-[18%] h-80 w-80 rounded-full bg-white/5 blur-2xl" />
            <img
              src="/agent-hero.png"
              alt="Real estate professional"
              className="relative z-10 h-[92%] w-auto max-w-none object-contain object-bottom drop-shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* TRUST FEATURES */}
      <section className="hidden border-b border-gray-200 bg-white transition-colors dark:border-slate-800 dark:bg-[#0b1b2b] lg:block">
        <div className="mx-auto grid w-full max-w-[1600px] lg:grid-cols-3 lg:px-7 xl:px-10">
          <TrustItem
            icon={<BadgeCheck />}
            title="Verified Agents"
            description="Agents with confirmed verification"
          />
          <TrustItem
            icon={<ShieldCheck />}
            title="Verified Listings"
            description="Better property discovery"
          />
          <TrustItem
            icon={<MessageCircle />}
            title="Direct Contact"
            description="Connect with agents directly"
          />
        </div>
      </section>

      {/* AGENTS */}
      <section className="mx-auto w-full max-w-[1600px] px-3 py-10 sm:px-5 sm:py-12 lg:px-7 lg:py-14 xl:px-10">
        <div className="mb-7 flex flex-col gap-5 lg:mb-9 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-[#034361] dark:text-[#DCC36B]" />
              <p className="text-xs font-bold uppercase tracking-wider text-[#034361] dark:text-[#DCC36B] lg:text-sm">
                Our Professionals
              </p>
            </div>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#172344] dark:text-white lg:text-3xl xl:text-4xl">
              Find an agent
            </h2>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-gray-500 dark:text-slate-400 lg:text-base">
              <span className="font-bold text-[#172344] dark:text-white">
                {agentsLoading ? "â€¦" : filteredAgents.length}
              </span>{" "}
              agents available
            </p>

            <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-slate-700 dark:bg-[#102236]">
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${viewMode === "grid"
                    ? "bg-[#034361] text-white"
                    : "text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
              >
                <Grid2X2 size={17} />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${viewMode === "list"
                    ? "bg-[#034361] text-white"
                    : "text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
              >
                <List size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* FILTERS */}
        <div className="mb-8 w-full rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-[#0d2032]">
          <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
            <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4 focus-within:border-[#C9A227] dark:border-slate-700 dark:bg-slate-900">
              <Search size={19} className="mr-3 shrink-0 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search agent, agency or specialty..."
                aria-label="Search agents"
                className="h-12 w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400 dark:text-gray-100"
              />
            </div>

            <div className="relative">
              <MapPin size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                aria-label="Filter by location"
                className={`${inputClasses} appearance-none pl-11 pr-10 font-medium`}
              >
                {locations.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              <ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>

            <div className="relative">
              <BriefcaseBusiness size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                value={specialty}
                onChange={(event) => setSpecialty(event.target.value)}
                aria-label="Filter by specialty"
                className={`${inputClasses} appearance-none pl-11 pr-10 font-medium`}
              >
                {specialties.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
              <ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>

            <button
              type="button"
              aria-pressed={verifiedOnly}
              onClick={() => setVerifiedOnly((value) => !value)}
              className={`flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition ${verifiedOnly
                  ? "bg-[#034361] text-white"
                  : "bg-[#FBF7E8] text-[#A88416] hover:bg-[#F6EFCF] dark:bg-[#332d1b] dark:text-[#E5C75A]"
                }`}
            >
              <ShieldCheck size={18} />
              Verified
            </button>
          </div>

          {(search ||
            location !== "All Locations" ||
            specialty !== "All Specialties" ||
            verifiedOnly) && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-slate-700">
                <div className="flex flex-wrap gap-2">
                  {search && <FilterTag>Search: {search}</FilterTag>}
                  {location !== "All Locations" && <FilterTag>{location}</FilterTag>}
                  {specialty !== "All Specialties" && <FilterTag>{specialty}</FilterTag>}
                  {verifiedOnly && <FilterTag>Verified only</FilterTag>}
                </div>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#034361] dark:text-slate-400"
                >
                  <X size={14} />
                  Clear filters
                </button>
              </div>
            )}
        </div>

        {/* LOADING */}
        {agentsLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className={`${cardClasses} animate-pulse p-5`}>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-slate-700" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-3/4 rounded bg-gray-200 dark:bg-slate-700" />
                    <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-slate-700" />
                  </div>
                </div>
                <div className="mt-6 h-3 rounded bg-gray-200 dark:bg-slate-700" />
                <div className="mt-3 h-3 w-2/3 rounded bg-gray-200 dark:bg-slate-700" />
                <div className="mt-6 h-10 rounded-xl bg-gray-200 dark:bg-slate-700" />
              </div>
            ))}
          </div>
        ) : agentsError ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900 dark:bg-[#102236]">
            <p className="font-semibold text-red-600 dark:text-red-400">
              {agentsError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : filteredAgents.length ? (
          viewMode === "grid" ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4 xl:gap-7">
              {filteredAgents.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onImageClick={openImagePreview}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4 lg:space-y-5">
              {filteredAgents.map((agent) => (
                <AgentListCard
                  key={agent.id}
                  agent={agent}
                  onImageClick={openImagePreview}
                />
              ))}
            </div>
          )
        ) : (
          <EmptyAgents clearFilters={clearFilters} />
        )}
      </section>

      {/* BECOME AN AGENT */}
      <section className="mx-auto w-full max-w-[1600px] px-3 pb-10 sm:px-5 lg:px-7 lg:pb-16 xl:px-10">
        <div className="relative overflow-hidden rounded-3xl bg-[#172344] px-6 py-10 dark:bg-[#10263d] sm:px-10 lg:flex lg:items-center lg:justify-between lg:px-12 lg:py-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C9A227] lg:text-sm">
              Grow with TALPLACE
            </p>
            <h2 className="mt-2 text-2xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl">
              Are you a real estate professional?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 lg:text-base">
              Join TALPLACE and connect with buyers and tenants
              looking for properties across Nigeria.
            </p>
          </div>
          <a
            href="/become-agent"
            className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#b38d1f] lg:mt-0 lg:px-7"
          >
            Become an Agent
            <ArrowRight size={18} />
          </a>
        </div>
      </section>

      {/* IMAGE PREVIEW */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={closeImagePreview}
          role="dialog"
          aria-modal="true"
          aria-label={`Photo preview for ${previewName}`}
        >
          <button
            type="button"
            onClick={closeImagePreview}
            aria-label="Close image preview"
            className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X size={22} />
          </button>
          <div
            className="max-h-[90vh] max-w-4xl overflow-hidden rounded-3xl border border-gray-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-[#102236]"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={previewImage}
              alt={previewName}
              className="max-h-[82vh] max-w-full rounded-2xl object-contain"
            />
            <p className="px-3 py-3 text-center text-sm font-bold text-[#034361] dark:text-white">
              {previewName}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

function FilterTag({ children }) {
  return (
    <span className="max-w-full truncate rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-slate-800 dark:text-slate-300">
      {children}
    </span>
  );
}

function AgentCard({ agent, onImageClick }) {
  const router = useRouter();
  const whatsappUrl = getWhatsAppUrl(agent.phone, agent.name);

  return (
    <article className={`${cardClasses} group hover:-translate-y-1 hover:border-[#C9A227]/50 hover:shadow-xl`}>
      <div className="relative bg-[#F3F6F8] px-3 pb-5 pt-5 dark:bg-[#162b40] sm:px-6 sm:pt-6">
        {agent.featured && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#034361] px-2 py-1 text-[9px] font-bold uppercase text-[#E5C75A] sm:right-4 sm:top-4">
            <Sparkles size={10} />
            Featured
          </span>
        )}

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => onImageClick(agent)}
            aria-label={`Preview ${agent.name}'s photo`}
            className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#034361] ring-4 ring-white dark:ring-slate-600 sm:h-16 sm:w-16"
          >
            <img
              src={agent.image}
              alt={agent.name}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = "/avatar.png";
              }}
              className="h-full w-full object-cover"
            />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <h3 className="truncate text-xs font-bold text-[#034361] dark:text-white sm:text-base">
                {agent.name}
              </h3>
              {agent.verified && (
                <Image
                  src="/badge1.png"
                  alt="Verified"
                  width={24}
                  height={24}
                  className="h-6 w-6 shrink-0 object-contain"
                />
              )}
            </div>
            <p className="mt-1 truncate text-[10px] text-gray-500 dark:text-slate-400 sm:text-xs">
              {agent.company}
            </p>
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-6">
        <div className="flex items-start gap-1.5 text-[10px] text-gray-500 dark:text-slate-400 sm:text-xs">
          <MapPin size={13} className="mt-0.5 shrink-0 text-[#C9A227]" />
          <span className="line-clamp-1">{agent.location}</span>
        </div>

        <p className="mt-3 min-h-[40px] line-clamp-3 text-[11px] leading-5 text-gray-500 dark:text-slate-400 sm:mt-4 sm:min-h-[48px] sm:text-sm sm:leading-6">
          {agent.about}
        </p>

        <div className="mt-4 grid grid-cols-3 divide-x divide-gray-200 rounded-xl bg-gray-50 py-2.5 dark:divide-slate-700 dark:bg-slate-900/70 sm:mt-5 sm:py-3">
          <Stat value={agent.experience} label="Experience" compact />
          <Stat value={agent.properties} label="Properties" compact />
          <div className="text-center">
            <div className="flex items-center justify-center gap-1">
              <Star size={11} className="fill-[#C9A227] text-[#C9A227]" />
              <p className="text-xs font-bold text-[#034361] dark:text-white sm:text-sm">
                {agent.rating > 0 ? agent.rating.toFixed(1) : "Not rated"}
              </p>
            </div>
            <p className="mt-1 text-[9px] text-gray-400 dark:text-slate-500 sm:text-[10px]">
              {agent.reviews} reviews
            </p>
          </div>
        </div>

        <div className="mt-3 sm:mt-4">
          <span className="inline-flex max-w-full truncate rounded-full bg-[#FBF7E8] px-2.5 py-1 text-[10px] font-bold text-[#A88416] dark:bg-[#332d1b] dark:text-[#E5C75A] sm:px-3 sm:py-1.5 sm:text-xs">
            {agent.specialty}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:mt-5 sm:grid-cols-[1fr_auto]">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-2 py-2.5 text-[10px] font-bold text-[#034361] transition hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#332d1b] sm:px-4 sm:text-xs"
            >
              <MessageCircle size={15} />
              Contact
            </a>
          )}
          <button
            type="button"
            onClick={() => router.push(`/agent/${agent.id}`)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-2 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#02354d] dark:bg-[#075071] sm:px-4 sm:text-xs"
          >
            <span>View Profile</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

function AgentListCard({ agent, onImageClick }) {
  const router = useRouter();
  const whatsappUrl = getWhatsAppUrl(agent.phone, agent.name);

  return (
    <article className={`${cardClasses} group hover:border-[#C9A227]/50 hover:shadow-xl`}>
      <div className="flex flex-col sm:flex-row">
        <div className="flex shrink-0 items-center justify-center bg-[#F3F6F8] p-6 dark:bg-[#162b40] sm:w-52 lg:w-60">
          <button
            type="button"
            onClick={() => onImageClick(agent)}
            aria-label={`Preview ${agent.name}'s photo`}
            className="h-28 w-28 overflow-hidden rounded-full bg-[#034361] ring-4 ring-white shadow-lg dark:ring-slate-600 sm:h-32 sm:w-32"
          >
            <img
              src={agent.image}
              alt={agent.name}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = "/images/agent-placeholder.png";
              }}
              className="h-full w-full object-cover"
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-5 lg:p-6 xl:p-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-[#172344] dark:text-white lg:text-2xl">
                  {agent.name}
                </h3>
                {agent.verified && (
                  <ShieldCheck size={18} className="text-[#C9A227]" />
                )}
                <span className="rounded-full bg-[#FBF7E8] px-2.5 py-1 text-[10px] font-bold text-[#A88416] dark:bg-[#332d1b] dark:text-[#E5C75A]">
                  {agent.specialty}
                </span>
              </div>

              <p className="mt-1 text-sm font-medium text-gray-500 dark:text-slate-400">
                {agent.company}
              </p>
              <div className="mt-3 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                <MapPin size={17} className="text-[#034361] dark:text-[#DCC36B]" />
                {agent.location}
              </div>
            </div>

            <div className="flex w-fit items-center gap-1.5 rounded-xl bg-[#FFF8E1] px-3 py-2 dark:bg-[#332d1b]">
              <Star size={17} className="fill-[#C9A227] text-[#C9A227]" />
              <span className="font-bold text-[#172344] dark:text-[#F4E5B0]">
                {agent.rating > 0 ? agent.rating.toFixed(1) : "Not rated"}
              </span>
              <span className="text-xs text-gray-500 dark:text-slate-400">
                ({agent.reviews})
              </span>
            </div>
          </div>

          <p className="mt-5 line-clamp-2 max-w-3xl text-sm leading-6 text-gray-500 dark:text-slate-400">
            {agent.about}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3 border-y border-gray-100 py-4 dark:border-slate-700 lg:max-w-xl">
            <Stat value={agent.properties} label="Properties" />
            <Stat value={agent.reviews} label="Reviews" />
            <Stat value={agent.experience} label="Experience" />
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-[#172344] transition hover:border-[#C9A227] hover:bg-[#FBF7E8] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#332d1b]"
              >
                <Phone size={16} />
                Contact Agent
              </a>
            )}
            <button
              type="button"
              onClick={() => router.push(`/agent/${agent.id}`)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02364e] dark:bg-[#075071]"
            >
              View Full Profile
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function Stat({ value, label, compact = false }) {
  return (
    <div className={compact ? "text-center" : ""}>
      <p className={`${compact ? "text-xs sm:text-sm" : "text-lg"} font-bold text-[#034361] dark:text-white`}>
        {value}
      </p>
      <p className="mt-1 text-[9px] text-gray-400 dark:text-slate-500 sm:text-[10px]">
        {label}
      </p>
    </div>
  );
}

function TrustItem({ icon, title, description }) {
  return (
    <div className="flex items-center gap-3 border-b border-gray-100 px-3 py-5 last:border-b-0 dark:border-slate-800 lg:border-b-0 lg:border-r lg:px-7 lg:py-7 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF8F3] text-[#034361] dark:bg-[#15352f] dark:text-[#9BD9C1] lg:h-12 lg:w-12">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold text-[#172344] dark:text-white lg:text-base">
          {title}
        </h3>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400 lg:text-sm">
          {description}
        </p>
      </div>
    </div>
  );
}

function EmptyAgents({ clearFilters }) {
  return (
    <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-20 text-center dark:border-slate-700 dark:bg-[#102236]">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FBF7E8] text-[#C9A227] dark:bg-[#332d1b] dark:text-[#E5C75A]">
        <Users size={28} />
      </div>
      <h3 className="mt-5 text-xl font-bold text-[#172344] dark:text-white lg:text-2xl">
        No agents found
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500 dark:text-slate-400">
        We couldn&apos;t find an agent matching those filters.
        Try another name, location or specialty.
      </p>
      <button
        type="button"
        onClick={clearFilters}
        className="mt-6 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02364e]"
      >
        Clear Filters
      </button>
    </div>
  );
}
