
const express = require("express");
const crypto = require("crypto");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");
const {
  createAdminNotification,
} = require("../services/adminNotificationService.cjs");

const router = express.Router();

const VALID_STATUSES = [
  "Pending",
  "Under Review",
  "Resolved",
  "Dismissed",
];

const VALID_PRIORITIES = [
  "Low",
  "Medium",
  "High",
  "Critical",
];

// Verify that the current session belongs to an active user.
async function requireUser(req, res, next) {
  try {
    const sessionUser = req.session?.user;

    if (!sessionUser?.id) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "name", "email", "role", "isActive"
       FROM "User"
       WHERE "id" = $1
       LIMIT 1`,
      [sessionUser.id]
    );

    const user = result.rows[0];

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message:
          "Your session is no longer valid. Please sign in again.",
      });
    }

    req.authUser = user;
    return next();
  } catch (error) {
    console.error("Report authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your account.",
    });
  }
}

function sendServerError(res, message) {
  return res.status(500).json({
    success: false,
    message,
  });
}

function getNotificationPriority(priority) {
  const priorities = {
    Low: "low",
    Medium: "medium",
    High: "high",
    Critical: "critical",
  };

  return priorities[priority] || "medium";
}

// Create a notification without turning a successfully saved
// report into a failed submission if notification creation fails.
async function notifyAdmins(notification) {
  try {
    await createAdminNotification(notification);
  } catch (error) {
    console.error(
      "Failed to create misconduct notification:",
      error.message
    );
  }
}

// =====================================================
// USER: SUBMIT A MISCONDUCT REPORT
// POST /api/misconduct-reports
// =====================================================
router.post("/", requireUser, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      reportedUserId,
      reportedUserName,
      reportedUserEmail,
      reportedUserRole,
      propertyId,
      location,
      priority,
    } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 200 ||
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 20000 ||
      typeof category !== "string" ||
      !category.trim() ||
      category.trim().length > 80
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A title, description, and category are required. Please check their lengths.",
      });
    }

    const selectedPriority = priority || "Medium";

    if (!VALID_PRIORITIES.includes(selectedPriority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report priority.",
      });
    }

    // Confirm any reported user exists.
    // Do not trust supplied identity details.
    let reportedUser = null;

    if (reportedUserId) {
      if (typeof reportedUserId !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid reported user.",
        });
      }

      const userResult = await pool.query(
        `SELECT
           "id",
           "name",
           "email",
           "role"::text AS "role"
         FROM "User"
         WHERE "id" = $1
         LIMIT 1`,
        [reportedUserId]
      );

      reportedUser = userResult.rows[0];

      if (!reportedUser) {
        return res.status(400).json({
          success: false,
          message: "The reported user could not be found.",
        });
      }

      if (reportedUser.id === req.authUser.id) {
        return res.status(400).json({
          success: false,
          message: "You cannot report your own account.",
        });
      }
    }

    const cleanOptional = (value, maxLength) => {
      if (typeof value !== "string") return null;

      const clean = value.trim();
      return clean ? clean.slice(0, maxLength) : null;
    };

    const id = crypto.randomUUID();

    const result = await pool.query(
      `INSERT INTO "MisconductReport" (
        "id",
        "reporterId",
        "reportedUserId",
        "propertyId",
        "title",
        "description",
        "category",
        "reportedUserName",
        "reportedUserEmail",
        "reportedUserRole",
        "location",
        "priority",
        "status",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
        'Pending', NOW(), NOW()
      )
      RETURNING *`,
      [
        id,
        req.authUser.id,
        reportedUser?.id || null,
        cleanOptional(propertyId, 200),
        title.trim(),
        description.trim(),
        category.trim(),
        reportedUser?.name ||
          cleanOptional(reportedUserName, 200),
        reportedUser?.email ||
          cleanOptional(reportedUserEmail, 320),
        reportedUser?.role ||
          cleanOptional(reportedUserRole, 50),
        cleanOptional(location, 200),
        selectedPriority,
      ]
    );

    const report = result.rows[0];

    // NEW: Notify admins after the report is saved.
    await notifyAdmins({
      title: "New misconduct report",
      message: `${req.authUser.name || "A user"} submitted a report: ${report.title}`,
      type: "misconduct",
      priority: getNotificationPriority(report.priority),
      href: "/admin/misconduct-reports",
      relatedId: report.id,
      relatedType: "MisconductReport",
    });

    return res.status(201).json({
      success: true,
      message: "Your report has been submitted.",
      report,
    });
  } catch (error) {
    console.error("Submit misconduct report error:", error);

    return sendServerError(
      res,
      "Unable to submit your report."
    );
  }
});

// =====================================================
// ADMIN: LIST REPORTS
// GET /api/admin/misconduct-reports
// =====================================================
router.get("/", requireAdmin, async (req, res) => {
  try {
    const { status, search, priority } = req.query;

    const conditions = [];
    const values = [];

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid report status.",
        });
      }

      values.push(status);
      conditions.push(`r."status" = $${values.length}`);
    }

    if (priority) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid report priority.",
        });
      }

      values.push(priority);
      conditions.push(`r."priority" = $${values.length}`);
    }

    if (typeof search === "string" && search.trim()) {
      values.push(`%${search.trim().slice(0, 200)}%`);

      conditions.push(`(
        r."title" ILIKE $${values.length}
        OR r."description" ILIKE $${values.length}
        OR r."category" ILIKE $${values.length}
        OR r."reportedUserName" ILIKE $${values.length}
        OR reporter."name" ILIKE $${values.length}
        OR reporter."email" ILIKE $${values.length}
      )`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await pool.query(
      `SELECT
        r.*,
        reporter."name" AS "reporterName",
        reporter."email" AS "reporterEmail",
        reporter."role"::text AS "reporterRole",
        reported."name" AS "currentReportedUserName",
        reported."email" AS "currentReportedUserEmail",
        (
          SELECT COUNT(*)::int
          FROM "MisconductReportMessage" m
          WHERE m."reportId" = r."id"
        ) AS "messageCount",
        (
          SELECT COUNT(*)::int
          FROM "MisconductReportNote" n
          WHERE n."reportId" = r."id"
        ) AS "noteCount",
        (
          SELECT COUNT(*)::int
          FROM "MisconductReportAttachment" a
          WHERE a."reportId" = r."id"
        ) AS "attachmentCount"
       FROM "MisconductReport" r
       JOIN "User" reporter
         ON reporter."id" = r."reporterId"
       LEFT JOIN "User" reported
         ON reported."id" = r."reportedUserId"
       ${whereClause}
       ORDER BY r."createdAt" DESC
       LIMIT 500`,
      values
    );

    return res.json({
      success: true,
      reports: result.rows,
      total: result.rows.length,
    });
  } catch (error) {
    console.error("List misconduct reports error:", error);

    return sendServerError(
      res,
      "Unable to load misconduct reports."
    );
  }
});

// =====================================================
// ADMIN: GET ONE REPORT WITH MESSAGES, NOTES, ATTACHMENTS
// GET /api/admin/misconduct-reports/:id
// =====================================================
router.get("/:id", requireAdmin, async (req, res) => {
  try {
    const reportResult = await pool.query(
      `SELECT
        r.*,
        reporter."name" AS "reporterName",
        reporter."email" AS "reporterEmail",
        reporter."role"::text AS "reporterRole",
        reported."name" AS "currentReportedUserName",
        reported."email" AS "currentReportedUserEmail"
       FROM "MisconductReport" r
       JOIN "User" reporter
         ON reporter."id" = r."reporterId"
       LEFT JOIN "User" reported
         ON reported."id" = r."reportedUserId"
       WHERE r."id" = $1
       LIMIT 1`,
      [req.params.id]
    );

    const report = reportResult.rows[0];

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    const [messages, notes, attachments] = await Promise.all([
      pool.query(
        `SELECT
          m."id",
          m."reportId",
          m."senderId",
          m."senderRole",
          m."message",
          m."createdAt",
          u."name" AS "senderName"
         FROM "MisconductReportMessage" m
         JOIN "User" u ON u."id" = m."senderId"
         WHERE m."reportId" = $1
         ORDER BY m."createdAt" ASC`,
        [report.id]
      ),
      pool.query(
        `SELECT
          n."id",
          n."reportId",
          n."authorId",
          n."note",
          n."createdAt",
          u."name" AS "authorName"
         FROM "MisconductReportNote" n
         JOIN "User" u ON u."id" = n."authorId"
         WHERE n."reportId" = $1
         ORDER BY n."createdAt" ASC`,
        [report.id]
      ),
      pool.query(
        `SELECT *
         FROM "MisconductReportAttachment"
         WHERE "reportId" = $1
         ORDER BY "createdAt" ASC`,
        [report.id]
      ),
    ]);

    return res.json({
      success: true,
      report,
      messages: messages.rows,
      notes: notes.rows,
      attachments: attachments.rows,
    });
  } catch (error) {
    console.error("Get misconduct report error:", error);

    return sendServerError(
      res,
      "Unable to load report details."
    );
  }
});

// =====================================================
// ADMIN: UPDATE REPORT STATUS / PRIORITY
// PATCH /api/admin/misconduct-reports/:id/status
// =====================================================
router.patch("/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status, priority } = req.body || {};

    if (
      status !== undefined &&
      !VALID_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report status.",
      });
    }

    if (
      priority !== undefined &&
      !VALID_PRIORITIES.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report priority.",
      });
    }

    if (status === undefined && priority === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide a status or priority to update.",
      });
    }

    const result = await pool.query(
      `UPDATE "MisconductReport"
       SET
         "status" = COALESCE($1, "status"),
         "priority" = COALESCE($2, "priority"),
         "updatedAt" = NOW()
       WHERE "id" = $3
       RETURNING *`,
      [status ?? null, priority ?? null, req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    const report = result.rows[0];

    // NEW: Notify admins when a report is escalated to critical.
    // Avoid generating a notification for every routine edit.
    if (
      priority === "Critical" &&
      report.priority === "Critical"
    ) {
      await notifyAdmins({
        title: "Critical misconduct report",
        message: `Report "${report.title}" requires urgent attention.`,
        type: "misconduct",
        priority: "critical",
        href: "/admin/misconduct-reports",
        relatedId: report.id,
        relatedType: "MisconductReport",
      });
    }

    return res.json({
      success: true,
      message: "Report updated successfully.",
      report,
    });
  } catch (error) {
    console.error("Update misconduct report error:", error);

    return sendServerError(
      res,
      "Unable to update the report."
    );
  }
});

// =====================================================
// ADMIN: ADD PRIVATE NOTE
// POST /api/admin/misconduct-reports/:id/notes
// =====================================================
router.post("/:id/notes", requireAdmin, async (req, res) => {
  try {
    const note =
      typeof req.body?.note === "string"
        ? req.body.note.trim()
        : "";

    if (!note || note.length > 10000) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a note of no more than 10,000 characters.",
      });
    }

    const reportCheck = await pool.query(
      `SELECT "id"
       FROM "MisconductReport"
       WHERE "id" = $1`,
      [req.params.id]
    );

    if (!reportCheck.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    const result = await pool.query(
      `INSERT INTO "MisconductReportNote"
        ("id", "reportId", "authorId", "note", "createdAt")
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [
        crypto.randomUUID(),
        req.params.id,
        req.adminUser.id,
        note,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Private note added.",
      note: result.rows[0],
    });
  } catch (error) {
    console.error("Add misconduct report note error:", error);

    return sendServerError(
      res,
      "Unable to save the private note."
    );
  }
});

// =====================================================
// ADMIN: SEND REPORT MESSAGE
// POST /api/admin/misconduct-reports/:id/messages
// =====================================================
router.post("/:id/messages", requireAdmin, async (req, res) => {
  try {
    const message =
      typeof req.body?.message === "string"
        ? req.body.message.trim()
        : "";

    if (!message || message.length > 10000) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a message of no more than 10,000 characters.",
      });
    }

    const reportCheck = await pool.query(
      `SELECT "id"
       FROM "MisconductReport"
       WHERE "id" = $1`,
      [req.params.id]
    );

    if (!reportCheck.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    const result = await pool.query(
      `INSERT INTO "MisconductReportMessage"
        ("id", "reportId", "senderId", "senderRole", "message", "createdAt")
       VALUES ($1, $2, $3, 'Admin', $4, NOW())
       RETURNING *`,
      [
        crypto.randomUUID(),
        req.params.id,
        req.adminUser.id,
        message,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Reply sent successfully.",
      reply: result.rows[0],
    });
  } catch (error) {
    console.error("Send misconduct report message error:", error);

    return sendServerError(
      res,
      "Unable to send the reply."
    );
  }
});

module.exports = router;
