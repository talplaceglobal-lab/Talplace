
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  House,
  KeyRound,
  CreditCard,
  UserRound,
  ShieldCheck,
  ChevronRight,
  CircleHelp,
  MessageCircle,
} from "lucide-react";

import { getHelpCategory, helpCategories } from "@/lib/help-center-data";

const iconMap = {
  BookOpen,
  House,
  KeyRound,
  CreditCard,
  UserRound,
  ShieldCheck,
};

export function generateStaticParams() {
  return helpCategories.map((category) => ({
    category: category.slug,
  }));
}

export async function generateMetadata({ params }) {
  const { category: slug } = await params;
  const category = getHelpCategory(slug);

  if (!category) {
    return {
      title: "Help Topic Not Found",
      description: "This help topic could not be found on TalPlace.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${category.title} | Help Center`;
  const description = category.description || "Find answers and guidance in the TalPlace Help Center.";

  return {
    title,
    description,
    openGraph: { type: "website", title, description },
    twitter: { card: "summary", title, description },
  };
}

export default async function HelpCategoryPage({ params }) {
  const { category: slug } = await params;
  const category = getHelpCategory(slug);

  if (!category) notFound();

  const Icon = iconMap[category.icon] || CircleHelp;

  return (
    <main className="min-h-screen bg-[#F7F8FA] text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
      {/* Header */}
      <section className="bg-[#111827] text-white dark:bg-gray-900">
        <div className="mx-auto px-5 py-12 sm:px-8 sm:py-16 lg:px-23 lg:py-20">
          <Link
            href="/help-center"
            className="inline-flex items-center gap-2 text-base font-semibold text-gray-300 transition hover:text-[#D6B347]"
          >
            <ArrowLeft size={20} />
            Back to Help Center
          </Link>

          <div className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#C9A227]/15 text-[#D6B347] sm:h-24 sm:w-24">
              <Icon size={42} strokeWidth={1.7} />
            </div>

            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#D6B347] sm:text-base">
                TALPLACE HELP CENTER
              </p>

              <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
                {category.title}
              </h1>

              <p className="mt-4 max-w-3xl text-lg leading-8 text-gray-300 sm:text-xl sm:leading-9">
                {category.description}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 text-base text-gray-300">
            <span className="rounded-full border border-white/15 px-4 py-2">
              {category.articles.length} helpful articles
            </span>

            <span className="rounded-full border border-white/15 px-4 py-2">
              Guides and answers
            </span>
          </div>
        </div>
      </section>

      {/* Breadcrumb */}
      <div className="mx-auto max-w-7xl px-5 pt-8 sm:px-8 lg:px-12">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-base text-gray-500 dark:text-gray-400"
        >
          <Link
            href="/help-center"
            className="transition hover:text-[#96730F] dark:hover:text-[#E7C85A]"
          >
            Help Center
          </Link>

          <ChevronRight size={18} />

          <span className="font-semibold text-[#111827] dark:text-gray-100">
            {category.title}
          </span>
        </nav>
      </div>

      {/* Articles */}
      <section className="mx-auto px-5 py-10 sm:px-8 sm:py-14 lg:px-23 lg:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="mb-7">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#96730F] sm:text-base dark:text-[#E7C85A]">
                BROWSE THIS TOPIC
              </p>

              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Articles and guides
              </h2>

              <p className="mt-3 text-lg leading-8 text-gray-600 dark:text-gray-400">
                Select an article to read practical steps and useful
                information.
              </p>
            </div>

            <div className="space-y-4">
              {category.articles.map((article, index) => (
                <Link
                  key={article.slug}
                  href={`/help-center/articles/${article.slug}`}
                  className="group flex gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#C9A227]/60 hover:shadow-md sm:p-7 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-[#C9A227]/60"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F8F1D9] text-lg font-extrabold text-[#96730F] sm:h-14 sm:w-14 dark:bg-[#C9A227]/15 dark:text-[#E7C85A]">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl font-bold leading-snug transition group-hover:text-[#96730F] sm:text-2xl dark:group-hover:text-[#E7C85A]">
                      {article.title}
                    </h3>

                    <p className="mt-3 text-base leading-7 text-gray-600 sm:text-lg sm:leading-8 dark:text-gray-400">
                      {article.description}
                    </p>

                    <span className="mt-4 inline-flex items-center gap-2 text-base font-bold text-[#96730F] dark:text-[#E7C85A]">
                      Read article
                      <ArrowRight
                        size={19}
                        className="transition group-hover:translate-x-1"
                      />
                    </span>
                  </div>

                  <ArrowUpRight
                    size={22}
                    className="hidden shrink-0 text-gray-400 transition group-hover:text-[#C9A227] sm:block"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-8">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 dark:border-gray-800 dark:bg-gray-900">
              <h3 className="text-2xl font-bold">
                Explore other topics
              </h3>

              <div className="mt-5 space-y-2">
                {helpCategories
                  .filter((item) => item.slug !== category.slug)
                  .map((item) => {
                    const CategoryIcon = iconMap[item.icon] || CircleHelp;

                    return (
                      <Link
                        key={item.slug}
                        href={`/help-center/${item.slug}`}
                        className="flex min-h-[54px] items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-gray-700 transition hover:bg-[#F8F1D9] hover:text-[#795D0B] dark:text-gray-300 dark:hover:bg-[#C9A227]/15 dark:hover:text-[#E7C85A]"
                      >
                        <CategoryIcon
                          size={21}
                          className="shrink-0"
                        />

                        <span className="flex-1">{item.title}</span>

                        <ChevronRight size={19} />
                      </Link>
                    );
                  })}
              </div>
            </div>

            {/* Contact support */}
            <div className="rounded-2xl bg-[#111827] p-7 text-white sm:p-8 dark:bg-gray-900 dark:ring-1 dark:ring-gray-800">
              <MessageCircle
                size={32}
                className="text-[#D6B347]"
              />

              <h3 className="mt-5 text-2xl font-bold">
                Need more help?
              </h3>

              <p className="mt-3 text-base leading-8 text-gray-300">
                If these guides do not answer your question, contact
                the TALPLACE team for assistance.
              </p>

              <Link
                href="/contact"
                className="mt-6 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-base font-bold text-[#111827] transition hover:bg-[#E0BD4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0BD4E] focus-visible:ring-offset-2"
              >
                Contact support
                <ArrowRight size={19} />
              </Link>
            </div>

            {/* Property reminder */}
            <div className="rounded-2xl border border-[#C9A227]/30 bg-[#F8F5EB] p-6 dark:border-[#C9A227]/20 dark:bg-gray-900">
              <ShieldCheck
                size={30}
                className="text-[#96730F] dark:text-[#E7C85A]"
              />

              <p className="mt-4 text-lg font-bold">
                Make informed decisions
              </p>

              <p className="mt-2 text-base leading-7 text-gray-700 dark:text-gray-300">
                Always confirm important property details before
                making financial or contractual commitments.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="border-t border-gray-200 bg-white transition-colors dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Still looking for an answer?
            </h2>

            <p className="mt-3 text-lg text-gray-600 dark:text-gray-400">
              Browse all our resources in one place.
            </p>
          </div>

          <Link
            href="/help-center"
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-gray-300 px-6 py-3 text-base font-bold transition hover:border-[#C9A227] hover:text-[#96730F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] dark:border-gray-700 dark:text-gray-200 dark:hover:border-[#C9A227] dark:hover:text-[#E7C85A]"
          >
            View all topics
            <ArrowRight size={19} />
          </Link>
        </div>
      </section>
    </main>
  );
}


