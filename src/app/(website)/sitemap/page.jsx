
import Link from "next/link";
import {
  House,
  Building2,
  CircleHelp,
  Scale,
  ArrowRight,
  Map,
  Mail,
} from "lucide-react";

const sitemapSections = [
  {
    title: "Main Pages",
    description: "Learn about TALPLACE and navigate our platform.",
    icon: House,
    links: [
      { label: "Home", href: "/", description: "Return to the homepage." },
      {
        label: "About Us",
        href: "/about",
        description: "Learn more about TALPLACE.",
      },
      {
        label: "Contact Us",
        href: "/contact",
        description: "Get in touch with our team.",
      },
    ],
  },
  {
    title: "Properties",
    description: "Discover property opportunities on TALPLACE.",
    icon: Building2,
    links: [
      {
        label: "Explore Properties",
        href: "/verified-properties",
        description: "Browse available property listings.",
      },
    ],
  },
  {
    title: "Help & Support",
    description: "Find answers and guidance for your property journey.",
    icon: CircleHelp,
    links: [
      {
        label: "Help Center",
        href: "/help-center",
        description: "Browse all help topics and articles.",
      },
      {
        label: "Safety Tips",
        href: "/help-center#safety-trust",
        description: "Learn how to approach property transactions safely.",
      },
      {
        label: "How It Works",
        href: "/help-center/articles/how-talplace-works",
        description: "Understand how TALPLACE works.",
      },
    ],
  },
  {
    title: "Legal & Privacy",
    description: "Understand our policies and your responsibilities.",
    icon: Scale,
    links: [
      {
        label: "Terms of Use",
        href: "/terms",
        description: "Review the terms governing use of our platform.",
      },
      {
        label: "Privacy Policy",
        href: "/privacy",
        description: "Learn how personal information is handled.",
      },
    ],
  },
];

export default function SitemapPage() {
  return (
    <main className="min-h-screen bg-[#F7F8FA] text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
      {/* Hero */}
      <section className="bg-[#111827] text-white dark:bg-gray-900">
        <div className="mx-auto px-5 py-16 sm:px-8 sm:py-20 lg:px-23">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-[#C9A227]/40 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-[#E3C66B]">
              <Map size={20} />
              TALPLACE DIRECTORY
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Explore Our
              <span className="mt-2 block text-[#D6B347]">
                Sitemap
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-gray-300 sm:text-xl">
              Everything you need to navigate TALPLACE, from
              discovering properties to finding help and reviewing
              our policies.
            </p>

            <Link
              href="/"
              className="mt-8 inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#C9A227] px-6 py-3 font-bold text-[#111827] transition hover:bg-[#E0BD4E] dark:hover:bg-[#E7C85A]"
            >
              Back to Home
              <ArrowRight size={19} />
            </Link>
          </div>
        </div>
      </section>

      {/* Sitemap Content */}
      <section className="mx-auto px-5 py-14 sm:px-8 sm:py-16 lg:px-23 lg:py-20">
        <div className="mb-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#A88416] dark:text-[#E7C85A]">
            WEBSITE DIRECTORY
          </p>

          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-4xl">
            Find your way around
          </h2>

          <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600 dark:text-gray-300">
            Browse our pages by category and go directly to the
            information you need.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {sitemapSections.map((section) => {
            const Icon = section.icon;

            return (
              <article
                key={section.title}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors duration-300 hover:border-[#C9A227]/60 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-[#C9A227]/60 sm:p-8"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F8F1D9] text-[#96730F] dark:bg-gray-800 dark:text-[#E7C85A]">
                    <Icon size={27} />
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">
                      {section.title}
                    </h3>

                    <p className="mt-2 text-base leading-7 text-gray-600 dark:text-gray-300">
                      {section.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6 divide-y divide-gray-100 dark:divide-gray-800">
                  {section.links.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="group flex items-center justify-between gap-4 py-4"
                    >
                      <div>
                        <span className="font-semibold text-gray-800 transition group-hover:text-[#85660D] dark:text-gray-200 dark:group-hover:text-[#E7C85A]">
                          {link.label}
                        </span>

                        <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                          {link.description}
                        </p>
                      </div>

                      <ArrowRight
                        size={19}
                        className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#C9A227] dark:text-gray-500 dark:group-hover:text-[#E7C85A]"
                      />
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        {/* Contact CTA */}
        <div className="mt-10 overflow-hidden rounded-2xl bg-[#111827] p-7 text-white dark:bg-gray-900 dark:ring-1 dark:ring-gray-800 sm:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/20 text-[#D6B347]">
                <Mail size={25} />
              </div>

              <div>
                <h3 className="text-xl font-bold sm:text-2xl">
                  Need help finding something?
                </h3>

                <p className="mt-2 max-w-xl leading-7 text-gray-300">
                  Visit our Help Center or contact our team for
                  assistance navigating TALPLACE.
                </p>
              </div>
            </div>

            <Link
              href="/contact"
              className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-6 py-3 font-bold text-[#111827] transition hover:bg-[#E0BD4E] dark:hover:bg-[#E7C85A]"
            >
              Contact Us
              <ArrowRight size={19} />
            </Link>
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          TALPLACE — helping you navigate your property journey.
        </p>
      </section>
    </main>
  );
}

