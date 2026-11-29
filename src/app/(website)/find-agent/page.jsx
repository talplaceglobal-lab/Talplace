
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  MapPin,
  Star,
  ShieldCheck,
  Building2,
  BriefcaseBusiness,
  MessageCircle,
  ChevronDown,
  SlidersHorizontal,
  Users,
  Award,
  Sparkles,
} from "lucide-react";

const agents = [
  {
    id: 1,
    name: "Daniel Adeyemi",
    agency: "PrimeNest Realty",
    location: "Lekki, Lagos",
    city: "Lagos",
    specialty: "Luxury Homes",
    experience: 8,
    listings: 42,
    rating: 4.9,
    reviews: 86,
    verified: true,
    featured: true,
    initials: "DA",
    description:
      "Helping buyers and investors find premium residential properties across Lagos.",
  },
  {
    id: 2,
    name: "Sarah Williams",
    agency: "UrbanKey Properties",
    location: "Victoria Island, Lagos",
    city: "Lagos",
    specialty: "Residential",
    experience: 6,
    listings: 31,
    rating: 4.8,
    reviews: 64,
    verified: true,
    featured: true,
    initials: "SW",
    description:
      "Specialist in residential sales, rentals and investment properties in Lagos.",
  },
  {
    id: 3,
    name: "Michael Okafor",
    agency: "HomePoint Nigeria",
    location: "Wuse 2, Abuja",
    city: "Abuja",
    specialty: "Property Investment",
    experience: 10,
    listings: 58,
    rating: 4.9,
    reviews: 112,
    verified: true,
    featured: true,
    initials: "MO",
    description:
      "Experienced property advisor helping clients make smarter investment decisions.",
  },
  {
    id: 4,
    name: "Grace Eze",
    agency: "EliteLiving Realty",
    location: "GRA, Port Harcourt",
    city: "Port Harcourt",
    specialty: "Rentals",
    experience: 5,
    listings: 27,
    rating: 4.7,
    reviews: 49,
    verified: true,
    featured: false,
    initials: "GE",
    description:
      "Helping families and professionals find quality rental properties.",
  },
  {
    id: 5,
    name: "Samuel Ibrahim",
    agency: "HavenStone Properties",
    location: "Maitama, Abuja",
    city: "Abuja",
    specialty: "Luxury Homes",
    experience: 9,
    listings: 36,
    rating: 4.8,
    reviews: 71,
    verified: true,
    featured: false,
    initials: "SI",
    description:
      "Focused on luxury homes, land and high-value investment opportunities.",
  },
  {
    id: 6,
    name: "Blessing Johnson",
    agency: "HomeBridge Realty",
    location: "Ikeja, Lagos",
    city: "Lagos",
    specialty: "Residential",
    experience: 4,
    listings: 19,
    rating: 4.7,
    reviews: 32,
    verified: true,
    featured: false,
    initials: "BJ",
    description:
      "Residential property consultant helping clients buy and rent with confidence.",
  },
];

const locations = [
  "All Locations",
  "Lagos",
  "Abuja",
  "Port Harcourt",
];

const specialties = [
  "All Specialties",
  "Residential",
  "Luxury Homes",
  "Property Investment",
  "Rentals",
];

