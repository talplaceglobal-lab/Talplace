
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Bell,
    Building2,
    Users,
    MessageSquare,
    Star,
    AlertCircle,
    Clock,
    CheckCheck,
    Trash2,
    Check,
    ArrowUpRight,
    Search,
    Inbox,
    ShieldCheck,
    CalendarDays,
    FileText,
    ShieldAlert,
    RefreshCw,
} from "lucide-react";

const API_URL = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function notificationRequest(path = "", options = {}) {
    const response = await fetch(
        `${API_URL}/api/admin/notifications${path}`,
        {
            ...options,
            credentials: "include",
            headers: {
                ...(options.body
                    ? { "Content-Type": "application/json" }
                    : {}),
                ...options.headers,
            },
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message || "The notification request failed."
        );
    }

    return data;
}

function getIcon(type) {
    switch (type) {
        case "property":
            return Building2;
        case "user":
            return Users;
        case "message":
            return MessageSquare;
        case "review":
            return Star;
        case "verification":
            return ShieldCheck;
        case "inspection":
            return CalendarDays;
        case "report":
        case "misconduct":
            return ShieldAlert;
        case "content":
            return FileText;
        default:
            return AlertCircle;
    }
}

function getNotificationHref(item) {
    // Prefer the validated internal URL returned by the API.
    if (
        typeof item.href === "string" &&
        item.href.startsWith("/admin") &&
        !item.href.startsWith("//") &&
        !item.href.includes("\\")
    ) {
        return item.href;
    }

    const routes = {
        property: "/admin/properties",
        user: "/admin/users",
        message: "/admin/support",
        review: "/admin/reviews/customer",
        verification: "/admin/verification",
        inspection: "/admin/inspections",
        report: "/admin/reports",
        misconduct: "/admin/misconduct-reports",
        content: "/admin/blog",
        security: "/admin/roles-permissions",
        system: "/admin",
    };

    return routes[item.type] || "/admin";
}

