
const crypto = require("node:crypto");
const pool = require("../db/pool.cjs");

const VALID_TYPES = new Set([
  "property",
  "user",
  "message",
  "review",
  "verification",
  "inspection",
  "report",
  "misconduct",
  "content",
  "security",
  "system",
]);

const VALID_PRIORITIES = new Set([
  "critical",
  "high",
  "medium",
  "low",
]);

async function createAdminNotification(
  {
    title,
    message,
    type = "system",
    priority = "medium",
    href = "/admin",
    relatedId = null,
    relatedType = null,
  },
  db = pool
) {
  if (!title?.trim() || !message?.trim()) {
    throw new Error("Notification title and message are required.");
  }

  if (!VALID_TYPES.has(type) || !VALID_PRIORITIES.has(priority)) {
    throw new Error("Invalid notification type or priority.");
  }

  if (
    typeof href !== "string" ||
    !href.startsWith("/admin") ||
    href.startsWith("//") ||
    href.includes("\\")
  ) {
    throw new Error("Invalid notification destination.");
  }

  const id = crypto.randomUUID();

  const result = await db.query(
    `INSERT INTO public."AdminNotifications" (
      "id",
      "title",
      "message",
      "type",
      "priority",
      "href",
      "relatedId",
      "relatedType",
      "unread",
      "createdAt"
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, NOW())
    RETURNING *`,
    [
      id,
      title.trim().slice(0, 200),
      message.trim().slice(0, 5000),
      type,
      priority,
      href,
      relatedId,
      relatedType,
    ]
  );

  return result.rows[0];
}

module.exports = { createAdminNotification };
