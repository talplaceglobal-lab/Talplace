
"use client";
                  

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Search,
    House,
    Flag,
    KeyRound,
    CreditCard,
    ShieldCheck,
    UserRound,
    FileText,
    MessageCircle,
    ChevronRight,
    ArrowRight,
    CircleHelp,
    Building2,
    BookOpen,
    Menu,
    X,
} from "lucide-react";

import {
    helpCategories,
    popularArticleSlugs,
} from "@/lib/help-center-data";

const iconMap = {
    BookOpen,
    House,
    KeyRound,
    CreditCard,
    ShieldCheck,
    UserRound,
};

export default function HelpCenterPage() {
    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState("All topics");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // Search articles using their real shared data and slugs.
    const filteredCategories = useMemo(() => {
        const query = search.trim().toLowerCase();

        return helpCategories
            .filter(
                (category) =>
                    activeCategory === "All topics" ||
                    category.title === activeCategory
            )
            .map((category) => ({
                ...category,
                articles: category.articles.filter((article) => {
                    if (!query) return true;

                    const searchableText = [
                        article.title,
                        article.description,
                        category.title,
                        category.description,
                        ...(article.content || []).flatMap((section) => [
                            section.heading,
                            section.body,
                        ]),
                    ]
                        .join(" ")
                        .toLowerCase();

                    return searchableText.includes(query);
                }),
            }))
            .filter(
                (category) =>
                    !query || category.articles.length > 0
            );
    }, [search, activeCategory]);

    // Resolve popular article slugs to their real article objects.
    const popularArticles = useMemo(() => {
        return popularArticleSlugs
            .map((slug) => {
                for (const category of helpCategories) {
                    const article = category.articles.find(
                        (item) => item.slug === slug
                    );

                    if (article) return article;
                }

                return null;
            })
            .filter(Boolean);
    }, []);

    const totalArticles = filteredCategories.reduce(
        (total, category) => total + category.articles.length,
        0
    );

    const handleSearch = () => {
        setActiveCategory("All topics");
        document
            .getElementById("help-topics")
            ?.scrollIntoView({ behavior: "smooth" });
    };

    const clearSearch = () => {
        setSearch("");
        setActiveCategory("All topics");
    };

    useEffect(() => {
        const scrollToTopic = () => {
            const hash = window.location.hash.slice(1);
            if (!hash) return;

            const topicMap = {
                "safety-trust": {
                    category: "Safety & Trust",
                },
                "how-talplace-works": {
                    category: "Getting Started",
                    article: "how-talplace-works",
                },
                "terms-of-use": {
                    category: "Getting Started",
                },
                "privacy-policy": {
                    category: "Safety & Trust",
                },
            };

            const topic = topicMap[hash];
            if (!topic) return;

            setSearch("");
            setActiveCategory(topic.category);

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const target = document.getElementById(
                        topic.article ||
                        topic.category.toLowerCase().replaceAll(" ", "-")
                    );

                    target?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                    });
                });
            });
        };

        scrollToTopic();
        window.addEventListener("hashchange", scrollToTopic);

        return () => {
            window.removeEventListener("hashchange", scrollToTopic);
        };
    }, []);

    return (
        <main className="min-h-screen bg-[#F7F8FA] text-[#111827] transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
            {/* HERO */}
            <section className="bg-[#111827] text-white dark:bg-gray-900">
                <div className="mx-auto max-w-[1500px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
                    <div className="mx-auto max-w-4xl text-center">
                        <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-[#C9A227]/40 bg-white/[0.06] px-5 py-3 text-base font-semibold text-[#E3C66B]">
                            <CircleHelp size={22} />
                            TALPLACE SUPPORT CENTRE
                        </div>

                        <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                            Building a more accessible
                            <span className="mt-2 block text-[#D6B347]">
                                property experience.
                            </span>
                        </h1>

                        <p className="mx-auto mt-7 max-w-3xl text-lg leading-8 text-gray-300 sm:text-xl sm:leading-9">
                            Find answers, explore helpful guides, and get the support
                            you need at every step of your property journey.
                        </p>

                        {/* SEARCH BAR */}
                        <div className="mx-auto mt-10 max-w-3xl">
                            <label htmlFor="help-search" className="sr-only">
                                Search the Help Center
                            </label>

                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    handleSearch();
                                }}
                                className="flex min-h-[72px] items-center gap-3 rounded-2xl border border-gray-200 bg-white p-2 pl-5 shadow-2xl transition-colors sm:min-h-[82px] sm:gap-4 sm:pl-7 dark:border-gray-700 dark:bg-gray-800"
                            >
                                <Search
                                    size={28}
                                    className="shrink-0 text-[#C9A227]"
                                />

                                <input
                                    id="help-search"
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setActiveCategory("All topics");
                                    }}
                                    placeholder="Search for answers, guides, and topics..."
                                    className="min-w-0 flex-1 bg-transparent py-3 text-base text-gray-900 outline-none placeholder:text-gray-400 sm:text-lg dark:text-gray-100 dark:placeholder:text-gray-500"
                                />

                                {search && (
                                    <button
                                        type="button"
                                        onClick={clearSearch}
                                        aria-label="Clear search"
                                        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                                    >
                                        <X size={20} />
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    className="hidden min-h-[56px] items-center gap-2 rounded-xl bg-[#C9A227] px-7 text-base font-bold text-[#111827] transition hover:bg-[#E0BD4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0BD4E] focus-visible:ring-offset-2 sm:inline-flex"
                                >
                                    Search
                                    <ArrowRight size={19} />
                                </button>
                            </form>

                            <p className="mt-4 text-base text-gray-400">
                                Popular searches: property listings, renting, account help
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* MAIN HELP DASHBOARD */}
            <section
                id="help-topics"
                className="mx-auto px-5 py-14 sm:px-8 sm:py-16 lg:px-12 lg:py-20"
            >
                <div className="mb-10 flex items-center justify-between gap-4">
                    <div>
                        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#A88416] sm:text-base dark:text-[#D6B347]">
                            HELP & RESOURCES
                        </p>

                        <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                            How can we help you?
                        </h2>

                        <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600 sm:text-xl dark:text-gray-400">
                            Browse our help topics or search for a specific answer.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label="Toggle help navigation"
                        aria-expanded={mobileMenuOpen}
                        className="rounded-xl border border-gray-200 bg-white p-3 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] lg:hidden dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
                    >
                        {mobileMenuOpen ? <X size={25} /> : <Menu size={25} />}
                    </button>
                </div>

                <div className="grid items-start gap-8 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
                    {/* LEFT SIDEBAR */}
                    <aside
                        className={`${mobileMenuOpen ? "block" : "hidden"
                            } rounded-2xl border border-gray-200 bg-white p-5 lg:sticky lg:top-8 lg:block dark:border-gray-800 dark:bg-gray-900`}
                    >
                        <h3 className="mb-5 px-3 text-sm font-bold uppercase tracking-[0.15em] text-gray-400">
                            HELP TOPICS
                        </h3>

                        <nav className="space-y-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveCategory("All topics");
                                    setMobileMenuOpen(false);
                                }}
                                className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-semibold transition ${activeCategory === "All topics"
                                        ? "bg-[#111827] text-white dark:bg-[#C9A227] dark:text-gray-950"
                                        : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                                    }`}
                            >
                                <Building2 size={21} />
                                All topics
                            </button>

                            {helpCategories.map((category) => {
                                const Icon = iconMap[category.icon] || BookOpen;
                                const active = activeCategory === category.title;

                                return (
                                    <button
                                        key={category.slug}
                                        type="button"
                                        onClick={() => {
                                            setActiveCategory(category.title);
                                            setMobileMenuOpen(false);
                                        }}
                                        className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-medium transition ${active
                                                ? "bg-[#F8F1D9] text-[#795D0B] dark:bg-[#C9A227]/15 dark:text-[#E7C85A]"
                                                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                                            }`}
                                    >
                                        <Icon size={21} />
                                        <span>{category.title}</span>
                                    </button>
                                );
                            })}
                        </nav>

                        <div className="mt-7 rounded-xl bg-[#F8F5EB] p-5 dark:bg-gray-800">
                            <MessageCircle size={28} className="text-[#A88416] dark:text-[#E7C85A]" />

                            <h4 className="mt-4 text-lg font-bold">
                                Need more help?
                            </h4>

                            <p className="mt-2 text-base leading-7 text-gray-600 dark:text-gray-300">
                                Our team is here to help with your questions.
                            </p>

                            <Link
                                href="/contact"
                                className="mt-4 inline-flex items-center gap-2 text-base font-bold text-[#85660D] transition hover:gap-3 hover:text-[#A88416] dark:text-[#E7C85A] dark:hover:text-[#F3D978]"
                            >
                                Contact support
                                <ArrowRight size={18} />
                            </Link>
                        </div>
                    </aside>

                    {/* MAIN TOPIC CONTENT */}
                    <div className="min-w-0">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-2xl font-bold sm:text-3xl">
                                    {search.trim()
                                        ? "Search results"
                                        : activeCategory === "All topics"
                                            ? "Explore help topics"
                                            : activeCategory}
                                </h3>

                                {search.trim() && (
                                    <p className="mt-2 text-base text-gray-500 dark:text-gray-400">
                                        Results for &quot;{search.trim()}&quot;
                                    </p>
                                )}
                            </div>

                            <span className="rounded-full bg-[#C9A227]/15 px-4 py-2 text-sm font-bold text-[#795D0B] dark:bg-[#C9A227]/20 dark:text-[#E7C85A]">
                                {totalArticles}{" "}
                                {totalArticles === 1 ? "article" : "articles"}
                            </span>
                        </div>

                        {filteredCategories.length === 0 ? (
                            <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center dark:border-gray-800 dark:bg-gray-900">
                                <Search
                                    size={40}
                                    className="mx-auto text-[#C9A227]"
                                />

                                <h4 className="mt-5 text-2xl font-bold">
                                    No matching articles
                                </h4>

                                <p className="mt-3 text-lg leading-8 text-gray-600 dark:text-gray-400">
                                    Try a different search term or browse all help topics.
                                </p>

                                <button
                                    type="button"
                                    onClick={clearSearch}
                                    className="mt-6 rounded-xl bg-[#111827] px-6 py-3 text-base font-bold text-white transition hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A227] focus-visible:ring-offset-2 dark:bg-[#C9A227] dark:text-gray-950 dark:hover:bg-[#E0BD4E]"
                                >
                                    View all topics
                                </button>

                                <div className="mt-5">
                                    <Link
                                        href="/contact"
                                        className="inline-flex items-center gap-2 font-bold text-[#85660D] hover:underline dark:text-[#E7C85A]"
                                    >
                                        Contact support
                                        <ArrowRight size={18} />
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {filteredCategories.map((category) => {
                                    const Icon = iconMap[category.icon] || BookOpen;

                                    return (
                                        <article
                                            key={category.slug}
                                            id={category.slug}
                                            className="scroll-mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-[#C9A227]/60 hover:shadow-md sm:p-8 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-[#C9A227]/60"
                                        >
                                            <div className="flex items-start gap-5">
                                                <div className="flex h-14 w-14 shrink-0 hidden items-center justify-center rounded-2xl bg-[#F8F1D9] text-[#96730F] sm:h-16 sm:w-16 dark:bg-[#C9A227]/15 dark:text-[#E7C85A]">
                                                    <Icon size={29} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <h4 className="text-xl font-bold sm:text-2xl">
                                                        {category.title}
                                                    </h4>

                                                    <p className="mt-2 text-base leading-7 text-gray-600 sm:text-lg sm:leading-8 dark:text-gray-400">
                                                        {category.description}
                                                    </p>

                                                    <div className="mt-5 divide-y divide-gray-100 dark:divide-gray-800">
                                                        {category.articles.map((article) => (
                                                            <Link
                                                                key={article.slug}
                                                                href={`/help-center/articles/${article.slug}`}
                                                                className="group flex min-h-[54px] items-center justify-between gap-4 py-3 text-base leading-7 text-gray-700 transition hover:text-[#85660D] sm:text-lg dark:text-gray-300 dark:hover:text-[#E7C85A]"
                                                            >
                                                                <span>{article.title}</span>

                                                                <ChevronRight
                                                                    size={21}
                                                                    className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#C9A227]"
                                                                />
                                                            </Link>
                                                        ))}
                                                    </div>

                                                    <Link
                                                        href={`/help-center/${category.slug}`}
                                                        className="mt-5 inline-flex items-center gap-2 text-base font-bold text-[#85660D] transition hover:gap-3 dark:text-[#E7C85A] dark:hover:text-[#F3D978]"
                                                    >
                                                        View all {category.title}
                                                        <ArrowRight size={18} />
                                                    </Link>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* RIGHT PANEL */}
                    <aside className="space-y-6">
                        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F8F1D9] text-[#96730F] dark:bg-[#C9A227]/15 dark:text-[#E7C85A]">
                                    <FileText size={23} />
                                </div>

                                <h3 className="text-xl font-bold">
                                    Popular articles
                                </h3>
                            </div>

                            <div className="mt-5 divide-y divide-gray-100 dark:divide-gray-800">
                                {popularArticles.map((article) => (
                                    <Link
                                        key={article.slug}
                                        href={`/help-center/articles/${article.slug}`}
                                        className="group flex min-h-[60px] items-center justify-between gap-3 py-3 text-base leading-7 text-gray-700 transition hover:text-[#85660D] dark:text-gray-300 dark:hover:text-[#E7C85A]"
                                    >
                                        <span>{article.title}</span>

                                        <ChevronRight
                                            size={19}
                                            className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#C9A227]"
                                        />
                                    </Link>
                                ))}
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-2xl bg-[#111827] p-7 text-white sm:p-8 dark:bg-gray-900 dark:ring-1 dark:ring-gray-800">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C9A227]/20 text-[#D6B347]">
                                <MessageCircle size={29} />
                            </div>

                            <h3 className="mt-6 text-2xl font-bold">
                                Still have questions?
                            </h3>

                            <p className="mt-3 text-base leading-8 text-gray-300">
                                Can&apos;t find what you&apos;re looking for? Reach out
                                to our team and we&apos;ll help you find the right
                                information.
                            </p>

                            <Link
                                href="/contact"
                                className="mt-6 flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3 text-base font-bold text-[#111827] transition hover:bg-[#E0BD4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0BD4E] focus-visible:ring-offset-2"
                            >
                                Get in touch
                                <ArrowRight size={19} />
                            </Link>
                        </div>

                        <div className="rounded-2xl border border-[#C9A227]/30 bg-[#F8F5EB] p-6 dark:border-[#C9A227]/20 dark:bg-gray-900">
                            <ShieldCheck size={30} className="text-[#96730F] dark:text-[#E7C85A]" />

                            <h3 className="mt-4 text-lg font-bold">
                                Make informed decisions
                            </h3>

                            <p className="mt-2 text-base leading-7 text-gray-700 dark:text-gray-300">
                                Take your time, ask questions, and review property
                                details before making commitments.
                            </p>
                        </div>
                    </aside>
                </div>
            </section>

            {/* BOTTOM CTA */}
            <section className="border-t border-gray-200 bg-white transition-colors dark:border-gray-800 dark:bg-gray-900">
                <div className="mx-auto flex max-w-[1500px] flex-col items-start justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center lg:px-12 lg:py-16">
                    <div>
                        <h2 className="text-2xl font-extrabold sm:text-3xl">
                            Your next property journey starts here.
                        </h2>

                        <p className="mt-3 text-lg leading-8 text-gray-600 dark:text-gray-400">
                            Explore properties with TALPLACE.
                        </p>
                    </div>



                    <Link
                        href="/report-misconduct"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700"
                    >
                        <Flag size={17} />
                        Report misconduct
                    </Link>
                </div>
            </section>
        </main>
    );
}

