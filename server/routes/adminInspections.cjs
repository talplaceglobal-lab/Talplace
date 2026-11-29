
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

const allowedStatuses = [
  "Pending",
  "Scheduled",
  "Completed",
  "Cancelled",
];

// GET all inspection bookings
router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        i."id",
        i."propertyId",
        COALESCE(p."title", 'Property unavailable') AS "property",
        COALESCE(
          NULLIF(
            CONCAT_WS(', ', p."city", p."state"),
            ''
          ),
          'Location unavailable'
        ) AS "location",
        COALESCE(u."name", 'Unknown seeker') AS "seeker",
        u."email" AS "seekerEmail",
        u."phone" AS "seekerPhone",
        COALESCE(i."ownerName", owner."name", 'Not assigned') AS "owner",
        COALESCE(i."agentName", 'Not assigned') AS "agent",
        i."inspectionDate" AS "date",
        TO_CHAR(i."inspectionTime", 'HH24:MI') AS "time",
        i."status",
        i."type",
        i."notes",
        i."createdAt"
      FROM "Inspection" i
      INNER JOIN "User" u
        ON u."id" = i."seekerId"
      LEFT JOIN "Property" p
        ON p."id" = i."propertyId"
      LEFT JOIN "User" owner
        ON owner."id" = p."ownerId"
      ORDER BY
        CASE WHEN i."status" = 'Pending' THEN 0 ELSE 1 END,
        i."inspectionDate" DESC,
        i."inspectionTime" DESC
    `);

    res.json({
      success: true,
      inspections: result.rows,
    });
  } catch (error) {
    console.error("Failed to load inspections:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load inspection bookings.",
    });
  }
});

// UPDATE inspection status
router.patch("/:id/status", requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid inspection status.",
    });
  }

  try {
    const result = await pool.query(
      `
        UPDATE "Inspection"
        SET
          "status" = $1,
          "updatedAt" = NOW()
        WHERE "id" = $2
          AND "status" IN ('Pending', 'Scheduled')
        RETURNING
          "id",
          "status",
          "updatedAt"
      `,
      [status, id]
    );

    if (result.rowCount === 0) {
      const existing = await pool.query(
        `SELECT "id", "status"
         FROM "Inspection"
         WHERE "id" = $1`,
        [id]
      );

      if (existing.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Inspection booking not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "This inspection can no longer be updated.",
        inspection: existing.rows[0],
      });
    }

    return res.json({
      success: true,
      message: `Inspection marked as ${status.toLowerCase()}.`,
      inspection: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to update inspection:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update inspection status.",
    });
  }
});

module.exports = router;
