"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  HeartHandshake,
  Search,
  Users,
  Lightbulb,
  MapPin,
  CheckCircle2,
  Send,
  Globe,
  Handshake,
} from "lucide-react";

const filters = ["All Opportunities", "Jobs", "Internships"];

const programIcons = {
  GraduationCap,
  HeartHandshake,
  Handshake,
  Lightbulb,
};

function getProgramIcon(iconName) {
  return programIcons[iconName] || Lightbulb;
}

function SectionLabel({ children }) {
  return (
    <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[#A88416] dark:text-[#D6B347]">
      {children}
    </p>
  );
}

function SectionHeading({
  label,
  title,
  description,
  centered = false,
}) {
  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      <SectionLabel>{label}</SectionLabel>

      <h2 className="text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-gray-100 sm:text-4xl">
        {title}
      </h2>

      {description && (
        <p className="mt-4 text-base leading-7 text-gray-600 dark:text-gray-300 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  );
}

function OpportunityCard({ opportunity, onViewDetails }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-[#C9A227]/40 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-[#C9A227]/60 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:text-[#D6B347]">
          {opportunity.category === "Internships" ? (
            <GraduationCap size={24} />
          ) : (
            <BriefcaseBusiness size={23} />
          )}
        </div>

        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          {opportunity.type}
        </span>
      </div>

      <p className="mt-5 text-xs font-bold uppercase tracking-wider text-[#A88416] dark:text-[#D6B347]">
        {opportunity.department}
      </p>

      <h3 className="mt-2 text-xl font-bold text-gray-900 dark:text-gray-100">
        {opportunity.title}
      </h3>

      <p className="mt-3 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <MapPin size={15} />
        {opportunity.location}
      </p>

      <p className="mt-4 flex-1 text-sm leading-7 text-gray-600 dark:text-gray-300">
        {opportunity.description}
      </p>

      <button
        type="button"
        onClick={() => onViewDetails(opportunity)}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-5 py-3 text-sm font-bold text-gray-800 transition hover:border-[#C9A227] hover:bg-[#C9A227]/5 hover:text-[#A88416] dark:border-gray-700 dark:text-gray-200 dark:hover:border-[#C9A227] dark:hover:text-[#D6B347]"
      >
        View opportunity
        <ArrowRight size={16} />
      </button>
    </article>
  );
}

export default function CareersPage() {
  const [activeFilter, setActiveFilter] = useState("All Opportunities");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);

  const [opportunities, setOpportunities] = useState([]);
  const [otherPrograms, setOtherPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const applicationEmail = "careers@talplace.com";

  const makeMailto = (subject) =>
    `mailto:${applicationEmail}?subject=${encodeURIComponent(subject || "")}`;

  useEffect(() => {
    const controller = new AbortController();

    async function loadCareers() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/careers", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load careers information."
          );
        }

        setOpportunities(
          Array.isArray(data.opportunities) ? data.opportunities : []
        );

        setOtherPrograms(
          Array.isArray(data.programs) ? data.programs : []
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Careers API error:", err);
          setError(
            "We couldn't load opportunities right now. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCareers();

    return () => controller.abort();
  }, []);

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opportunity) => {
      const matchesFilter =
        activeFilter === "All Opportunities" ||
        opportunity.category === activeFilter;

      const query = searchTerm.trim().toLowerCase();

      const requirements = Array.isArray(opportunity.requirements)
        ? opportunity.requirements
        : [];

      const searchableText = [
        opportunity.title,
        opportunity.category,
        opportunity.department,
        opportunity.type,
        opportunity.location,
        opportunity.description,
        ...requirements,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [opportunities, activeFilter, searchTerm]);

  return (
    <main className="overflow-hidden bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      {/* HERO */}
      <section className="relative isolate bg-[#111827]">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/house.png"
            alt="TALPLACE careers"
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-25"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#111827] via-[#111827]/90 to-[#111827]/55" />
        </div>

        <div className="mx-auto grid min-h-[470px] max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-12 lg:py-24">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white">
              <Users size={16} className="text-[#D6B347]" />
              Grow with TALPLACE
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Build Your Future.
              <span className="block text-[#D6B347]">
                Make an Impact.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-gray-300 sm:text-lg">
              Your next opportunity could start here. Discover careers,
              internships, scholarships, and other ways to learn, contribute,
              and grow with TALPLACE.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#opportunities"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#AD871C]"
              >
                Explore Opportunities
                <ArrowRight size={17} />
              </a>

              <a
                href="#programs"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Discover Our Programs
              </a>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative ml-auto h-[330px] w-full max-w-[460px] overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
              <Image
                src="/house.png"
                alt="TALPLACE opportunities"
                fill
                sizes="460px"
                className="object-cover"
              />
            </div>

            <div className="absolute -bottom-6 -left-4 max-w-[260px] rounded-xl bg-white p-5 shadow-xl dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#C9A227]/15 text-[#A88416] dark:text-[#D6B347]">
                  <GraduationCap size={24} />
                </div>

                <div>
                  <p className="font-bold text-gray-900 dark:text-gray-100">
                    Room to grow
                  </p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Learn, contribute, and build.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHY TALPLACE */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <SectionHeading
          label="Why TALPLACE"
          title="More Than a Job. A Chance to Grow."
          description="We want to build an environment where people can develop their skills, share ideas, collaborate with others, and contribute to a better property experience."
          centered
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Lightbulb,
              title: "Make an Impact",
              text: "Contribute ideas and work that help improve how people discover property opportunities.",
            },
            {
              icon: GraduationCap,
              title: "Keep Learning",
              text: "Build your knowledge, strengthen your skills, and explore new areas of professional growth.",
            },
            {
              icon: Users,
              title: "Work Together",
              text: "Collaborate with people who bring different skills, experiences, and perspectives.",
            },
            {
              icon: Globe,
              title: "Explore Possibilities",
              text: "Discover ways to contribute through careers, internships, programmes, and partnerships.",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-2xl border border-gray-100 bg-white p-6 transition hover:border-[#C9A227]/40 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-[#C9A227]/60"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:text-[#D6B347]">
                  <Icon size={23} />
                </div>

                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {item.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-300">
                  {item.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* JOBS AND INTERNSHIPS */}
      <section
        id="opportunities"
        className="scroll-mt-20 bg-gray-50 py-20 dark:bg-gray-900 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <SectionHeading
            label="Find Your Opportunity"
            title="Open Roles & Opportunities"
            description="Explore the opportunities listed below. Select a role to learn more about its responsibilities and how to apply."
          />

          <div className="mt-9 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  aria-pressed={activeFilter === filter}
                  className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                    activeFilter === filter
                      ? "bg-[#C9A227] text-white"
                      : "border border-gray-200 bg-white text-gray-600 hover:border-[#C9A227] hover:text-[#A88416] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300 dark:hover:text-[#D6B347]"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search roles or departments..."
                aria-label="Search opportunities"
                className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-2xl border border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-950"
                >
                  <div className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-gray-800" />
                  <div className="mt-6 h-4 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="mt-3 h-6 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="mt-4 h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="mt-6 h-11 w-full rounded-lg bg-gray-200 dark:bg-gray-800" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 rounded-2xl border border-red-200 bg-white px-6 py-12 text-center dark:border-red-900 dark:bg-gray-950">
              <p className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-[#C9A227] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#AD871C]"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredOpportunities.map((opportunity) => (
                  <OpportunityCard
                    key={opportunity.id}
                    opportunity={opportunity}
                    onViewDetails={setSelectedOpportunity}
                  />
                ))}
              </div>

              {filteredOpportunities.length === 0 && (
                <div className="mt-8 rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-950">
                  <Search
                    className="mx-auto text-gray-400 dark:text-gray-500"
                    size={30}
                  />

                  <h3 className="mt-4 text-lg font-bold text-gray-900 dark:text-gray-100">
                    No matching opportunities
                  </h3>

                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Try another search term or select a different category.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setActiveFilter("All Opportunities");
                    }}
                    className="mt-5 font-semibold text-[#A88416] hover:underline dark:text-[#D6B347]"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </>
          )}

          <p className="mt-6 text-sm leading-6 text-gray-500 dark:text-gray-400">
            Please confirm that each role is currently open before publishing
            it as an active vacancy.
          </p>
        </div>
      </section>

      {/* OPPORTUNITY DETAILS MODAL */}
      {selectedOpportunity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onClick={() => setSelectedOpportunity(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="opportunity-title"
            className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-gray-900 shadow-2xl dark:bg-gray-900 dark:text-gray-100 sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-[#A88416] dark:text-[#D6B347]">
                  {selectedOpportunity.department}
                </p>

                <h2
                  id="opportunity-title"
                  className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-100 sm:text-3xl"
                >
                  {selectedOpportunity.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                aria-label="Close opportunity details"
                className="rounded-lg p-2 text-2xl leading-none text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-2">
                <BriefcaseBusiness size={16} />
                {selectedOpportunity.type}
              </span>

              <span className="inline-flex items-center gap-2">
                <MapPin size={16} />
                {selectedOpportunity.location}
              </span>
            </div>

            <div className="mt-7">
              <h3 className="font-bold text-gray-900 dark:text-gray-100">
                About this opportunity
              </h3>

              <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                {selectedOpportunity.description}
              </p>
            </div>

            <div className="mt-6">
              <h3 className="font-bold text-gray-900 dark:text-gray-100">
                What we are looking for
              </h3>

              <ul className="mt-3 space-y-3">
                {(Array.isArray(selectedOpportunity.requirements)
                  ? selectedOpportunity.requirements
                  : []
                ).map((requirement, index) => (
                  <li
                    key={`${requirement}-${index}`}
                    className="flex items-start gap-3 text-sm leading-6 text-gray-600 dark:text-gray-300"
                  >
                    <CheckCircle2
                      size={18}
                      className="mt-0.5 shrink-0 text-[#A88416] dark:text-[#D6B347]"
                    />
                    {requirement}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={makeMailto(selectedOpportunity.emailSubject)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-5 py-3 font-bold text-white transition hover:bg-[#AD871C]"
              >
                Apply by Email
                <Send size={16} />
              </a>

              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                className="rounded-lg border border-gray-200 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCHOLARSHIPS AND OTHER PROGRAMS */}
      <section
        id="programs"
        className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8 lg:px-12 lg:py-24"
      >
        <SectionHeading
          label="More Ways to Get Involved"
          title="Opportunities Beyond Employment"
          description="There are different ways to learn, contribute, collaborate, and connect with TALPLACE beyond a full-time role."
          centered
        />

        {loading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-2xl border border-gray-100 p-8 dark:border-gray-800"
              >
                <div className="h-14 w-14 rounded-xl bg-gray-200 dark:bg-gray-800" />
                <div className="mt-6 h-6 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="mt-4 h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
                <div className="mt-2 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
            Programmes are temporarily unavailable.
          </p>
        ) : otherPrograms.length === 0 ? (
          <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
            No programmes are currently available. Please check back later.
          </p>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {otherPrograms.map((program) => {
              const Icon = getProgramIcon(program.icon);

              return (
                <article
                  key={program.id}
                  className="flex flex-col rounded-2xl border border-gray-100 bg-white p-7 transition duration-300 hover:border-[#C9A227]/40 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-[#C9A227]/60 sm:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:text-[#D6B347]">
                      <Icon size={27} />
                    </div>

                    <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {program.tag}
                    </span>
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-gray-900 dark:text-gray-100">
                    {program.title}
                  </h3>

                  <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">
                    {program.description}
                  </p>

                  <p className="mt-3 text-sm leading-6 text-gray-500 dark:text-gray-400">
                    {program.details}
                  </p>

                  <a
                    href={makeMailto(program.subject)}
                    className="mt-6 inline-flex items-center gap-2 self-start font-bold text-[#A88416] transition hover:gap-3 dark:text-[#D6B347]"
                  >
                    {program.action}
                    <ArrowRight size={17} />
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* FINAL CTA */}
      <section className="px-5 pb-20 sm:px-8 lg:px-12 lg:pb-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#F8F5EB] px-6 py-12 dark:bg-gray-900 sm:px-12 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <SectionLabel>Let's Connect</SectionLabel>

            <h2 className="text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-gray-100 sm:text-4xl lg:text-5xl">
              Your Next Opportunity Starts With a Conversation.
            </h2>

            <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-600 dark:text-gray-300">
              Have a skill to share, an idea to discuss, or a question about
              opportunities at TALPLACE? We would love to hear from you.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a
                href={makeMailto("Careers and Opportunities Enquiry")}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-3.5 font-bold text-white transition hover:bg-[#AD871C]"
              >
                Contact Our Team
                <ArrowRight size={17} />
              </a>

              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-3.5 font-semibold text-gray-800 transition hover:border-[#C9A227] hover:text-[#A88416] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200 dark:hover:text-[#D6B347]"
              >
                About TALPLACE
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}