export default function FindAgentPage() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All Locations");
  const [specialty, setSpecialty] = useState("All Specialties");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const query = search.toLowerCase().trim();

      const searchMatch =
        !query ||
        agent.name.toLowerCase().includes(query) ||
        agent.agency.toLowerCase().includes(query) ||
        agent.location.toLowerCase().includes(query) ||
        agent.specialty.toLowerCase().includes(query);

      const locationMatch =
        location === "All Locations" ||
        agent.city === location;

      const specialtyMatch =
        specialty === "All Specialties" ||
        agent.specialty === specialty;

      const verifiedMatch =
        !verifiedOnly || agent.verified;

      return (
        searchMatch &&
        locationMatch &&
        specialtyMatch &&
        verifiedMatch
      );
    });
  }, [
    search,
    location,
    specialty,
    verifiedOnly,
  ]);

  const clearFilters = () => {
    setSearch("");
    setLocation("All Locations");
    setSpecialty("All Specialties");
    setVerifiedOnly(false);
  };

  return (
    <main className="min-h-screen w-full bg-[#F8FAFB] text-gray-900">

   
      {/* HERO */}
      <section className="w-full bg-[#034361]">

           {/* BACK TO HOME */}
      <div className="w-full px-6 pt-5 sm:px-8 lg:px-12 lg:pt-7">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-[#034361] shadow-sm transition hover:border-[#C9A227] hover:bg-[#FBF7E8]"
        >
          <ArrowLeft size={18} />
          Back to Home
        </button>
      </div>

        <div className="w-full px-6 py-12 sm:px-8 lg:px-12 lg:py-16">

          <div className="mx-auto max-w-4xl text-center">

            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-[#E5C75A]">
              <Users size={16} />
              Trusted HomeBaze Agents
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Find the right agent for your property journey
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base lg:text-lg">
              Connect with verified real estate professionals who
              understand your market and can help you buy, rent or
              invest with confidence.
            </p>

          </div>

          {/* SEARCH BOX */}
          <div className="mx-auto mt-10 w-full max-w-none rounded-2xl bg-white p-3 shadow-2xl">

            <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_auto]">

              {/* SEARCH */}
              <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4">

                <Search
                  size={19}
                  className="mr-3 shrink-0 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search agent, agency or specialty..."
                  className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
                />

              </div>

              {/* LOCATION */}
              <div className="relative">

                <MapPin
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <select
                  value={location}
                  onChange={(e) =>
                    setLocation(e.target.value)
                  }
                  className="h-12 w-full appearance-none rounded-xl border border-gray-200 bg-white pl-11 pr-10 text-sm font-medium text-gray-700 outline-none focus:border-[#C9A227]"
                >
                  {locations.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={17}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

              </div>

              {/* SPECIALTY */}
              <div className="relative">

                <BriefcaseBusiness
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <select
                  value={specialty}
                  onChange={(e) =>
                    setSpecialty(e.target.value)
                  }
                  className="h-12 w-full appearance-none rounded-xl border border-gray-200 bg-white pl-11 pr-10 text-sm font-medium text-gray-700 outline-none focus:border-[#C9A227]"
                >
                  {specialties.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={17}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

              </div>

              {/* VERIFIED */}
              <button
                type="button"
                onClick={() =>
                  setVerifiedOnly(!verifiedOnly)
                }
                className={`flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition ${
                  verifiedOnly
                    ? "bg-[#034361] text-white"
                    : "bg-[#FBF7E8] text-[#A88416] hover:bg-[#F6EFCF]"
                }`}
              >
                <ShieldCheck size={18} />
                Verified
              </button>

            </div>

          </div>

        </div>
      </section>

      {/* POPULAR LOCATIONS */}
      <section className="w-full border-b border-gray-200 bg-white">
        <div className="w-full px-6 py-6 sm:px-8 lg:px-12">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#C9A227]">
                Browse agents by location
              </p>

              <p className="mt-1 text-sm text-gray-600">
                Find professionals who know your local market.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">

              {[
                "Lagos",
                "Abuja",
                "Port Harcourt",
                "Ibadan",
              ].map((city) => {

                const active =
                  city !== "Ibadan" &&
                  location === city;

                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() =>
                      setLocation(
                        city === "Ibadan"
                          ? "All Locations"
                          : city
                      )
                    }
                    className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                      active
                        ? "border-[#C9A227] bg-[#FBF7E8] text-[#A88416]"
                        : "border-gray-200 bg-white text-gray-600 hover:border-[#C9A227] hover:text-[#A88416]"
                    }`}
                  >
                    {city}
                  </button>
                );
              })}

            </div>

          </div>

        </div>
      </section>

      {/* AGENTS */}
      <section className="w-full px-6 py-10 sm:px-8 lg:px-12 lg:py-14">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

          <div>

            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#A88416]">
              <Sparkles size={15} />
              Recommended professionals
            </span>

            <h2 className="mt-2 text-2xl font-extrabold text-[#034361] sm:text-3xl">
              Meet our top agents
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
              Experienced professionals ready to help you find
              the right property.
            </p>

          </div>

          <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
            <SlidersHorizontal size={17} />
            {filteredAgents.length} agents found
          </div>

        </div>

        {/* AGENT GRID */}
        {filteredAgents.length > 0 ? (
          <div className="mt-8 grid w-full grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">

            {filteredAgents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
              />
            ))}

          </div>
        ) : (
          <div className="mt-8 flex min-h-[350px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 text-center">

            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FBF7E8]">
              <Search
                size={23}
                className="text-[#C9A227]"
              />
            </div>

            <h3 className="mt-4 text-lg font-bold text-[#034361]">
              No agents found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try changing your search or filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#034361] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#02354d]"
            >
              Clear All Filters
            </button>

          </div>
        )}

      </section>

      {/* WHY HOMEBAZE AGENTS */}
      <section className="w-full border-y border-gray-200 bg-white">
        <div className="w-full px-6 py-12 sm:px-8 lg:px-12 lg:py-16">

          <div className="mx-auto max-w-2xl text-center">

            <span className="text-sm font-bold text-[#A88416]">
              Why HomeBaze?
            </span>

            <h2 className="mt-2 text-2xl font-extrabold text-[#034361] sm:text-3xl">
              More confidence. Better property decisions.
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              We make it easier to connect with professionals who
              can actually help you navigate the property market.
            </p>

          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            <TrustFeature
              icon={<ShieldCheck size={23} />}
              title="Verified professionals"
              description="Connect with agents whose profiles and credentials have been reviewed by HomeBaze."
            />

            <TrustFeature
              icon={<MapPin size={23} />}
              title="Local expertise"
              description="Find agents who understand the neighborhoods and markets you're interested in."
            />

            <TrustFeature
              icon={<MessageCircle size={23} />}
              title="Direct communication"
              description="Contact agents directly to ask questions, arrange inspections and discuss properties."
            />

          </div>

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="w-full px-6 py-12 sm:px-8 lg:px-12 lg:py-16">

        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">

          <div>

            <span className="text-sm font-bold text-[#A88416]">
              Simple process
            </span>

            <h2 className="mt-2 text-2xl font-extrabold text-[#034361] sm:text-3xl">
              Find an agent in three simple steps
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-7 text-gray-500">
              Whether you're buying your first home, renting an
              apartment or looking for an investment, HomeBaze
              makes it easy to find the right professional.
            </p>

            <div className="mt-8 space-y-6">

              <Step
                number="01"
                title="Search"
                description="Search agents by name, location or area of expertise."
              />

              <Step
                number="02"
                title="Compare"
                description="Review their experience, ratings, listings and specialties."
              />

              <Step
                number="03"
                title="Connect"
                description="View their profile and contact them directly."
              />

            </div>

          </div>

          <div className="rounded-3xl bg-[#034361] p-7 sm:p-10">

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C9A227] text-[#034361]">
              <Award size={28} />
            </div>

            <h3 className="mt-6 text-2xl font-extrabold text-white">
              Looking for someone who knows your market?
            </h3>

            <p className="mt-4 text-sm leading-7 text-white/75">
              A good agent can save you time, help you understand
              pricing and guide you through the entire property
              process.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4">

              <div className="rounded-2xl bg-white/10 p-5">
                <p className="text-2xl font-extrabold text-white">
                  500+
                </p>

                <p className="mt-1 text-xs text-white/65">
                  Verified agents
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 p-5">
                <p className="text-2xl font-extrabold text-white">
                  15+
                </p>

                <p className="mt-1 text-xs text-white/65">
                  Cities covered
                </p>
              </div>

            </div>

          </div>

        </div>

      </section>

      {/* AGENT CTA */}
      <section className="w-full border-t border-gray-200 bg-[#FBF7E8]">
        <div className="w-full px-6 py-10 sm:px-8 lg:px-12 lg:py-14">

          <div className="flex w-full flex-col gap-6 rounded-3xl bg-white p-7 shadow-sm md:flex-row md:items-center md:justify-between md:p-10">

            <div className="max-w-xl">

              <div className="flex items-center gap-2 text-sm font-bold text-[#A88416]">
                <Building2 size={18} />
                For real estate professionals
              </div>

              <h2 className="mt-3 text-2xl font-extrabold text-[#034361]">
                Are you a real estate agent?
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Create your HomeBaze profile, showcase your listings
                and connect with serious property seekers.
              </p>

            </div>

            <Link
              href="/become-agent"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#034361] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#02354d]"
            >
              Become an Agent
            </Link>

          </div>

        </div>
      </section>

    </main>
  );
}


/* =========================
   AGENT CARD
========================= */

function AgentCard({ agent }) {
  return (
    <div className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#C9A227]/50 hover:shadow-xl">

      {/* TOP */}
      <div className="relative bg-[#F3F6F8] px-4 pb-5 pt-5 sm:px-6 sm:pt-6">

        {agent.featured && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#034361] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-[#E5C75A] sm:right-5 sm:top-5 sm:px-3 sm:text-[10px]">
            <Sparkles size={10} />
            Featured
          </span>
        )}

        <div className="flex items-center gap-3 sm:gap-4">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#034361] text-sm font-bold text-white ring-4 ring-white sm:h-16 sm:w-16 sm:text-lg">
            {agent.initials}
          </div>

          <div className="min-w-0">

            <div className="flex items-center gap-1">

              <h3 className="truncate text-sm font-bold text-[#034361] sm:text-base">
                {agent.name}
              </h3>

              {agent.verified && (
                <ShieldCheck
                  size={15}
                  className="shrink-0 text-[#C9A227] sm:h-[17px] sm:w-[17px]"
                  fill="currentColor"
                  strokeWidth={2}
                />
              )}

            </div>

            <p className="mt-1 truncate text-[10px] text-gray-500 sm:text-xs">
              {agent.agency}
            </p>

          </div>

        </div>

      </div>

      {/* BODY */}
      <div className="p-4 sm:p-6">

        <div className="flex items-start gap-1.5 text-[10px] text-gray-500 sm:text-xs">
          <MapPin
            size={13}
            className="mt-0.5 shrink-0 text-[#C9A227] sm:h-[15px] sm:w-[15px]"
          />

          <span className="line-clamp-1">
            {agent.location}
          </span>
        </div>

        <p className="mt-3 min-h-[42px] line-clamp-3 text-[11px] leading-5 text-gray-500 sm:mt-4 sm:min-h-[48px] sm:text-sm sm:leading-6">
          {agent.description}
        </p>

        {/* STATS */}
        <div className="mt-4 grid grid-cols-3 divide-x rounded-xl bg-gray-50 py-2.5 sm:mt-5 sm:py-3">

          <div className="text-center">

            <p className="text-xs font-bold text-[#034361] sm:text-sm">
              {agent.experience}+
            </p>

            <p className="mt-1 text-[9px] text-gray-400 sm:text-[10px]">
              Years
            </p>

          </div>

          <div className="text-center">

            <p className="text-xs font-bold text-[#034361] sm:text-sm">
              {agent.listings}
            </p>

            <p className="mt-1 text-[9px] text-gray-400 sm:text-[10px]">
              Listings
            </p>

          </div>

          <div className="text-center">

            <div className="flex items-center justify-center gap-1">

              <Star
                size={11}
                className="fill-[#C9A227] text-[#C9A227] sm:h-[13px] sm:w-[13px]"
              />

              <p className="text-xs font-bold text-[#034361] sm:text-sm">
                {agent.rating}
              </p>

            </div>

            <p className="mt-1 text-[9px] text-gray-400 sm:text-[10px]">
              {agent.reviews} reviews
            </p>

          </div>

        </div>

        {/* SPECIALTY */}
        <div className="mt-3 sm:mt-4">

          <span className="inline-flex max-w-full truncate rounded-full bg-[#FBF7E8] px-2.5 py-1 text-[10px] font-bold text-[#A88416] sm:px-3 sm:py-1.5 sm:text-xs">
            {agent.specialty}
          </span>

        </div>

        {/* ACTIONS */}
        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2 sm:mt-5">

          <Link
            href={`/agents/${agent.id}`}
            className="flex items-center justify-center rounded-xl bg-[#034361] px-3 py-2.5 text-[10px] font-bold text-white transition hover:bg-[#02354d] sm:px-4 sm:py-3 sm:text-xs"
          >
            View Profile
          </Link>

          <button
            type="button"
            aria-label={`Contact ${agent.name}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-[#034361] transition hover:border-[#C9A227] hover:bg-[#FBF7E8] hover:text-[#A88416] sm:h-11 sm:w-11"
          >
            <MessageCircle size={17} />
          </button>

        </div>

      </div>

    </div>
  );
}


/* =========================
   TRUST FEATURE
========================= */

function TrustFeature({
  icon,
  title,
  description,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-[#F8FAFB] p-6 transition hover:border-[#C9A227]/40 hover:shadow-sm">

      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBF7E8] text-[#C9A227]">
        {icon}
      </div>

      <h3 className="mt-5 text-base font-bold text-[#034361]">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-gray-500">
        {description}
      </p>

    </div>
  );
}


/* =========================
   PROCESS STEP
========================= */

function Step({
  number,
  title,
  description,
}) {
  return (
    <div className="flex gap-4">

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FBF7E8] text-xs font-extrabold text-[#A88416]">
        {number}
      </div>

      <div>

        <h3 className="text-sm font-bold text-[#034361]">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-6 text-gray-500">
          {description}
        </p>

      </div>

    </div>
  );
}

