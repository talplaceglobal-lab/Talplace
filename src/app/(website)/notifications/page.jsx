
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Bell,
  BellRing,
  Building2,
  CalendarDays,
  Check,
  MessageCircle,
  Sparkles,
  Newspaper,
  Package,
  RefreshCw,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const getIcon = (type) => {
  switch (type) {
    case "property":
      return <Building2 size={20} />;
    case "message":
      return <MessageCircle size={20} />;
    case "inspection":
      return <CalendarDays size={20} />;
    case "saved":
      return <Sparkles size={20} />;
    case "news":
      return <Newspaper size={20} />;
    case "event":
      return <CalendarDays size={20} />;
    case "package":
      return <Package size={20} />;
    default:
      return <BellRing size={20} />;
  }
};

const getDestinationText = (type) => {
  switch (type) {
    case "property":
    case "saved":
      return "View property";
    case "message":
      return "Open conversation";
    case "inspection":
      return "View inspection";
    case "news":
      return "Read news";
    case "event":
      return "View event";
    case "package":
      return "View package";
    default:
      return "View notification";
  }
};

const getRelativeTime = (dateValue) => {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );

  if (seconds < 60) return "Just now";

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)} min ago`;
  }

  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)} hr${
      Math.floor(seconds / 3600) === 1 ? "" : "s"
    } ago`;
  }

  if (seconds < 604800) {
    return `${Math.floor(seconds / 86400)} day${
      Math.floor(seconds / 86400) === 1 ? "" : "s"
    } ago`;
  }

  return date.toLocaleDateString();
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingAll, setUpdatingAll] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = notifications.filter(
    (notification) => notification.unread
  ).length;

  // ==========================================
  // LOAD NOTIFICATIONS
  // ==========================================

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/notifications`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to load notifications."
        );
      }

      setNotifications(
        (Array.isArray(data.notifications) ? data.notifications : []).map(
          (notification) => ({
            ...notification,
            unread: Boolean(notification.unread),
            href: notification.href || "/notifications",
          })
        )
      );
    } catch (err) {
      setError(
        err.message ||
          "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // ==========================================
  // MARK SINGLE NOTIFICATION AS READ
  // ==========================================

  const markAsRead = async (id) => {
    const selected = notifications.find(
      (notification) => notification.id === id
    );

    if (!selected?.unread) return;

    // Update interface immediately.
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, unread: false }
          : notification
      )
    );

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${encodeURIComponent(id)}/read`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to mark notification as read."
        );
      }
    } catch (err) {
      // Restore unread state if saving failed.
      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, unread: true }
            : notification
        )
      );

      console.error("Mark notification as read:", err);
    }
  };

  // ==========================================
  // MARK ALL NOTIFICATIONS AS READ
  // ==========================================

  const markAllAsRead = async () => {
    if (unreadCount === 0 || updatingAll) return;

    const previousNotifications = notifications;

    setUpdatingAll(true);

    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        unread: false,
      }))
    );

    try {
      const response = await fetch(
        `${API_URL}/api/notifications/read-all`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to mark all notifications as read."
        );
      }
    } catch (err) {
      setNotifications(previousNotifications);
      setError(err.message || "Unable to update notifications.");
    } finally {
      setUpdatingAll(false);
    }
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <main className="min-h-screen w-full bg-[#f4f7f9] text-[#263238] transition-colors duration-300 dark:bg-[#071521] dark:text-gray-100">

      {/* HEADER */}

      <header className="border-b border-[#dce5ea] bg-white pt-5 transition-colors duration-300 dark:border-slate-800 dark:bg-[#0d1b2a]">

        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

          <div className="flex min-w-0 items-center gap-3">

            <Link
              href="/"
              aria-label="Back to home"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dce5ea] text-[#034361] transition hover:border-[#c9a227] hover:bg-[#fffaf0] dark:border-slate-700 dark:text-sky-400 dark:hover:border-[#c9a227] dark:hover:bg-slate-800"
            >
              <ArrowLeft size={19} strokeWidth={2.5} />
            </Link>

            <div className="min-w-0">

              <div className="flex flex-wrap items-center gap-2">

                <h1 className="text-xl font-black text-[#01163f] dark:text-white sm:text-2xl">
                  Notifications
                </h1>

                {unreadCount > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#c9a227] px-1.5 text-[10px] font-black text-white">
                    {unreadCount}
                  </span>
                )}

              </div>

              <p className="mt-0.5 text-xs font-medium text-[#718596] dark:text-slate-400 sm:text-sm">
                Stay updated with your TALPLACE activity.
              </p>

            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={updatingAll}
              className="hidden items-center gap-2 rounded-xl bg-[#034361] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#01163f] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-700 dark:hover:bg-sky-600 sm:flex"
            >
              <Check size={15} />
              {updatingAll ? "Updating..." : "Mark all as read"}
            </button>
          )}

        </div>
      </header>

      {/* CONTENT */}

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* SECTION HEADER */}

        <div className="mb-5 flex items-center justify-between gap-3">

          <div>

            <p className="text-sm font-bold text-[#263238] dark:text-white">
              All notifications
            </p>

            <p className="mt-1 text-xs text-[#718596] dark:text-slate-400">
              {notifications.length} notifications
              {unreadCount > 0 && ` • ${unreadCount} unread`}
            </p>

          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={updatingAll}
              className="flex items-center gap-1.5 text-xs font-bold text-[#034361] disabled:opacity-60 dark:text-sky-400 sm:hidden"
            >
              <Check size={14} />
              Mark all read
            </button>
          )}

        </div>

        {/* ERROR STATE */}

        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={loadNotifications}
              className="inline-flex items-center gap-1.5 font-bold"
            >
              <RefreshCw size={14} />
              Try again
            </button>
          </div>
        )}

        {/* NOTIFICATION LIST */}

        <div className="overflow-hidden rounded-2xl border border-[#dce5ea] bg-white shadow-[0_10px_35px_rgba(1,22,63,0.06)] transition-colors duration-300 dark:border-slate-800 dark:bg-[#0d1b2a] dark:shadow-[0_10px_35px_rgba(0,0,0,0.25)]">

          {loading ? (

            /* LOADING STATE */

            <div className="space-y-4 p-6">

              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse gap-4"
                >
                  <div className="h-12 w-12 shrink-0 rounded-xl bg-[#eef2f5] dark:bg-slate-800" />

                  <div className="flex-1 space-y-3 py-1">

                    <div className="h-3 w-1/3 rounded bg-[#eef2f5] dark:bg-slate-800" />

                    <div className="h-3 w-full rounded bg-[#eef2f5] dark:bg-slate-800" />

                    <div className="h-3 w-2/3 rounded bg-[#eef2f5] dark:bg-slate-800" />

                  </div>
                </div>
              ))}

            </div>

          ) : notifications.length > 0 ? (

            /* NOTIFICATION ITEMS */

            notifications.map((notification) => (

              <Link
                key={notification.id}
                href={notification.href}
                onClick={() => markAsRead(notification.id)}
                className={`group flex w-full gap-3 border-b border-[#edf1f3] p-4 text-left transition last:border-b-0 sm:gap-4 sm:p-5 ${
                  notification.unread
                    ? "bg-[#fffdf6] dark:bg-[#172b3d]"
                    : "bg-white dark:bg-[#0d1b2a]"
                } hover:bg-[#f8fafb] dark:border-slate-800 dark:hover:bg-[#1b3044]`}
              >

                {/* ICON */}

                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition sm:h-12 sm:w-12 ${
                    notification.unread
                      ? "bg-[#fff4cf] text-[#a88416] dark:bg-amber-400/15 dark:text-amber-400"
                      : "bg-[#eef4f8] text-[#034361] dark:bg-sky-400/10 dark:text-sky-400"
                  }`}
                >
                  {getIcon(notification.type)}
                </div>

                {/* CONTENT */}

                <div className="min-w-0 flex-1">

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex min-w-0 items-center gap-2">

                      <h2
                        className={`text-sm sm:text-base ${
                          notification.unread
                            ? "font-black text-[#01163f] dark:text-white"
                            : "font-bold text-[#263238] dark:text-slate-200"
                        }`}
                      >
                        {notification.title}
                      </h2>

                      {notification.unread && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#c9a227]" />
                      )}

                    </div>

                    <span className="shrink-0 text-[10px] font-medium text-[#91a0aa] dark:text-slate-500 sm:text-xs">
                      {getRelativeTime(notification.createdAt)}
                    </span>

                  </div>

                  <p className="mt-1.5 max-w-3xl text-xs leading-5 text-[#718596] dark:text-slate-400 sm:text-sm sm:leading-6">
                    {notification.message}
                  </p>

                  <div className="mt-2 flex items-center gap-1">

                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#034361] dark:text-sky-400">
                      {getDestinationText(notification.type)}
                    </span>

                    <span className="text-xs text-[#c9a227]">
                      →
                    </span>

                  </div>

                </div>

              </Link>

            ))

          ) : (

            /* EMPTY STATE */

            <div className="px-6 py-20 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1f5f7] dark:bg-slate-800">

                <Bell
                  size={26}
                  strokeWidth={1.8}
                  className="text-[#9aa8b0] dark:text-slate-500"
                />

              </div>

              <h2 className="mt-4 text-sm font-bold text-[#263238] dark:text-white">
                No notifications
              </h2>

              <p className="mt-1 text-xs text-[#91a0aa] dark:text-slate-400">
                You're all caught up.
              </p>

            </div>

          )}

        </div>

      </div>

    </main>
  );
}
