
"use client";

import { ArrowUpRight, TrendingUp } from "lucide-react";

const chartStyles = {
  purple: {
    stroke: "#8B5CF6",
    bars: "#8B5CF6",
  },
  blue: {
    stroke: "#5B8DEF",
    bars: "#5B8DEF",
  },
  orange: {
    stroke: "#F5B94C",
    bars: "#F5B94C",
  },
  green: {
    stroke: "#10B981",
    bars: "#10B981",
  },
};

function Sparkline({ color = "#8B5CF6" }) {
  return (
    <svg
      viewBox="0 0 110 58"
      className="h-10 w-20 shrink-0 sm:h-14 sm:w-28"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 53 C10 45, 12 32, 18 35 S28 12, 35 17 S44 34, 51 25 S60 13, 66 24 S74 45, 80 29 S87 4, 94 10 S102 18, 108 5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BarSparkline({ color = "#5B8DEF" }) {
  const bars = [
    { x: 4, y: 37, h: 16 },
    { x: 16, y: 12, h: 41 },
    { x: 28, y: 25, h: 28 },
    { x: 40, y: 8, h: 45 },
    { x: 52, y: 31, h: 22 },
    { x: 64, y: 17, h: 36 },
    { x: 76, y: 4, h: 49 },
    { x: 88, y: 14, h: 39 },
  ];

  return (
    <svg
      viewBox="0 0 100 58"
      className="h-10 w-16 shrink-0 sm:h-14 sm:w-24"
      fill={color}
      aria-hidden="true"
    >
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={bar.y}
          width="6"
          height={bar.h}
          rx="0.5"
        />
      ))}
    </svg>
  );
}

export default function StatCard({
  title,
  value,
  change = "+0.892",
  positive = true,
  color = "purple",
  chart = "line",
}) {
  const selectedColor = chartStyles[color] || chartStyles.purple;

  return (
    <article className="flex min-h-[122px] min-w-0 items-center justify-between gap-2 rounded-md border border-gray-100 bg-white px-3 py-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:gap-3 sm:px-5 dark:border-slate-700 dark:bg-slate-900">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium leading-5 text-slate-800 sm:text-sm dark:text-slate-200">
          {title}
        </p>

        <h2 className="mt-1 break-words text-xl font-semibold leading-8 tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
          {value}
        </h2>

        <span
          className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${
            positive ? "text-emerald-500" : "text-red-500"
          }`}
        >
          {change}

          {positive ? (
            <ArrowUpRight size={13} strokeWidth={1.8} />
          ) : (
            <TrendingUp
              size={13}
              className="rotate-180"
              strokeWidth={1.8}
            />
          )}
        </span>
      </div>

      <div className="ml-auto flex shrink-0 items-center justify-center">
        {chart === "bar" ? (
          <BarSparkline color={selectedColor.bars} />
        ) : (
          <Sparkline color={selectedColor.stroke} />
        )}
      </div>
    </article>
  );
}
