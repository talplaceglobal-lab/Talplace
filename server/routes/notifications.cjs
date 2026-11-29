
const express = require("express");
const crypto = require("crypto");
const pool = require("../db/pool.cjs");

const router = express.Router();

let tableReady;

async function ensureNotificationTable() {
  if (!tableReady) {
    tableReady = pool.query(`
      CREATE TABLE IF NOT EXISTS public."UserNotification" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
        "type" TEXT NOT NULL DEFAULT 'general',
        "title" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "href" TEXT NOT NULL DEFAULT '/notifications',
        "readAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS "UserNotification_user_created_idx"
      ON public."UserNotification" ("userId", "createdAt" DESC);

      CREATE INDEX IF NOT EXISTS "UserNotification_user_unread_idx"
      ON public."UserNotification" ("userId", "readAt");
    `).catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
}

function requireUser(req, res, next) {
  if (!req.session?.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Please log in to view your notifications.",
    });
  }

  next();
}

function formatNotification(row) {
  const createdAt = new Date(row.createdAt);

  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    href: row.href,
    unread: !row.readAt,
    readAt: row.readAt,
    createdAt: createdAt.toISOString(),
    time: createdAt.toLocaleString("en", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  };
}

// GET /api/notifications
router.get("/", requireUser, async (req, res) => {
  try {
    await ensureNotificationTable();

    const result = await pool.query(
      `SELECT "id", "type", "title", "message", "href",
              "readAt", "createdAt"
       FROM public."UserNotification"
       WHERE "userId" = $1
       ORDER BY "createdAt" DESC
       LIMIT 100`,
      [req.session.user.id]
    );

    return res.json({
      success: true,
      notifications: result.rows.map(formatNotification),
      unreadCount: result.rows.filter((row) => !row.readAt).length,
    });
  } catch (error) {
    console.error("Load notifications failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load notifications.",
    });
  }
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", requireUser, async (req, res) => {
  try {
    await ensureNotificationTable();

    const result = await pool.query(
      `UPDATE public."UserNotification"
       SET "readAt" = COALESCE("readAt", NOW())
       WHERE "id" = $1 AND "userId" = $2
       RETURNING "id", "type", "title", "message", "href",
                 "readAt", "createdAt"`,
      [req.params.id, req.session.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.json({
      success: true,
      notification: formatNotification(result.rows[0]),
    });
  } catch (error) {
    console.error("Mark notification read failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
});

// PATCH /api/notifications/read-all
router.patch("/read-all", requireUser, async (req, res) => {
  try {
    await ensureNotificationTable();

    const result = await pool.query(
      `UPDATE public."UserNotification"
       SET "readAt" = NOW()
       WHERE "userId" = $1 AND "readAt" IS NULL`,
      [req.session.user.id]
    );

    return res.json({
      success: true,
      updatedCount: result.rowCount,
    });
  } catch (error) {
    console.error("Mark all notifications read failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to mark notifications as read.",
    });
  }
});

// Internal helper for other backend routes to create notifications.
// Usage: await notificationsRouter.createForUser(userId, {...})
router.createForUser = async function createForUser(userId, notification) {
  if (!userId) throw new Error("A recipient user ID is required.");

  const type =
    typeof notification?.type === "string"
      ? notification.type.trim().slice(0, 50)
      : "general";

  const title =
    typeof notification?.title === "string"
      ? notification.title.trim()
      : "";

  const message =
    typeof notification?.message === "string"
      ? notification.message.trim()
      : "";

  const href =
    typeof notification?.href === "string" &&
    notification.href.startsWith("/") &&
    !notification.href.startsWith("//")
      ? notification.href.slice(0, 500)
      : "/notifications";

  if (!title || !message) {
    throw new Error("Notification title and message are required.");
  }

  await ensureNotificationTable();

  const result = await pool.query(
    `INSERT INTO public."UserNotification"
       ("id", "userId", "type", "title", "message", "href")
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING "id", "type", "title", "message", "href",
               "readAt", "createdAt"`,
    [
      crypto.randomUUID(),
      userId,
      type || "general",
      title.slice(0, 200),
      message.slice(0, 2000),
      href,
    ]
  );

  return formatNotification(result.rows[0]);
};

module.exports = router;
