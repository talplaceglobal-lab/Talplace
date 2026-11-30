
"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function TeamMemberCard({ member, featured = false }) {
    const [expanded, setExpanded] = useState(false);

    const bio = member.bio?.trim() || "No biography available.";
    const hasLongBio = bio.length > 180;

    return (
        <article
            className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-gray-950 ${featured
                ? "border-[#C9A227]/40"
                : "border-gray-200 dark:border-gray-800"
                }`}
        >


            {/* IMAGE */}
            <div
                className={`relative w-full overflow-hidden bg-gray-100 dark:bg-gray-800 ${featured ? "h-[450px] sm:h-[500px]" : "h-[380px] sm:h-[420px]"
                    }`}
            >
                {member.image ? (
                    <Image
                        src={member.image}
                        alt={member.name || "TALPLACE team member"}
                        fill
                        sizes="(max-width: 768px) 100vw, 450px"
                        className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-6xl font-bold text-[#A88416]">
                        {member.name?.trim()?.charAt(0)?.toUpperCase() || "T"}
                    </div>
                )}

                {featured && (
                    <span className="absolute left-4 top-4 rounded-full bg-[#C9A227] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow">
                        Leadership
                    </span>
                )}
            </div>


            {/* DETAILS */}
            <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="mb-3 h-1 w-10 rounded-full bg-[#C9A227]" />

                <h3 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
                    {member.name}
                </h3>

                <p className="mt-2 text-sm font-semibold text-[#A88416] dark:text-amber-400">
                    {member.role}
                </p>

                <div className="mt-4">
                    <p
                        className={`text-sm leading-7 text-gray-600 dark:text-gray-300 ${expanded ? "" : "line-clamp-4"
                            }`}
                    >
                        {bio}
                    </p>

                    {hasLongBio && (
                        <button
                            type="button"
                            onClick={() => setExpanded((prev) => !prev)}
                            aria-expanded={expanded}
                            className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#A88416] transition hover:text-[#01163f] dark:text-amber-400"
                        >
                            {expanded ? (
                                <>
                                    See Less <ChevronUp size={16} />
                                </>
                            ) : (
                                <>
                                    See More <ChevronDown size={16} />
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}
