export const dynamic = 'force-dynamic';


import Link from "next/link";
import Image from "next/image";
import {
    ArrowRight,
    ShieldCheck,
    House,
    Users,
    Target,
    Eye,
    HeartHandshake,
    CheckCircle2,
    Search,
    KeyRound,
    MessageCircle,
} from "lucide-react";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function getAboutData() {
    try {
        const response = await fetch(`${API_URL}/api/about`, {
            cache: "no-store",
        });

        if (!response.ok) {
            throw new Error(`About API returned ${response.status}`);
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error(data.message || "Unable to load About data.");
        }

        return {
            profile: data.profile || null,
            team: Array.isArray(data.team) ? data.team : [],
        };
    } catch (error) {
        console.error("Failed to load About page data:", error);

        return {
            profile: null,
            team: [],
        };
    }
}

const values = [
    {
        icon: ShieldCheck,
        title: "Trust & Transparency",
        description:
            "We believe every property decision should be supported by clear information, honest communication, and confidence.",
    },
    {
        icon: HeartHandshake,
        title: "Customer First",
        description:
            "We put our customers at the center of everything we do, making their property journey easier and more convenient.",
    },
    {
        icon: CheckCircle2,
        title: "Quality & Reliability",
        description:
            "We aim to make discovering properties more straightforward by providing useful listing information and a reliable experience.",
    },
    {
        icon: Users,
        title: "Community",
        description:
            "We connect people with property opportunities and help create meaningful relationships between property seekers and providers.",
    },
];

const steps = [
    {
        number: "01",
        icon: Search,
        title: "Discover",
        description:
            "Explore property listings and find options that suit your preferences, needs, and budget.",
    },
    {
        number: "02",
        icon: MessageCircle,
        title: "Connect",
        description:
            "Get in touch to ask questions, request information, and learn more about a property.",
    },
    {
        number: "03",
        icon: KeyRound,
        title: "Move Forward",
        description:
            "Take the next step toward finding a place to call home or the right property opportunity.",
    },
];

