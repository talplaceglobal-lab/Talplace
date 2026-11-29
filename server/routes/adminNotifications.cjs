
const express = require("express");
const { randomUUID } = require("node:crypto");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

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

// Only authenticated administrators can use these endpoints.
router.use(requireAdmin);

function toNotification(row) {
    return {
        id: row.id,
        title: row.title,
        message: row.message,
        type: row.type,
        priority: row.priority,
        href: row.href,
        relatedId: row.relatedId,
        relatedType: row.relatedType,
        unread: row.unread,
        createdAt: new Date(row.createdAt).getTime(),
        readAt: row.readAt
            ? new Date(row.readAt).getTime()
            : null,
    };
}

function validHref(href) {
    // Only allow internal admin links, not external redirects.
    return (
        typeof href === "string" &&
        href.startsWith("/admin") &&
        !href.startsWith("//") &&
        !href.includes("\\")
    );
}

// GET /api/admin/notifications
// Optional query parameters: ?filter=unread&search=property&limit=50
router.get("/", async (req, res) => {
    try {
        const filter = req.query.filter || "all";
        const search = String(req.query.search || "").trim().slice(0, 200);
        const parsedLimit = Number.parseInt(req.query.limit, 10);
        const limit = Number.isFinite(parsedLimit)
            ? Math.min(Math.max(parsedLimit, 1), 100)
            : 50;

        if (!["all", "unread", "read"].includes(filter)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification filter.",
            });
        }

        const conditions = [];
        const values = [];

        if (filter === "unread") {
            conditions.push('"unread" = TRUE');
        } else if (filter === "read") {
            conditions.push('"unread" = FALSE');
        }

        if (search) {
            values.push(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
            conditions.push(
                `("title" ILIKE $${values.length} OR ` +
                `"message" ILIKE $${values.length} OR ` +
                `"type" ILIKE $${values.length})`
            );
        }

        values.push(limit);

        const where = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const result = await pool.query(
            `SELECT *
             FROM public."AdminNotifications"
             ${where}
             ORDER BY "createdAt" DESC
             LIMIT $${values.length}`,
            values
        );

        const counts = await pool.query(`
            SELECT
                COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE "unread" = TRUE)::int AS unread,
                COUNT(*) FILTER (WHERE "unread" = FALSE)::int AS read
            FROM public."AdminNotifications"
        `);

        return res.json({
            success: true,
            notifications: result.rows.map(toNotification),
            counts: counts.rows[0],
        });
    } catch (error) {
        console.error("Fetch admin notifications failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load notifications.",
        });
    }
});

// POST /api/admin/notifications
// Creates a notification. Intended for trusted backend workflows.
router.post("/", async (req, res) => {
    try {
        const {
            title,
            message,
            type = "system",
            priority = "medium",
            href = "/admin",
            relatedId = null,
            relatedType = null,
        } = req.body || {};

        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.trim().length > 200
        ) {
            return res.status(400).json({
                success: false,
                message: "A title of up to 200 characters is required.",
            });
        }

        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 5000
        ) {
            return res.status(400).json({
                success: false,
                message: "A message of up to 5000 characters is required.",
            });
        }

        if (!VALID_TYPES.has(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification type.",
            });
        }

        if (!VALID_PRIORITIES.has(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification priority.",
            });
        }

        if (!validHref(href)) {
            return res.status(400).json({
                success: false,
                message: "The destination must be an internal admin URL.",
            });
        }

        const id = randomUUID();

        const result = await pool.query(
            `INSERT INTO public."AdminNotifications"
                ("id", "title", "message", "type", "priority",
                 "href", "relatedId", "relatedType")
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                id,
                title.trim(),
                message.trim(),
                type,
                priority,
                href,
                relatedId ? String(relatedId).slice(0, 200) : null,
                relatedType
                    ? String(relatedType).slice(0, 60)
                    : null,
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Notification created.",
            notification: toNotification(result.rows[0]),
        });
    } catch (error) {
        console.error("Create admin notification failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to create notification.",
        });
    }
});

// PATCH /api/admin/notifications/:id/read
router.patch("/:id/read", async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE public."AdminNotifications"
             SET "unread" = FALSE, "readAt" = COALESCE("readAt", NOW())
             WHERE "id" = $1
             RETURNING *`,
            [req.params.id]
        );

        if (!result.rowCount) {
            return res.status(404).json({
                success: false,
                message: "Notification not found.",
            });
        }

        return res.json({
            success: true,
            notification: toNotification(result.rows[0]),
        });
    } catch (error) {
        console.error("Mark notification as read failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update notification.",
        });
    }
});

// PATCH /api/admin/notifications/read-all
router.patch("/read-all", async (req, res) => {
    try {
        const result = await pool.query(`
            UPDATE public."AdminNotifications"
            SET "unread" = FALSE, "readAt" = COALESCE("readAt", NOW())
            WHERE "unread" = TRUE
        `);

        return res.json({
            success: true,
            message: "All notifications marked as read.",
            updatedCount: result.rowCount,
        });
    } catch (error) {
        console.error("Mark all notifications as read failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to mark notifications as read.",
        });
    }
});

// DELETE /api/admin/notifications/:id
router.delete("/:id", async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM public."AdminNotifications"
             WHERE "id" = $1
             RETURNING "id"`,
            [req.params.id]
        );

        if (!result.rowCount) {
            return res.status(404).json({
                success: false,
                message: "Notification not found.",
            });
        }

        return res.json({
            success: true,
            message: "Notification deleted.",
        });
    } catch (error) {
        console.error("Delete notification failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to delete notification.",
        });
    }
});

// DELETE /api/admin/notifications
router.delete("/", async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM public."AdminNotifications"`
        );

        return res.json({
            success: true,
            message: "All notifications cleared.",
            deletedCount: result.rowCount,
        });
    } catch (error) {
        console.error("Clear admin notifications failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to clear notifications.",
        });
    }
});

module.exports = router;
