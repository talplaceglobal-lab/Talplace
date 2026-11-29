
"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function BlogCard({ post }) {
  const excerpt =
    post.excerpt ||
    post.introduction?.[0] ||
    "Discover useful property insights, practical advice, and the latest real estate trends from TALPLACE.";

  return (
    <article className="group flex h-full flex-col">
      <Link
        href={`/blog/${post.slug}`}
        aria-label={`Read ${post.title}`}
        className="block"
      >
        <div className="relative h-[300px] overflow-hidden rounded-sm bg-gray-100 dark:bg-gray-800 sm:h-[340px] lg:h-[380px]">
          <Image
            src={post.image}
            alt={post.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />

          <div className="absolute inset-0 bg-black/0 transition duration-500 group-hover:bg-black/10" />
        </div>
      </Link>

      <div className="flex flex-1 flex-col pt-6">
        {/* CATEGORY AND DATE */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs uppercase tracking-[2px]">
          <span className="font-semibold text-[#A88416] dark:text-amber-400">
            {post.category}
          </span>

          <span className="h-1 w-1 rounded-full bg-gray-400 dark:bg-gray-600" />

          <span className="normal-case tracking-normal text-gray-500 dark:text-gray-400">
            {post.date}
          </span>
        </div>

        {/* TITLE */}
        <Link href={`/blog/${post.slug}`}>
          <h2 className="mt-4 font-serif text-2xl leading-snug text-[#111827] transition-colors duration-300 group-hover:text-[#A88416] dark:text-gray-100 dark:group-hover:text-amber-400 md:text-[27px]">
            {post.title}
          </h2>
        </Link>

        {/* EXCERPT */}
        <p className="mt-4 line-clamp-3 text-[15px] leading-7 text-gray-600 dark:text-gray-300">
          {excerpt}
        </p>

        {/* FOOTER */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-gray-200 pt-5 dark:border-gray-700">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {post.readTime || "5 Min Read"}
          </span>

          <Link
            href={`/blog/${post.slug}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827] transition-colors hover:text-[#A88416] dark:text-gray-100 dark:hover:text-amber-400"
          >
            Read Article

            <ArrowUpRight
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}

