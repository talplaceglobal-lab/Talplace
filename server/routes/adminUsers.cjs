
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

/**
 * GET /api/admin/users
 * Fetch platform users and their property counts.
 */
router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u."id",
        u."name",
        u."email",
        u."phone",
        u."role"::text AS "role",
        u."isActive",
        u."emailVerified",
        u."createdAt",
        (
          SELECT COUNT(*)::int
          FROM "Property" p
          WHERE p."ownerId" = u."id"
        ) AS "properties"
      FROM "User" u
      ORDER BY u."createdAt" DESC
    `);

    return res.json({
      success: true,
      users: result.rows,
    });
  } catch (error) {
    console.error("Fetch admin users error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load platform users.",
    });
  }
});

/**
 * PATCH /api/admin/users/:id/status
 * Activate or suspend a user account.
 */
router.patch("/:id/status", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body || {};

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    // Prevent an administrator from disabling their own account.
    if (id === req.adminUser.id && !isActive) {
      return res.status(400).json({
        success: false,
        message: "You cannot suspend your own administrator account.",
      });
    }

    const result = await pool.query(
      `
        UPDATE "User"
        SET
          "isActive" = $1,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = $2
          AND "role" <> 'ADMIN'::"UserRole"
        RETURNING
          "id",
          "name",
          "email",
          "isActive"
      `,
      [isActive, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found or cannot be modified.",
      });
    }

    return res.json({
      success: true,
      message: isActive
        ? "User account reactivated."
        : "User account suspended.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update user status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update the account status.",
    });
  }
});

/**
 * PATCH /api/admin/users/:id/verification
 * Update a user's email verification status.
 */
router.patch("/:id/verification", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { emailVerified } = req.body || {};

    if (typeof emailVerified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "emailVerified must be true or false.",
      });
    }

    const result = await pool.query(
      `
        UPDATE "User"
        SET
          "emailVerified" = $1,
          "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = $2
        RETURNING
          "id",
          "name",
          "email",
          "emailVerified"
      `,
      [emailVerified, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.json({
      success: true,
      message: emailVerified
        ? "Email marked as verified."
        : "Email verification status updated.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update email verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update email verification.",
    });
  }
});

module.exports = router;
