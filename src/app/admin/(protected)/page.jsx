
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    Users,
    Building2,
    Wallet,
    CalendarCheck,
    MoreHorizontal,
    Clock3,
    CheckCircle2,
    CircleAlert,
} from "lucide-react";

import DashboardExtraSections from "@/component/admin/DashboardExtraSections";
import RevenueChart from "@/component/admin/RevenueChart";
import StatCard from "@/component/admin/Statcard";

function Panel({ title, children, action }) {
    return (
        <section className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-slate-700">
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                </h2>
                {action || (
                    <MoreHorizontal
                        size={21}
                        className="text-gray-400"
                        aria-hidden="true"
                    />
                )}
            </div>
            {children}
        </section>
    );
}

function StatusBadge({ status }) {
    const styles = {
        PUBLISHED:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        DRAFT:
            "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        ARCHIVED:
            "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300",
    };

    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || styles.ARCHIVED
                }`}
        >
            {status || "UNKNOWN"}
        </span>
    );
}

function formatMoney(value, currency = "NGN") {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
    }).format(Number(value || 0));
}

function formatDate(value) {
    if (!value) return "—";

    return new Intl.DateTimeFormat("en-NG", {
        dateStyle: "medium",
    }).format(new Date(value));
}

function timeAgo(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    const minutes = Math.max(
        0,
        Math.floor((Date.now() - date.getTime()) / 60000)
    );

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

    const days = Math.floor(hours / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function AdminDashboardPage() {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function loadDashboard() {
            try {
                setLoading(true);
                setError("");

                const response = await fetch("/api/admin/dashboard", {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                    signal: controller.signal,
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Unable to load dashboard data."
                    );
                }

                setDashboard(result);
            } catch (err) {
                if (err.name !== "AbortError") {
                    setError(err.message || "Unable to load dashboard data.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        loadDashboard();

        return () => controller.abort();
    }, []);

    const stats = dashboard?.stats || {};
    const properties = dashboard?.recentProperties || [];
    const activities = dashboard?.recentActivities || [];

    const statCards = [
        {
            title: "Total Users",
            value: stats.totalUsers ?? 0,
            icon: Users,
            color: "purple",
        },
        {
            title: "Total Properties",
            value: stats.totalProperties ?? 0,
            icon: Building2,
            color: "green",
        },
        {
            title: "Platform Revenue",
            value: formatMoney(stats.totalRevenue ?? 0),
            icon: Wallet,
            color: "orange",
        },
        {
            title: "Inspections Booked",
            value: stats.totalInspections ?? 0,
            icon: CalendarCheck,
            color: "blue",
        },
    ];

    return (
        <div className="w-full space-y-6 text-slate-900 dark:text-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold dark:text-white">
                        Admin Dashboard
                    </h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                        An overview of your TALPLACE marketplace.
                    </p>
                </div>
                <span className="text-sm text-gray-500 dark:text-slate-400">
                    Overview / Dashboard
                </span>
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="font-semibold underline"
                    >
                        Try again
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Total Users"
                    value={stats.totalUsers}
                    change={stats.usersChange}
                    positive={stats.usersChangePositive}
                    color="purple"
                    chart="line"
                />

                <StatCard
                    title="Total Properties"
                    value={stats.totalProperties}
                    change={stats.propertiesChange}
                    positive={stats.propertiesChangePositive}
                    color="blue"
                    chart="bar"
                />

                <StatCard
                    title="Total Revenue"
                    value={stats.totalRevenue}
                    change={stats.revenueChange}
                    positive={stats.revenueChangePositive}
                    color="green"
                    chart="line"
                />

                <StatCard
                    title="Pending Inspections"
                    value={stats.pendingInspections}
                    change={stats.inspectionsChange}
                    positive={stats.inspectionsChangePositive}
                    color="orange"
                    chart="bar"
                />
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Recent Activity">
                    <div className="p-5">
                        <p className="mb-5 text-sm text-gray-500 dark:text-slate-400">
                            Latest recorded dashboard activities
                        </p>

                        {loading ? (
                            <p className="text-sm text-gray-500">Loading activities…</p>
                        ) : activities.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-slate-400">
                                No activity has been recorded yet.
                            </p>
                        ) : (
                            <div className="space-y-5">
                                {activities.map((item, index) => (
                                    <div key={item.id || `${item.title}-${index}`} className="flex gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300">
                                            {index % 3 === 0 ? (
                                                <Users size={18} />
                                            ) : index % 3 === 1 ? (
                                                <CircleAlert size={18} />
                                            ) : (
                                                <CheckCircle2 size={18} />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold">
                                                {item.title}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                                {item.description}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-xs text-gray-400">
                                            {timeAgo(item.createdAt)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </Panel>

                <Panel title="Property Overview">
                    <div className="space-y-5 p-5">
                        {[
                            {
                                label: "Published properties",
                                count: stats.publishedProperties ?? 0,
                                color: "bg-emerald-500",
                            },
                            {
                                label: "Draft properties",
                                count: stats.draftProperties ?? 0,
                                color: "bg-amber-500",
                            },
                            {
                                label: "Archived properties",
                                count: stats.archivedProperties ?? 0,
                                color: "bg-slate-400",
                            },
                        ].map((item) => {
                            const total = Number(stats.totalProperties || 0);
                            const percentage =
                                total > 0 ? (Number(item.count) / total) * 100 : 0;

                            return (
                                <div key={item.label}>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <span className="text-sm text-gray-600 dark:text-slate-300">
                                            {item.label}
                                        </span>
                                        <span className="text-sm font-semibold">
                                            {item.count}
                                        </span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-slate-700">
                                        <div
                                            className={`h-full rounded-full ${item.color}`}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}

                        <div className="rounded-lg bg-purple-50 p-4 text-sm text-purple-800 dark:bg-purple-500/10 dark:text-purple-200">
                            These figures reflect listing status in the database, not a separate verification decision.
                        </div>
                    </div>
                </Panel>
            </div>

            <RevenueChart data={dashboard?.revenueChart || []} />

            <DashboardExtraSections
                locations={dashboard?.locations || []}
                invoices={dashboard?.invoices || []}
                categories={dashboard?.categories || []}
            />

            <Panel
                title="Recent Properties"
                action={
                    <Link
                        href="/admin/properties"
                        className="text-sm font-semibold text-purple-600 hover:text-purple-800 dark:text-purple-400"
                    >
                        View all
                    </Link>
                }
            >
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                            <tr>
                                <th className="px-5 py-4">Property</th>
                                <th className="px-5 py-4">Owner / Agent</th>
                                <th className="px-5 py-4">Price</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">Created</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                            {!loading && properties.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                                        No properties found.
                                    </td>
                                </tr>
                            )}

                            {properties.map((property) => (
                                <tr
                                    key={property.id}
                                    className="transition-colors hover:bg-gray-50 dark:hover:bg-slate-800/70"
                                >
                                    <td className="px-5 py-4">
                                        <p className="font-semibold">
                                            {property.title || property.name}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                            {[property.city, property.state].filter(Boolean).join(", ") || "Location not provided"}
                                        </p>
                                    </td>
                                    <td className="px-5 py-4 text-gray-600 dark:text-slate-300">
                                        {property.ownerName || "Unknown owner"}
                                        {property.ownerRole ? ` (${property.ownerRole})` : ""}
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                                        {formatMoney(property.price, property.currency || "NGN")}
                                        {property.listingType === "RENT" ? " / rental period" : ""}
                                    </td>
                                    <td className="px-5 py-4">
                                        <StatusBadge status={property.status} />
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                                        {formatDate(property.createdAt)}
                                    </td>
                                </tr>
                            ))}

                            {loading && (
                                <tr>
                                    <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                                        Loading properties…
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Panel>

            <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-slate-500">
                <Clock3 size={14} />
                Dashboard figures are loaded from your backend.
            </div>
        </div>
    );
}