function SectionLabel({ children }) {
    return (
        <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[#C9A227] dark:text-amber-400">
            {children}
        </p>
    );
}

function SectionHeading({
    label,
    title,
    description,
    centered = false,
    dark = false,
}) {
    return (
        <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
            <SectionLabel>{label}</SectionLabel>

            <h2
                className={`text-3xl font-bold leading-tight tracking-tight sm:text-4xl ${
                    dark
                        ? "text-white"
                        : "text-gray-900 dark:text-gray-100"
                }`}
            >
                {title}
            </h2>

            {description && (
                <p
                    className={`mt-4 text-base leading-7 sm:text-lg ${
                        dark
                            ? "text-gray-300"
                            : "text-gray-600 dark:text-gray-300"
                    }`}
                >
                    {description}
                </p>
            )}
        </div>
    );
}

function TeamImage({ member, featured = false }) {
    const imageClass = featured
        ? "object-cover object-top transition duration-500 group-hover:scale-105"
        : "object-cover transition duration-500 group-hover:scale-105";

    if (member.image) {
        return (
            <Image
                src={member.image}
                alt={member.name}
                fill
                sizes={
                    featured
                        ? "(max-width: 768px) 100vw, 40vw"
                        : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                }
                className={imageClass}
            />
        );
    }

    return (
        <div className="flex h-full w-full items-center justify-center bg-[#01163f]/10 text-4xl font-bold text-[#A88416] dark:bg-gray-800 dark:text-amber-400">
            {member.name?.trim()?.charAt(0)?.toUpperCase() || "T"}
        </div>
    );
}

export default async function AboutPage() {
    const { profile, team } = await getAboutData();

    const companyName = profile?.companyName || "TALPLACE";

    const companyDescription =
        profile?.description?.trim() ||
        "Finding the right property is an important decision. TALPLACE makes it easier to explore property opportunities, discover places that fit your needs, and take your next step with greater confidence.";

    const featuredTeam = team.filter((member) => member.featured);
    const otherTeam = team.filter((member) => !member.featured);

    return (
        <main className="overflow-hidden bg-white text-gray-900 transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
            {/* HERO */}
            <section className="relative isolate bg-[#111827]">
                <div className="absolute inset-0 -z-10">
                    <Image
                        src="/house.png"
                        alt="Modern residential property"
                        fill
                        priority
                        sizes="100vw"
                        className="object-cover opacity-35"
                    />

                    <div className="absolute inset-0 bg-gradient-to-r from-[#111827] via-[#111827]/90 to-[#111827]/45" />
                </div>

                <div className="mx-auto grid min-h-[480px] max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:px-12 lg:py-28">
                    <div className="max-w-2xl">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white">
                            <House size={16} className="text-[#D6B347]" />
                            Get to know {companyName}
                        </div>

                        <h1 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                            Helping You Find
                            <span className="block text-[#D6B347]">
                                Your Place in the World.
                            </span>
                        </h1>

                        <p className="mt-6 max-w-xl text-base leading-8 text-gray-300 sm:text-lg">
                            {companyDescription}
                        </p>

                        <div className="mt-9 flex flex-wrap gap-4">
                            <Link
                                href="/verified-properties"
                                className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#AD871C]"
                            >
                                Explore Properties
                                <ArrowRight size={17} />
                            </Link>

                            <Link
                                href="/contact"
                                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                            >
                                Contact Us
                            </Link>
                        </div>
                    </div>

                    <div className="relative hidden lg:block">
                        <div className="relative ml-auto h-[350px] w-full max-w-[460px] overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
                            <Image
                                src="/house.png"
                                alt="Contemporary home with landscaped surroundings"
                                fill
                                sizes="460px"
                                className="object-cover"
                            />
                        </div>

                        <div className="absolute -bottom-6 -left-4 max-w-[260px] rounded-xl bg-white p-5 shadow-xl dark:border dark:border-gray-700 dark:bg-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#C9A227]/15 text-[#A88416] dark:bg-amber-400/10 dark:text-amber-400">
                                    <HeartHandshake size={23} />
                                </div>

                                <div>
                                    <p className="font-bold text-gray-900 dark:text-gray-100">
                                        Your property journey
                                    </p>
                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        Starts with the right connection.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* WHO WE ARE */}
            <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
                <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
                    <div className="group relative">
                        <div className="relative min-h-[340px] overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800 sm:min-h-[440px]">
                            <Image
                                src="/agent-hero.png"
                                alt="People discussing a property opportunity"
                                fill
                                sizes="(max-width: 1024px) 100vw, 50vw"
                                className="object-cover object-top transition duration-500 group-hover:scale-105"
                            />
                        </div>

                        <div className="absolute -bottom-5 right-4 rounded-xl bg-[#C9A227] px-6 py-5 text-white shadow-lg sm:right-8">
                            <p className="text-lg font-bold">
                                People. Places. Possibilities.
                            </p>
                            <p className="mt-1 text-sm text-white/90">
                                The heart of {companyName}.
                            </p>
                        </div>
                    </div>

                    <div className="pt-5 lg:pt-0">
                        <SectionHeading
                            label="Who We Are"
                            title="Making Property Discovery Simpler"
                        />

                        <p className="mt-6 leading-8 text-gray-600 dark:text-gray-300">
                            {companyDescription}
                        </p>

                        <p className="mt-4 leading-8 text-gray-600 dark:text-gray-300">
                            We understand that property decisions involve more than
                            buildings and addresses. They involve your plans, your comfort,
                            your investment, and your future. That is why we focus on
                            creating a straightforward experience that helps people find
                            relevant listings and connect with the right people.
                        </p>

                        <Link
                            href="/verified-properties"
                            className="mt-8 inline-flex items-center gap-2 font-bold text-[#A88416] transition hover:gap-3 dark:text-amber-400"
                        >
                            Browse our properties
                            <ArrowRight size={18} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* MISSION & VISION */}
            <section className="bg-gray-50 py-20 transition-colors duration-300 dark:bg-gray-900 sm:py-24">
                <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
                    <SectionHeading
                        label="Our Purpose"
                        title="Driven by a Clear Purpose"
                        description="Everything we do is guided by the belief that finding the right property should feel more accessible, more informed, and less complicated."
                        centered
                    />

                    <div className="mt-12 grid gap-6 md:grid-cols-2">
                        <div className="rounded-2xl border border-gray-100 bg-white p-7 shadow-sm transition-colors duration-300 dark:border-gray-700 dark:bg-gray-950 dark:p-10 sm:p-10">
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:bg-amber-400/10 dark:text-amber-400">
                                <Target size={28} />
                            </div>

                            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                Our Mission
                            </h3>

                            <p className="mt-4 leading-8 text-gray-600 dark:text-gray-300">
                                To make property discovery more convenient by connecting
                                people with relevant property opportunities, useful
                                information, and a better way to navigate their real estate
                                journey.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-gray-100 bg-white p-7 shadow-sm transition-colors duration-300 dark:border-gray-700 dark:bg-gray-950 sm:p-10">
                            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] dark:bg-amber-400/10 dark:text-amber-400">
                                <Eye size={28} />
                            </div>

                            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                Our Vision
                            </h3>

                            <p className="mt-4 leading-8 text-gray-600 dark:text-gray-300">
                                To become a trusted destination for property discovery,
                                helping individuals and businesses make more informed
                                property decisions and find opportunities that match their
                                goals.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* VALUES */}
            <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
                <SectionHeading
                    label="What Matters to Us"
                    title="The Values Behind Every Connection"
                    description="We want every interaction with TALPLACE to reflect the principles that matter most to people making important property decisions."
                    centered
                />

                <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {values.map((value) => {
                        const Icon = value.icon;

                        return (
                            <div
                                key={value.title}
                                className="group rounded-2xl border border-gray-100 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-[#C9A227]/40 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-amber-400/40 dark:hover:shadow-black/20"
                            >
                                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#A88416] transition group-hover:bg-[#C9A227] group-hover:text-white dark:bg-amber-400/10 dark:text-amber-400 dark:group-hover:bg-amber-400 dark:group-hover:text-gray-950">
                                    <Icon size={23} />
                                </div>

                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                    {value.title}
                                </h3>

                                <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-300">
                                    {value.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* MANAGEMENT TEAM */}
            <section className="bg-gray-50 py-20 transition-colors duration-300 dark:bg-gray-900 sm:py-24">
                <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
                    <SectionHeading
                        label="Meet Our Leaders"
                        title="The People Behind TALPLACE"
                        description="Meet the leadership team driving our vision and the professionals working together to make property discovery a better experience."
                        centered
                    />

                    {featuredTeam.length > 0 && (
                        <div className="mx-auto mt-14 grid max-w-5xl gap-8 md:grid-cols-2">
                            {featuredTeam.map((member) => (
                                <article
                                    key={member.id}
                                    className="group overflow-hidden rounded-2xl border border-[#C9A227]/30 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-amber-400/20 dark:bg-gray-950 dark:hover:shadow-black/30"
                                >
                                    <div className="relative aspect-[5/4] overflow-hidden bg-gray-200 dark:bg-gray-800 sm:aspect-[5/3.5]">
                                        <TeamImage member={member} featured />

                                        <div className="absolute left-4 top-4 z-10 rounded-full bg-[#C9A227] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white">
                                            Leadership
                                        </div>
                                    </div>

                                    <div className="p-7 sm:p-8">
                                        <div className="mb-4 h-1 w-12 rounded-full bg-[#C9A227]" />

                                        <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                            {member.name}
                                        </h3>

                                        <p className="mt-2 font-semibold text-[#A88416] dark:text-amber-400">
                                            {member.role}
                                        </p>

                                        <p className="mt-4 text-sm leading-7 text-gray-600 dark:text-gray-300 sm:text-base">
                                            {member.bio}
                                        </p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    {otherTeam.length > 0 && (
                        <div className="mt-16">
                            <div className="mb-8 text-center">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                    Our Management Team
                                </h3>

                                <p className="mt-2 text-gray-500 dark:text-gray-400">
                                    The people working together to bring the TALPLACE vision to life.
                                </p>
                            </div>

                            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                                {otherTeam.map((member) => (
                                    <article
                                        key={member.id}
                                        className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-800 dark:bg-gray-950 dark:hover:shadow-black/20"
                                    >
                                        <div className="relative aspect-[4/3] overflow-hidden bg-gray-200 dark:bg-gray-800">
                                            <TeamImage member={member} />
                                        </div>

                                        <div className="p-6">
                                            <div className="mb-3 h-1 w-10 rounded-full bg-[#C9A227]" />

                                            <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                                {member.name}
                                            </h4>

                                            <p className="mt-1 text-sm font-semibold text-[#A88416] dark:text-amber-400">
                                                {member.role}
                                            </p>

                                            <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-300">
                                                {member.bio}
                                            </p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    )}

                    {team.length === 0 && (
                        <div className="mt-12 rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center dark:border-gray-800 dark:bg-gray-950">
                            <Users className="mx-auto mb-4 text-[#C9A227]" size={36} />
                            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                                Our team is growing
                            </h3>
                            <p className="mt-2 text-gray-600 dark:text-gray-300">
                                Our management team information will be available soon.
                            </p>
                        </div>
                    )}
                </div>
            </section>

            {/* HOW IT WORKS */}
            <section className="bg-[#111827] py-20 text-white sm:py-24">
                <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
                    <SectionHeading
                        label="The TALPLACE Experience"
                        title="Your Property Journey, Made Easier"
                        description="We aim to make each step clearer, from discovering a listing to taking the next step toward your property goals."
                        centered
                        dark
                    />

                    <div className="mt-14 grid gap-8 md:grid-cols-3">
                        {steps.map((step) => {
                            const Icon = step.icon;

                            return (
                                <div
                                    key={step.number}
                                    className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-7 transition duration-300 hover:border-[#C9A227]/40 hover:bg-white/[0.07] sm:p-8"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-4xl font-bold text-[#D6B347]/40">
                                            {step.number}
                                        </span>

                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#D6B347]">
                                            <Icon size={24} />
                                        </div>
                                    </div>

                                    <h3 className="mt-7 text-xl font-bold text-white">
                                        {step.title}
                                    </h3>

                                    <p className="mt-3 leading-7 text-gray-300">
                                        {step.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* FINAL CTA */}
            <section className="bg-white px-5 py-20 transition-colors duration-300 dark:bg-gray-950 sm:px-8 lg:px-12 lg:py-24">
                <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#F8F5EB] px-6 py-12 transition-colors duration-300 dark:border dark:border-gray-800 dark:bg-gray-900 sm:px-12 sm:py-16">
                    <div className="mx-auto max-w-3xl text-center">
                        <SectionLabel>Your Next Chapter</SectionLabel>

                        <h2 className="text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-gray-100 sm:text-4xl lg:text-5xl">
                            The Right Property Can Change Everything.
                        </h2>

                        <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-600 dark:text-gray-300">
                            Start exploring property opportunities with {companyName} and take
                            a step closer to finding a place that fits your needs and
                            ambitions.
                        </p>

                        <div className="mt-8 flex flex-wrap justify-center gap-4">
                            <Link
                                href="/verified-properties"
                                className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-6 py-3.5 font-bold text-white transition hover:bg-[#AD871C]"
                            >
                                Explore Properties
                                <ArrowRight size={17} />
                            </Link>

                            <Link
                                href="/contact"
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-3.5 font-semibold text-gray-800 transition hover:border-[#C9A227] hover:text-[#A88416] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-amber-400 dark:hover:text-amber-400"
                            >
                                Talk to Our Team
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}

