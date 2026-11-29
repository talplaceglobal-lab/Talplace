
"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const ranges = ["1D", "1W", "1M", "3M", "6M", "1Y"];

export default function RevenueChart({ data = [] }) {
  const [range, setRange] = useState("1Y");

  const chartData = data.filter((item) => {
    if (!item.date && !item.month) return true;

    const date = new Date(item.date || item.month);
    if (Number.isNaN(date.getTime())) return true;

    const now = new Date();
    const cutoff = new Date(now);

    if (range === "1D") cutoff.setDate(now.getDate() - 1);
    if (range === "1W") cutoff.setDate(now.getDate() - 7);
    if (range === "1M") cutoff.setMonth(now.getMonth() - 1);
    if (range === "3M") cutoff.setMonth(now.getMonth() - 3);
    if (range === "6M") cutoff.setMonth(now.getMonth() - 6);
    if (range === "1Y") cutoff.setFullYear(now.getFullYear() - 1);

    return date >= cutoff && date <= now;
  });

  const formattedData = chartData.map((item) => ({
    ...item,
    month:
      item.label ||
      item.month ||
      (item.date
        ? new Date(item.date).toLocaleDateString("en-NG", {
            day: range === "1D" || range === "1W" ? "numeric" : undefined,
            month: "short",
            year: range === "6M" || range === "1Y" ? "2-digit" : undefined,
          })
        : ""),
    revenue: Number(item.revenue || 0),
    volume: Number(item.volume ?? item.transactions ?? 0),
  }));

  const maxRevenue = Math.max(
    0,
    ...formattedData.map((item) => item.revenue)
  );
  const yMax = maxRevenue > 0 ? maxRevenue * 1.15 : 100;

  return (
    <section className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 dark:border-slate-700">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Platform Revenue
          </h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            Paid revenue and transaction volume
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-purple-50 p-1 dark:bg-slate-800">
          {ranges.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setRange(item)}
              aria-pressed={range === item}
              className={`rounded-md px-3 py-2 text-xs font-medium ${
                range === item
                  ? "bg-purple-600 text-white"
                  : "text-purple-600 hover:bg-purple-100 dark:text-purple-300 dark:hover:bg-slate-700"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[320px] p-4 sm:h-[390px] sm:p-6">
        {formattedData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-500 dark:text-slate-400">
            No revenue data is available for this period.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={formattedData}
              margin={{ top: 15, right: 8, left: 10, bottom: 4 }}
            >
              <CartesianGrid
                stroke="var(--chart-grid, #e5e7eb)"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="revenue"
                domain={[0, yMax]}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) =>
                  value >= 1000000
                    ? `₦${(value / 1000000).toFixed(1)}m`
                    : value >= 1000
                      ? `₦${(value / 1000).toFixed(0)}k`
                      : `₦${value}`
                }
                width={55}
              />
              <YAxis yAxisId="volume" hide orientation="right" />
              <Tooltip
                formatter={(value, name) => [
                  name === "revenue"
                    ? formatCurrency(value)
                    : Number(value).toLocaleString("en-NG"),
                  name === "revenue" ? "Revenue" : "Transactions",
                ]}
                contentStyle={{
                  backgroundColor: "var(--chart-tooltip-bg, #fff)",
                  border: "1px solid var(--chart-grid, #e5e7eb)",
                  borderRadius: "8px",
                  color: "var(--chart-tooltip-text, #0f172a)",
                  fontSize: "12px",
                }}
              />
              <Legend
                verticalAlign="top"
                wrapperStyle={{ fontSize: "12px", paddingBottom: "20px" }}
                formatter={(value) =>
                  value === "revenue" ? "Revenue (NGN)" : "Transactions"
                }
              />
              <Line
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                name="revenue"
                stroke="#8b5cf6"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="volume"
                type="monotone"
                dataKey="volume"
                name="volume"
                stroke="#c4b5fd"
                strokeWidth={3}
                strokeDasharray="4 5"
                dot={false}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <style jsx>{`
        section {
          --chart-grid: #e5e7eb;
          --chart-tooltip-bg: #ffffff;
          --chart-tooltip-text: #0f172a;
        }
        :global(.dark) section {
          --chart-grid: #334155;
          --chart-tooltip-bg: #0f172a;
          --chart-tooltip-text: #f1f5f9;
        }
      `}</style>
    </section>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}