function formatTime(timestamp) {
    if (!timestamp) return "Recently";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "Recently";

    const minutes = Math.floor(
        Math.max(0, Date.now() - date.getTime()) / 60000
    );

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minutes ago`;
    if (minutes < 1440) {
        return `${Math.floor(minutes / 60)} hours ago`;
    }
    if (minutes < 10080) {
        return `${Math.floor(minutes / 1440)} days ago`;
    }

    return date.toLocaleDateString();
}

function priorityClass(priority) {
    switch (priority) {
        case "critical":
            return "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300";
        case "high":
            return "bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300";
        case "medium":
            return "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300";
        case "low":
            return "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300";
        default:
            return "";
    }
}

export default function AdminNotificationsPage() {
    const [notifications, setNotifications] = useState([]);
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [loaded, setLoaded] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadFromDatabase = useCallback(async (showLoading = false) => {
        if (showLoading) setRefreshing(true);

        try {
            const data = await notificationRequest(
                "?limit=100"
            );

            setNotifications(
                Array.isArray(data.notifications)
                    ? data.notifications
                    : []
            );

            setError("");
        } catch (err) {
            setError(err.message || "Unable to load notifications.");
        } finally {
            setLoaded(true);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        let active = true;

        async function loadInitial() {
            try {
                const data = await notificationRequest("?limit=100");

                if (active) {
                    setNotifications(
                        Array.isArray(data.notifications)
                            ? data.notifications
                            : []
                    );
                    setError("");
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.message || "Unable to load notifications."
                    );
                }
            } finally {
                if (active) setLoaded(true);
            }
        }

        loadInitial();

        const interval = window.setInterval(() => {
            if (active) {
                loadFromDatabase(false);
            }
        }, 20000);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [loadFromDatabase]);

    const unreadCount = notifications.filter(
        (item) => item.unread
    ).length;

    const readCount = notifications.length - unreadCount;

    const filteredNotifications = useMemo(() => {
        const query = search.trim().toLowerCase();

        return notifications
            .filter((item) => {
                if (filter === "unread") return item.unread;
                if (filter === "read") return !item.unread;
                return true;
            })
            .filter((item) => {
                if (!query) return true;

                return [
                    item.title,
                    item.message,
                    item.type,
                    item.priority,
                ]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(query)
                    );
            })
            .sort(
                (a, b) =>
                    (b.createdAt || 0) - (a.createdAt || 0)
            );
    }, [notifications, filter, search]);

    async function markAsRead(id) {
        const current = notifications.find(
            (item) => item.id === id
        );

        if (!current || !current.unread) return;

        // Update the UI immediately.
        setNotifications((items) =>
            items.map((item) =>
                item.id === id
                    ? { ...item, unread: false }
                    : item
            )
        );

        try {
            await notificationRequest(
                `/${encodeURIComponent(id)}/read`,
                { method: "PATCH" }
            );
        } catch (err) {
            setError(err.message || "Unable to mark as read.");
            await loadFromDatabase(false);
        }
    }

    async function markAllAsRead() {
        if (unreadCount === 0 || actionLoading) return;

        setActionLoading(true);
        setError("");
        setNotice("");

        try {
            await notificationRequest("/read-all", {
                method: "PATCH",
            });

            setNotifications((items) =>
                items.map((item) => ({
                    ...item,
                    unread: false,
                }))
            );

            setNotice("All notifications marked as read.");
        } catch (err) {
            setError(err.message || "Unable to mark all as read.");
            await loadFromDatabase(false);
        } finally {
            setActionLoading(false);
        }
    }

    async function clearAll() {
        if (notifications.length === 0 || actionLoading) return;

        const confirmed = window.confirm(
            "Are you sure you want to permanently delete all admin notifications?"
        );

        if (!confirmed) return;

        setActionLoading(true);
        setError("");
        setNotice("");

        try {
            await notificationRequest("", {
                method: "DELETE",
            });

            setNotifications([]);
            setNotice("All notifications have been cleared.");
        } catch (err) {
            setError(err.message || "Unable to clear notifications.");
            await loadFromDatabase(false);
        } finally {
            setActionLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-900 transition-colors dark:bg-[#0b1728] dark:text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl space-y-6">
                {/* Page heading */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                            <Link
                                href="/admin"
                                className="hover:text-[#034361] dark:hover:text-[#D4AF37]"
                            >
                                Dashboard
                            </Link>
                            <span>/</span>
                            <span>Notifications</span>
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                            All Notifications
                        </h1>

                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            View and manage your TALPLACE admin updates.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => loadFromDatabase(true)}
                            disabled={refreshing}
                            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:opacity-50 dark:border-white/10 dark:bg-[#102033] dark:hover:bg-white/10"
                        >
                            <RefreshCw
                                size={16}
                                className={refreshing ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>

                        <button
                            type="button"
                            onClick={markAllAsRead}
                            disabled={unreadCount === 0 || actionLoading}
                            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-[#102033] dark:hover:bg-white/10"
                        >
                            <CheckCheck size={17} />
                            Mark all as read
                        </button>

                        <button
                            type="button"
                            onClick={clearAll}
                            disabled={notifications.length === 0 || actionLoading}
                            className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-500/20 dark:bg-[#102033] dark:hover:bg-red-500/10"
                        >
                            <Trash2 size={16} />
                            Clear all
                        </button>
                    </div>
                </div>

                {/* Feedback */}
                {error && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
                    >
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => loadFromDatabase(true)}
                            className="font-bold underline"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {notice && (
                    <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                    >
                        {notice}
                    </div>
                )}

                {/* Summary cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033]">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                Total notifications
                            </span>
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#034361] dark:bg-blue-500/10 dark:text-blue-300">
                                <Bell size={20} />
                            </span>
                        </div>
                        <p className="mt-3 text-3xl font-extrabold">
                            {notifications.length}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Loaded from the database
                        </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033]">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                Unread
                            </span>
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
                                <Inbox size={20} />
                            </span>
                        </div>
                        <p className="mt-3 text-3xl font-extrabold">
                            {unreadCount}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Awaiting your attention
                        </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033]">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                Read
                            </span>
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                                <Check size={20} />
                            </span>
                        </div>
                        <p className="mt-3 text-3xl font-extrabold">
                            {readCount}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Already reviewed
                        </p>
                    </div>
                </div>

                {/* Notification list */}
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#102033]">
                    <div className="flex flex-col gap-4 border-b border-gray-100 p-4 dark:border-white/10 sm:p-5">
                        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                            <div>
                                <h2 className="text-lg font-bold">
                                    Notification history
                                </h2>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    Select any notification to open its related page.
                                </p>
                            </div>

                            <div className="relative w-full md:max-w-xs">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search notifications..."
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#034361] dark:border-white/10 dark:bg-[#0b1728] dark:focus:border-[#D4AF37]"
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {[
                                {
                                    id: "all",
                                    label: "All",
                                    count: notifications.length,
                                },
                                {
                                    id: "unread",
                                    label: "Unread",
                                    count: unreadCount,
                                },
                                {
                                    id: "read",
                                    label: "Read",
                                    count: readCount,
                                },
                            ].map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setFilter(item.id)}
                                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                                        filter === item.id
                                            ? "bg-[#034361] text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
                                    }`}
                                >
                                    {item.label}
                                    <span className="ml-2 opacity-75">
                                        {item.count}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {!loaded ? (
                        <div className="p-12 text-center text-sm text-gray-500">
                            Loading notifications...
                        </div>
                    ) : filteredNotifications.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-white/5">
                                <Bell size={28} />
                            </div>

                            <h3 className="mt-4 text-lg font-bold">
                                {notifications.length === 0
                                    ? "No notifications yet"
                                    : "No notifications found"}
                            </h3>

                            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500 dark:text-gray-400">
                                {notifications.length === 0
                                    ? "New platform updates will appear here when they arrive."
                                    : "Try changing the filter or using a different search."}
                            </p>

                            {(filter !== "all" || search) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFilter("all");
                                        setSearch("");
                                    }}
                                    className="mt-4 text-sm font-bold text-[#034361] hover:underline dark:text-[#D4AF37]"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div>
                            {filteredNotifications.map((item) => {
                                const Icon = getIcon(item.type);

                                return (
                                    <Link
                                        key={item.id}
                                        href={getNotificationHref(item)}
                                        onClick={() => {
                                            if (item.unread) {
                                                markAsRead(item.id);
                                            }
                                        }}
                                        className={`group flex items-start gap-3 border-b border-gray-100 p-4 transition last:border-b-0 hover:bg-gray-50 dark:border-white/5 dark:hover:bg-white/[0.04] sm:gap-4 sm:p-5 ${
                                            item.unread
                                                ? "bg-[#034361]/[0.035] dark:bg-white/[0.025]"
                                                : ""
                                        }`}
                                    >
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-[#034361] dark:bg-white/10 dark:text-[#D4AF37]">
                                            <Icon size={20} />
                                        </span>

                                        <span className="min-w-0 flex-1">
                                            <span className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold text-gray-900 dark:text-white sm:text-base">
                                                    {item.title}
                                                </span>

                                                {item.unread && (
                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                                                        Unread
                                                    </span>
                                                )}

                                                {item.priority && (
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${priorityClass(item.priority)}`}
                                                    >
                                                        {item.priority}
                                                    </span>
                                                )}
                                            </span>

                                            <span className="mt-1 block text-sm leading-6 text-gray-600 dark:text-gray-400">
                                                {item.message}
                                            </span>

                                            <span className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                                                <span className="flex items-center gap-1">
                                                    <Clock size={13} />
                                                    {formatTime(item.createdAt)}
                                                </span>

                                                <span className="capitalize">
                                                    {(item.type || "system").replace(
                                                        /[-_]/g,
                                                        " "
                                                    )}
                                                </span>
                                            </span>
                                        </span>

                                        <ArrowUpRight
                                            size={18}
                                            className="mt-1 shrink-0 text-gray-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#034361] dark:group-hover:text-[#D4AF37]"
                                        />
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
