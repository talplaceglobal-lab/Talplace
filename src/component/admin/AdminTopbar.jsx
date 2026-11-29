
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Moon,
  Sun,
  Bell,
  Maximize,
  Settings,
  Menu,
  X,
  CheckCheck,
  Trash2,
  Building2,
  Users,
  MessageSquare,
  Star,
  AlertCircle,
  Clock,
  ShieldCheck,
  CalendarDays,
  FileText,
  RefreshCw,
} from "lucide-react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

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
      return FileText;
    default:
      return AlertCircle;
  }
}

function toTimestamp(value) {
  if (value == null) return 0;

  if (typeof value === "number") {
    // Support both Unix milliseconds and Unix seconds.
    return value < 1e12 ? value * 1000 : value;
  }

  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatTime(value) {
  const timestamp = toTimestamp(value);

  if (!timestamp) return "Recently";

  const minutes = Math.floor(
    Math.max(0, Date.now() - timestamp) / 60000
  );

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d ago`;

  return new Date(timestamp).toLocaleDateString();
}

function getNotificationHref(item) {
  const allowedFallbacks = {
    property: "/admin/properties",
    user: "/admin/users",
    message: "/admin/support",
    review: "/admin/settings/reviews",
    verification: "/admin/verification",
    inspection: "/admin/inspection",
    report: "/admin/misconduct-reports",
    misconduct: "/admin/misconduct-reports",
    content: "/admin/settings/blog",
    security: "/admin",
    system: "/admin",
  };

  const href = item?.href;

  // Only allow internal admin destinations.
  if (
    typeof href === "string" &&
    href.startsWith("/admin") &&
    !href.startsWith("//") &&
    !href.includes("\\")
  ) {
    return href;
  }

  return allowedFallbacks[item?.type] || "/admin/notifications";
}

function normalizeNotification(item) {
  return {
    ...item,
    unread:
      typeof item.unread === "boolean"
        ? item.unread
        : item.unread === true || item.unread === "true",
    createdAt: item.createdAt || item.created_at || null,
  };
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || data.message || `Request failed (${response.status})`
    );
  }

  return data;
}

export default function AdminTopbar({ onMenuClick }) {
  const [theme, setTheme] = useState("dark");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationError, setNotificationError] = useState("");
  const [notificationActionLoading, setNotificationActionLoading] =
    useState(false);

  const [adminProfile, setAdminProfile] = useState({
    name: "Administrator",
    email: "admin@talplace.com",
    photo: "",
  });

  const notificationRef = useRef(null);
  const requestInProgressRef = useRef(false);

  const unreadCount = notifications.filter((item) => item.unread).length;

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const searchRef = useRef(null);

  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError("");
      return;
    }

    let cancelled = false;

    const controller = new AbortController();

    const timeoutId = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");

      try {
        const response = await fetch(
          `/api/admin/search?q=${encodeURIComponent(query)}`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Search failed.");
        }

        if (!cancelled) {
          setSearchResults(
            Array.isArray(data.results) ? data.results : []
          );
        }
      } catch (error) {
        if (error.name !== "AbortError" && !cancelled) {
          setSearchError(error.message || "Unable to search.");
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [searchQuery]);

  const fetchNotifications = useCallback(async (showLoading = false) => {
    if (requestInProgressRef.current) return;

    requestInProgressRef.current = true;

    if (showLoading) {
      setNotificationsLoading(true);
    }

    try {
      const data = await apiRequest("/api/admin/notifications");

      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data.notifications)
          ? data.notifications
          : Array.isArray(data.data)
            ? data.data
            : [];

      setNotifications(rows.map(normalizeNotification));
      setNotificationError("");
    } catch (error) {
      console.error("Failed to load admin notifications:", error);
      setNotificationError(error.message || "Unable to load notifications.");
    } finally {
      requestInProgressRef.current = false;
      setNotificationsLoading(false);
    }
  }, []);

  // Load theme and profile settings.
  useEffect(() => {
    try {
      const savedTheme =
        localStorage.getItem("talplace-admin-theme") || "dark";

      setTheme(savedTheme);

      document.documentElement.classList.toggle(
        "dark",
        savedTheme === "dark"
      );
    } catch {
      // Use the default theme if local storage is unavailable.
    }

    function loadProfile() {
      try {
        const saved = localStorage.getItem("talplace-admin-profile");

        if (saved) {
          setAdminProfile((previous) => ({
            ...previous,
            ...JSON.parse(saved),
          }));
        }
      } catch {
        // Keep the default profile.
      }
    }

    loadProfile();

    window.addEventListener(
      "talplace-admin-profile-updated",
      loadProfile
    );
    window.addEventListener("storage", loadProfile);

    return () => {
      window.removeEventListener(
        "talplace-admin-profile-updated",
        loadProfile
      );
      window.removeEventListener("storage", loadProfile);
    };
  }, []);

  // Load from the backend and refresh periodically.
  useEffect(() => {
    fetchNotifications(true);

    const interval = window.setInterval(() => {
      fetchNotifications(false);
    }, 20000);

    function handleNotificationUpdate() {
      fetchNotifications(false);
    }

    window.addEventListener(
      "talplace-notifications-updated",
      handleNotificationUpdate
    );

    return () => {
      window.clearInterval(interval);
      window.removeEventListener(
        "talplace-notifications-updated",
        handleNotificationUpdate
      );
    };
  }, [fetchNotifications]);

  // Close the dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setNotificationOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function markAsRead(id) {
    const previous = notifications;

    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, unread: false } : item
      )
    );

    try {
      await apiRequest(
        `/api/admin/notifications/${encodeURIComponent(id)}/read`,
        { method: "PATCH" }
      );

      window.dispatchEvent(
        new Event("talplace-notifications-updated")
      );
    } catch (error) {
      setNotifications(previous);
      setNotificationError(error.message || "Unable to mark as read.");
    }
  }

  async function markAllAsRead() {
    if (!unreadCount || notificationActionLoading) return;

    const previous = notifications;

    setNotificationActionLoading(true);
    setNotifications((current) =>
      current.map((item) => ({ ...item, unread: false }))
    );

    try {
      await apiRequest("/api/admin/notifications/read-all", {
        method: "PATCH",
      });

      window.dispatchEvent(
        new Event("talplace-notifications-updated")
      );
    } catch (error) {
      setNotifications(previous);
      setNotificationError(
        error.message || "Unable to mark all notifications as read."
      );
    } finally {
      setNotificationActionLoading(false);
    }
  }




  useEffect(() => {
    let cancelled = false;

    async function fetchAdminProfile() {
      try {
        const response = await fetch("/api/admin/profile", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (response.ok && data.success && !cancelled) {
          setAdminProfile({
            name: data.profile?.name || "Administrator",
            photo: data.profile?.photo || "",
          });
        }
      } catch (error) {
        console.error("Failed to load admin profile:", error);
      }
    }

    fetchAdminProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  async function clearAll() {
    if (!notifications.length || notificationActionLoading) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete all notifications?"
    );

    if (!confirmed) return;

    const previous = notifications;
    setNotificationActionLoading(true);
    setNotifications([]);

    try {
      await apiRequest("/api/admin/notifications", {
        method: "DELETE",
      });

      window.dispatchEvent(
        new Event("talplace-notifications-updated")
      );
    } catch (error) {
      setNotifications(previous);
      setNotificationError(
        error.message || "Unable to clear notifications."
      );
    } finally {
      setNotificationActionLoading(false);
    }
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";

    setTheme(next);

    try {
      localStorage.setItem("talplace-admin-theme", next);
    } catch {
      // Theme still applies for the current session.
    }

    document.documentElement.classList.toggle("dark", next === "dark");
  }

  const sortedNotifications = [...notifications].sort(
    (a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt)
  );


  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setSearchOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);



  return (
    <header className="sticky top-0 z-30 flex h-[86px] items-center gap-3 border-b border-gray-200 bg-white px-4 text-gray-900 shadow-sm transition-colors dark:border-white/10 dark:bg-[#0b1728] dark:text-white sm:gap-4 sm:px-6">
      <button
        type="button"
        aria-label="Open menu"
        onClick={onMenuClick}
        className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-white/10 lg:hidden"
      >
        <Menu size={21} />
      </button>


      <div
        ref={searchRef}
        className="relative hidden w-full max-w-[350px] sm:block"
      >
        <div className="flex items-center gap-3 rounded-full bg-gray-100 px-4 py-2.5 dark:bg-[#102033]">
          <Search size={18} className="shrink-0 text-gray-500" />

          <input
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setSearchOpen(false);
              }

              if (event.key === "Enter" && searchResults.length > 0) {
                window.location.href = searchResults[0].href;
              }
            }}
            placeholder="Search users, properties..."
            aria-label="Search admin records"
            aria-expanded={searchOpen}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-500"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSearchResults([]);
                setSearchOpen(false);
              }}
              aria-label="Clear search"
              className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {searchOpen && searchQuery.trim().length >= 2 && (
          <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 max-h-[420px] overflow-y-auto rounded-xl border border-gray-200 bg-white py-2 shadow-xl dark:border-white/10 dark:bg-[#102033]">
            {searchLoading ? (
              <p className="px-4 py-5 text-center text-sm text-gray-500">
                Searching records...
              </p>
            ) : searchError ? (
              <p className="px-4 py-5 text-sm text-red-500">
                {searchError}
              </p>
            ) : searchResults.length === 0 ? (
              <p className="px-4 py-5 text-center text-sm text-gray-500">
                No matching records found.
              </p>
            ) : (
              <>
                <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Search results ({searchResults.length})
                </p>

                {searchResults.map((result) => (
                  <Link
                    key={`${result.type}-${result.id}`}
                    href={result.href}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                    }}
                    className="flex items-start gap-3 px-4 py-3 transition hover:bg-gray-100 dark:hover:bg-white/5"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#034361]/10 text-[#034361] dark:bg-white/10 dark:text-[#D4AF37]">
                      <Search size={16} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">
                        {result.title}
                      </span>

                      <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400">
                        {result.subtitle || "No additional details"}
                      </span>

                      <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-white/10 dark:text-gray-300">
                        {result.type}
                      </span>
                    </span>

                    <ArrowUpRight
                      size={15}
                      className="mt-1 shrink-0 text-gray-400"
                    />
                  </Link>
                ))}
              </>
            )}
          </div>
        )}
      </div>


      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        {/* Theme switch */}
        <button
          type="button"
          onClick={toggleTheme}
          role="switch"
          aria-checked={theme === "dark"}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          className={`relative hidden h-9 w-[68px] shrink-0 items-center rounded-full border p-1 transition-colors duration-300 sm:flex ${theme === "dark"
            ? "border-[#29445A] bg-[#102033]"
            : "border-gray-200 bg-gray-100"
            }`}
        >
          <span className="absolute left-[9px]">
            <Moon
              size={15}
              className={
                theme === "dark" ? "text-[#D4AF37]" : "text-gray-400"
              }
            />
          </span>

          <span className="absolute right-[9px]">
            <Sun
              size={15}
              className={
                theme === "light" ? "text-amber-500" : "text-gray-500"
              }
            />
          </span>

          <span
            className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full shadow-md transition-transform duration-300 ${theme === "dark"
              ? "translate-x-0 bg-[#034361] text-white"
              : "translate-x-[32px] bg-white text-amber-500"
              }`}
          >
            {theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
          </span>
        </button>

        {/* Notifications dropdown */}
        <div className="relative" ref={notificationRef}>
          <button
            type="button"
            onClick={() => {
              const next = !notificationOpen;
              setNotificationOpen(next);

              if (next) {
                fetchNotifications(false);
              }
            }}
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notificationOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 hover:text-[#034361] dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-[#D4AF37]"
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-extrabold text-white dark:border-[#0b1728]">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="absolute right-0 top-[calc(100%+14px)] z-50 flex max-h-[min(560px,calc(100dvh-110px))] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]"
            >
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4 dark:border-white/10">
                <div>
                  <h2 className="font-extrabold text-gray-900 dark:text-white">
                    Notifications
                  </h2>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {unreadCount
                      ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                      : "You're all caught up"}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => fetchNotifications(true)}
                    disabled={notificationsLoading}
                    aria-label="Refresh notifications"
                    title="Refresh notifications"
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-white/10"
                  >
                    <RefreshCw
                      size={16}
                      className={notificationsLoading ? "animate-spin" : ""}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setNotificationOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {notificationError && (
                <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                  <p>{notificationError}</p>
                  <button
                    type="button"
                    onClick={() => fetchNotifications(true)}
                    className="mt-1 font-bold underline"
                  >
                    Try again
                  </button>
                </div>
              )}

              {notifications.length > 0 && (
                <div className="flex justify-between border-b border-gray-100 px-4 py-3 dark:border-white/10">
                  <button
                    type="button"
                    disabled={unreadCount === 0 || notificationActionLoading}
                    onClick={markAllAsRead}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#034361] hover:underline disabled:opacity-40 dark:text-[#D4AF37]"
                  >
                    <CheckCheck size={15} />
                    Mark all as read
                  </button>

                  <button
                    type="button"
                    disabled={notificationActionLoading}
                    onClick={clearAll}
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-500 disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                    Clear all
                  </button>
                </div>
              )}

              <div className="min-h-0 flex-1 overflow-y-auto">
                {notificationsLoading && notifications.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <RefreshCw
                      size={24}
                      className="mx-auto mb-3 animate-spin text-gray-400"
                    />
                    <p className="text-sm text-gray-500">
                      Loading notifications...
                    </p>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <Bell size={28} className="mx-auto mb-3 text-gray-400" />
                    <p className="font-semibold text-gray-800 dark:text-white">
                      No notifications
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      New updates will appear here.
                    </p>
                  </div>
                ) : (
                  sortedNotifications.map((item) => {
                    const Icon = getIcon(item.type);

                    return (
                      <Link
                        key={item.id}
                        href={getNotificationHref(item)}
                        onClick={() => {
                          if (item.unread) {
                            markAsRead(item.id);
                          }

                          setNotificationOpen(false);
                        }}
                        className={`flex gap-3 border-b border-gray-100 px-4 py-4 transition hover:bg-gray-50 dark:border-white/5 dark:hover:bg-white/[0.06] ${item.unread
                          ? "bg-[#034361]/[0.045] dark:bg-white/[0.035]"
                          : ""
                          }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-[#034361] dark:bg-white/10 dark:text-[#D4AF37]">
                          <Icon size={19} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-sm font-bold text-gray-900 dark:text-white">
                              {item.title}
                            </span>

                            {item.unread && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C9A227]" />
                            )}
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-gray-600 dark:text-gray-400">
                            {item.message}
                          </span>

                          <span className="mt-2 flex items-center gap-1 text-[11px] text-gray-400">
                            <Clock size={12} />
                            {formatTime(item.createdAt)}
                          </span>
                        </span>
                      </Link>
                    );
                  })
                )}
              </div>

              <div className="border-t border-gray-100 bg-gray-50 px-5 py-3 text-center dark:border-white/10 dark:bg-[#0b1728]">
                <Link
                  href="/admin/notifications"
                  onClick={() => setNotificationOpen(false)}
                  className="text-sm font-bold text-[#034361] hover:underline dark:text-[#D4AF37]"
                >
                  See all notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Fullscreen */}
        <button
          type="button"
          aria-label="Fullscreen"
          title="Fullscreen"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen?.();
            } else {
              document.exitFullscreen?.();
            }
          }}
          className="hidden h-10 w-10 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10 sm:flex"
        >
          <Maximize size={19} />
        </button>

        {/* Admin profile */}
        <Link
          href="/admin/profile"
          aria-label="View and edit admin profile"
          className="hidden items-center gap-2 border-l border-gray-200 pl-4 transition hover:opacity-80 dark:border-white/10 sm:flex"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#034361] font-bold text-white">
            {adminProfile.photo ? (
              <img
                src={adminProfile.photo}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              (adminProfile.name || "A").charAt(0).toUpperCase()
            )}
          </div>

          <div className="max-w-[160px]">
            <p className="truncate text-sm font-semibold">
              {adminProfile.name || "Administrator"}
            </p>
            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
              Administrator
            </p>
          </div>
        </Link>

        <Link
          href="/admin/settings"
          onClick={() => setNotificationOpen(false)}
          aria-label="Settings"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
        >
          <Settings size={20} />
        </Link>
      </div>
    </header>
  );
}
