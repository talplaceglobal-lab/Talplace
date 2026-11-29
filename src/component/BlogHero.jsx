
"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export default function BlogHero() {
  return (
    <section className=" transition-colors duration-300 dark:bg-gray-950 ">
      <div className="relative isolate  flex min-h-[430px] w-full items-center justify-center overflow-hidden bg-[#111827] px-5 py-16 text-center sm:min-h-[500px] sm:px-10 md:min-h-[580px] md:py-24">
        {/* BACKGROUND IMAGE */}
        <div className="absolute inset-0 -z-20">
          <Image
            src="/house.png"
            alt="Modern residential property"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>

        {/* DARK OVERLAY */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#111827]/95 via-[#111827]/80 to-[#111827]/55" />

        {/* HERO CONTENT */}
        <div className="mx-auto max-w-5xl">
          {/* EYEBROW */}
          <p className="mb-5 text-[10px] uppercase tracking-[3px] text-[#D6B347] sm:text-xs sm:tracking-[5px] md:mb-6 md:text-sm">
            TALPLACE Property Journal
          </p>

          {/* HEADING */}
          <h1 className="mb-6 font-serif text-4xl leading-[1.12] text-white sm:text-5xl md:mb-8 md:text-7xl lg:text-8xl">
            Real Estate
            <span className="mt-1 block text-[#D6B347]">
              Insights
            </span>
          </h1>

          {/* DESCRIPTION */}
          <p className="mx-auto mb-8 max-w-2xl text-sm leading-7 text-gray-200 sm:text-base md:mb-10 md:text-lg md:leading-relaxed">
            Explore property market trends, home-buying guides, investment
            insights, and expert tips to help you make informed real estate
            decisions.
          </p>

          {/* SCROLL BUTTON */}
          <Link
            href="#blog-articles"
            aria-label="Explore real estate articles"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D6B347] text-[#D6B347] transition duration-300 hover:-translate-y-1 hover:bg-[#C9A227] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B347] focus-visible:ring-offset-4 focus-visible:ring-offset-[#111827] sm:h-14 sm:w-14"
          >
            <ChevronDown size={25} />
          </Link>

          <p className="mt-4 text-[10px] uppercase tracking-[2px] text-white/70 sm:text-xs">
            Explore our latest articles
          </p>
        </div>
      </div>
    </section>
  );
}
