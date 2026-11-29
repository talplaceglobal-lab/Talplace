
export const NOTIFICATIONS_STORAGE_KEY = "talplace-admin-notifications";

export const initialNotifications = [
  {
    id: "notification-1",
    title: "New property submitted",
    message: "A property has been submitted and is awaiting review.",
    type: "property",
    href: "/admin/properties",
    createdAt: Date.now(),
    unread: true,
  },
  {
    id: "notification-2",
    title: "New user registered",
    message: "A new user has joined TALPLACE.",
    type: "user",
    href: "/admin/users",
    createdAt: Date.now() - 5 * 60 * 1000,
    unread: true,
  },
  {
    id: "notification-3",
    title: "New support request",
    message: "A customer has submitted a support request.",
    type: "message",
    href: "/admin/reports",
    createdAt: Date.now() - 20 * 60 * 1000,
    unread: true,
  },
  {
    id: "notification-4",
    title: "New agent review",
    message: "A new review has been submitted for an agent.",
    type: "review",
    href: "/admin/agents",
    createdAt: Date.now() - 60 * 60 * 1000,
    unread: false,
  },
  {
    id: "notification-5",
    title: "Pending property review",
    message: "Remember to review pending property listings.",
    type: "system",
    href: "/admin/properties",
    createdAt: Date.now() - 24 * 60 * 60 * 1000,
    unread: false,
  },
];

export function loadNotifications() {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : initialNotifications;
    }

    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(initialNotifications)
    );

    return initialNotifications;
  } catch {
    return initialNotifications;
  }
}

export function saveNotifications(notifications) {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(notifications)
    );

    // Notify other components in this same browser tab.
    window.dispatchEvent(new Event("talplace-notifications-updated"));
  } catch (error) {
    console.error("Could not save notifications:", error);
  }
}

export function getNotificationHref(notification) {
  return notification.href || "/admin";
}
