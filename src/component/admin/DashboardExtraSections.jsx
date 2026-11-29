
"use client";

import { useMemo, useState } from "react";
import {
  Globe2,
  Building2,
  ReceiptText,
  MoreHorizontal,
  ArrowRight,
} from "lucide-react";

const categoryColors = [
  "#8b5cf6",
  "#ffb83f",
  "#ff8065",
  "#40b8ee",
  "#21c99a",
  "#45b6f7",
];

const locationColors = [
  "#8b5cf6",
  "#ff7059",
  "#45b6f7",
  "#ffb83f",
  "#21c99a",
];

function formatCurrency(amount, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

function Panel({ title, icon: Icon, children, action }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-slate-700">
        <div className="flex min-w-0 items-center gap-2">
          {Icon && (
            <Icon
              size={19}
              className="shrink-0 text-purple-600 dark:text-purple-400"
            />
          )}
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
        </div>

        {action || (
          <button
            type="button"
            aria-label={`More options for ${title}`}
            className="rounded border border-gray-100 p-1.5 text-gray-400 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <MoreHorizontal size={18} />
          </button>
        )}
      </div>

      {children}
    </section>
  );
}

function EmptyState({ children }) {
  return (
    <div className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
      {children}
    </div>
  );
}

function LocationBars({ locations }) {
  if (!locations.length) {
    return <EmptyState>No property location data available yet.</EmptyState>;
  }

  const maxCount = Math.max(
    1,
    ...locations.map((location) =>
      Number(location.count ?? location.total ?? 0)
    )
  );

  return (
    <div className="space-y-5">
      {locations.map((location, index) => {
        const count = Number(location.count ?? location.total ?? 0);
        const percentage =
          location.percentage != null
            ? Number(location.percentage)
            : (count / maxCount) * 100;

        return (
          <div
            key={`${location.id ?? location.name ?? "location"}-${index}`}
          >
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-700 dark:text-slate-300">
                {location.name}
              </span>

              <span className="font-medium text-slate-600 dark:text-slate-400">
                {count.toLocaleString("en-NG")} properties
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-700">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, percentage))}%`,
                  backgroundColor:
                    locationColors[index % locationColors.length],
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LocationMap() {
  return (
    <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-950">
      <Globe2
        size={185}
        strokeWidth={0.5}
        className="absolute text-slate-100 dark:text-slate-700"
      />

      <div className="absolute inset-0 opacity-40">
        <div className="absolute left-1/2 top-0 h-full border-l border-dashed border-slate-200 dark:border-slate-600" />
        <div className="absolute left-0 top-1/2 w-full border-t border-dashed border-slate-200 dark:border-slate-600" />
      </div>

      <div className="relative z-10 px-5 text-center">
        <Globe2
          size={36}
          className="mx-auto text-purple-400 dark:text-purple-300"
        />
        <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
          Property locations
        </p>
        <p className="mt-1 max-w-xs text-xs text-gray-500 dark:text-slate-400">
          Location totals are based on property records in the database.
        </p>
      </div>
    </div>
  );
}

function InvoiceList({ invoices }) {
  if (!invoices.length) {
    return <EmptyState>No invoices available yet.</EmptyState>;
  }

  return (
    <div className="divide-y divide-gray-100 dark:divide-slate-700">
      {invoices.map((invoice) => {
        const status = String(invoice.status || "PENDING").toUpperCase();

        const statusStyle =
          status === "PAID"
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300"
            : ["OVERDUE", "FAILED", "CANCELLED"].includes(status)
              ? "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300"
              : "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300";

        return (
          <div
            key={invoice.id || invoice.invoiceNumber}
            className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-gray-50 dark:hover:bg-slate-800/70"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400">
              <ReceiptText size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                {invoice.description || invoice.name || invoice.invoiceNumber}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                {invoice.invoiceNumber || invoice.detail || "Invoice"} ·{" "}
                {formatCurrency(invoice.amount, invoice.currency || "NGN")}
              </p>
            </div>

            <span
              className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyle}`}
            >
              {status.replaceAll("_", " ")}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function CategoryChart({ categories }) {
  const [selectedCategory, setSelectedCategory] = useState("");

  const total = categories.reduce(
    (sum, category) => sum + Number(category.count ?? category.value ?? 0),
    0
  );

  const chartCategories = useMemo(
    () =>
      categories.map((category, index) => {
        const count = Number(category.count ?? category.value ?? 0);

        return {
          ...category,
          count,
          percentage:
            total > 0
              ? Number(((count / total) * 100).toFixed(1))
              : 0,
          color:
            category.color ||
            categoryColors[index % categoryColors.length],
        };
      }),
    [categories, total]
  );

  const active =
    chartCategories.find(
      (category) => category.name === selectedCategory
    ) || chartCategories[0];

  const gradient = useMemo(() => {
    if (!chartCategories.length || total === 0) return "#e5e7eb";

    let current = 0;

    return `conic-gradient(${chartCategories
      .map((category) => {
        const start = current;
        current += category.percentage;
        return `${category.color} ${start}% ${current}%`;
      })
      .join(", ")})`;
  }, [chartCategories, total]);

  if (!chartCategories.length || total === 0) {
    return <EmptyState>No property category data available yet.</EmptyState>;
  }

  return (
    <div className="p-5">
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div
          className="relative h-44 w-44 shrink-0 rounded-full"
          style={{ background: gradient }}
          role="img"
          aria-label="Property category distribution chart"
        >
          <div className="absolute inset-7 flex flex-col items-center justify-center rounded-full bg-white text-center dark:bg-slate-900">
            <span className="text-xs text-gray-500 dark:text-slate-400">
              {active?.name || "Properties"}
            </span>

            <span className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {active?.percentage ?? 0}%
            </span>

            <span className="text-xs text-gray-500 dark:text-slate-400">
              {Number(active?.count || 0).toLocaleString("en-NG")} listings
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-2">
          {chartCategories.map((category) => (
            <button
              key={category.name}
              type="button"
              onClick={() => setSelectedCategory(category.name)}
              aria-pressed={active?.name === category.name}
              className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-sm transition-colors ${
                active?.name === category.name
                  ? "bg-purple-50 dark:bg-purple-500/15"
                  : "hover:bg-gray-50 dark:hover:bg-slate-800"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-300">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                <span className="truncate">{category.name}</span>
              </span>

              <span className="shrink-0 text-right">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {category.percentage}%
                </span>
                <span className="ml-2 text-xs text-gray-500 dark:text-slate-400">
                  ({category.count})
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardExtraSections({
  locations = [],
  invoices = [],
  categories = [],
}) {
  return (
    <div className="space-y-6">
      <Panel
        title="Property Activity by Location"
        icon={Globe2}
        action={
          <a
            href="/admin/properties"
            className="flex items-center gap-1 rounded border border-gray-200 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            View All <ArrowRight size={13} />
          </a>
        }
      >
        <div className="grid gap-5 p-5 lg:grid-cols-2 lg:items-center">
          <LocationMap />
          <LocationBars locations={locations} />
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Invoices"
          icon={ReceiptText}
          action={
            <a
              href="/admin/invoices"
              className="flex items-center gap-1 rounded border border-gray-200 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              View All <ArrowRight size={13} />
            </a>
          }
        >
          <InvoiceList invoices={invoices} />
        </Panel>

        <Panel title="Properties by Category" icon={Building2}>
          <CategoryChart categories={categories} />
        </Panel>
      </div>
    </div>
  );
}
