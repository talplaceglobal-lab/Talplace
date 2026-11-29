
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Clock3,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

import {
  getHelpArticle,
  helpCategories,
} from "@/lib/help-center-data";

export function generateStaticParams() {
  return helpCategories.flatMap((category) =>
    category.articles.map((article) => ({
      slug: article.slug,
    }))
  );
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = getHelpArticle(slug);

  if (!article) {
    return {
      title: "Article Not Found",
      description: "This help article could not be found on TalPlace.",
      robots: { index: false, follow: false },
    };
  }

  const title = `${article.title} | Help Center`;
  const description = article.description || "Read helpful property and platform guidance in the TalPlace Help Center.";

  return {
    title,
    description,
    openGraph: { type: "article", title, description },
    twitter: { card: "summary", title, description },
  };
}

export default async function HelpArticlePage({ params }) {
  const { slug } = await params;
  const article = getHelpArticle(slug);

  if (!article) notFound();

  const relatedArticles = article.category.articles
    .filter((item) => item.slug !== article.slug)
    .slice(0, 3);

  return (
    <main className="min-h-screen bg-[#F7F8FA] text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
      {/* Header */}
      <section className="bg-[#111827] text-white dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
          <Link
            href={`/help-center/${article.category.slug}`}
            className="inline-flex items-center gap-2 text-base font-semibold text-gray-300 transition hover:text-[#D6B347]"
          >
            <ArrowLeft size={20} />
            Back to {article.category.title}
          </Link>

          <div className="mt-8 max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C9A227]/40 bg-white/[0.06] px-4 py-2 text-sm font-bold text-[#D6B347] sm:text-base">
              <BookOpen size={19} />
              HELP ARTICLE
            </div>

            <h1 className="mt-6 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              {article.title}
            </h1>

            <p className="mt-5 text-lg leading-8 text-gray-300 sm:text-xl sm:leading-9">
              {article.description}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4 text-base text-gray-300">
              <span className="inline-flex items-center gap-2">
                <Clock3 size={19} className="text-[#D6B347]" />
                Help guide
              </span>

              <span className="h-1 w-1 rounded-full bg-gray-500" />

              <span>{article.category.title}</span>
            </div>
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

          <Link
            href={`/help-center/${article.category.slug}`}
            className="transition hover:text-[#96730F] dark:hover:text-[#E7C85A]"
          >
            {article.category.title}
          </Link>

          <ChevronRight size={18} />

          <span className="font-semibold text-[#111827] dark:text-gray-100">
            {article.title}
          </span>
        </nav>
      </div>

      {/* Article content */}
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors sm:p-10 lg:p-12 dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-100 pb-7 dark:border-gray-800">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#96730F] sm:text-base dark:text-[#E7C85A]">
                STEP-BY-STEP GUIDE
              </p>

              <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">
                About this guide
              </h2>

              <p className="mt-4 text-lg leading-8 text-gray-600 sm:text-xl sm:leading-9 dark:text-gray-400">
                {article.description} Follow the guidance below and
                review any details that apply to your situation.
              </p>
            </div>

            <div className="mt-8 space-y-9">
              {article.content.map((section, index) => (
                <section
                  key={section.heading}
                  className="relative"
                >
                  <div className="flex items-start gap-4 sm:gap-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F8F1D9] text-base font-extrabold text-[#96730F] sm:h-12 sm:w-12 dark:bg-[#C9A227]/15 dark:text-[#E7C85A]">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-xl font-bold leading-snug sm:text-2xl">
                        {section.heading}
                      </h3>

                      <p className="mt-3 text-lg leading-8 text-gray-600 sm:text-xl sm:leading-9 dark:text-gray-400">
                        {section.body}
                      </p>
                    </div>
                  </div>
                </section>
              ))}
            </div>

            {/* Helpful reminder */}
            <div className="mt-10 rounded-2xl border border-[#C9A227]/30 bg-[#F8F5EB] p-6 sm:p-7 dark:border-[#C9A227]/20 dark:bg-gray-800">
              <div className="flex items-start gap-4">
                <ShieldCheck
                  size={29}
                  className="mt-1 shrink-0 text-[#96730F] dark:text-[#E7C85A]"
                />

                <div>
                  <h3 className="text-xl font-bold sm:text-2xl">
                    A helpful reminder
                  </h3>

                  <p className="mt-3 text-base leading-8 text-gray-700 sm:text-lg dark:text-gray-300">
                    Verify important information directly with the
                    relevant property provider. Review all applicable
                    documents and costs before making a financial or
                    contractual commitment.
                  </p>
                </div>
              </div>
            </div>

            {/* Helpful feedback */}
            <div className="mt-10 border-t border-gray-100 pt-8 dark:border-gray-800">
              <h3 className="text-xl font-bold sm:text-2xl">
                Still have questions about this topic?
              </h3>

              <p className="mt-3 text-lg leading-8 text-gray-600 dark:text-gray-400">
                Explore related guides or contact our team for
                further assistance.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/help-center/${article.category.slug}`}
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-gray-300 px-5 py-3 text-base font-bold transition hover:border-[#C9A227] hover:text-[#96730F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] dark:border-gray-700 dark:text-gray-200 dark:hover:border-[#C9A227] dark:hover:text-[#E7C85A]"
                >
                  <ArrowLeft size={18} />
                  More articles
                </Link>

                <Link
                  href="/contact"
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-base font-bold text-[#111827] transition hover:bg-[#E0BD4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] focus-visible:ring-offset-2"
                >
                  <MessageCircle size={19} />
                  Contact support
                </Link>
              </div>
            </div>
          </article>

          {/* Article sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-8">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 dark:border-gray-800 dark:bg-gray-900">
              <h2 className="text-2xl font-bold">
                Related articles
              </h2>

              <div className="mt-5 divide-y divide-gray-100 dark:divide-gray-800">
                {relatedArticles.length > 0 ? (
                  relatedArticles.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/help-center/articles/${item.slug}`}
                      className="group flex min-h-[65px] items-center justify-between gap-3 py-4 text-base font-medium leading-7 text-gray-700 transition hover:text-[#96730F] sm:text-lg dark:text-gray-300 dark:hover:text-[#E7C85A]"
                    >
                      <span>{item.title}</span>

                      <ChevronRight
                        size={20}
                        className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#C9A227]"
                      />
                    </Link>
                  ))
                ) : (
                  <p className="py-4 text-base leading-7 text-gray-600 dark:text-gray-400">
                    Browse the Help Center for more useful guides.
                  </p>
                )}
              </div>

              <Link
                href={`/help-center/${article.category.slug}`}
                className="mt-5 inline-flex items-center gap-2 text-base font-bold text-[#96730F] transition hover:gap-3 dark:text-[#E7C85A] dark:hover:text-[#F3D978]"
              >
                View all in this topic
                <ArrowRight size={19} />
              </Link>
            </div>

            {/* Contact support card */}
            <div className="rounded-2xl bg-[#111827] p-7 text-white sm:p-8 dark:bg-gray-900 dark:ring-1 dark:ring-gray-800">
              <CircleHelp
                size={33}
                className="text-[#D6B347]"
              />

              <h2 className="mt-5 text-2xl font-bold">
                Need a hand?
              </h2>

              <p className="mt-3 text-base leading-8 text-gray-300">
                Our contact page is the place to start if you need
                help with something these guides do not cover.
              </p>

              <Link
                href="/contact"
                className="mt-6 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-base font-bold text-[#111827] transition hover:bg-[#E0BD4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0BD4E] focus-visible:ring-offset-2"
              >
                Contact TALPLACE
                <ArrowRight size={19} />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}


