
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

// =====================================================
// GET /api/admin/owners
// Get all property-owner accounts
// =====================================================

router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         u."id",
         u."name",
         u."email",
         u."phone",
         u."emailVerified",
         u."isActive",
         u."createdAt",
         COALESCE(property_counts.properties, 0)::int AS "properties",
         latest_property."city",
         latest_property."state"
       FROM "User" u
       LEFT JOIN (
         SELECT
           p."ownerId",
           COUNT(*)::int AS properties
         FROM "Property" p
         GROUP BY p."ownerId"
       ) property_counts
         ON property_counts."ownerId" = u."id"
       LEFT JOIN LATERAL (
         SELECT p."city", p."state"
         FROM "Property" p
         WHERE p."ownerId" = u."id"
         ORDER BY p."createdAt" DESC
         LIMIT 1
       ) latest_property ON TRUE
       WHERE u."role" = 'LANDLORD'
       ORDER BY u."createdAt" DESC`
    );

    const owners = result.rows.map((owner) => ({
      id: owner.id,
      name: owner.name,
      email: owner.email,
      phone: owner.phone || "",
      location: [owner.city, owner.state].filter(Boolean).join(", ") ||
        "Not provided",
      properties: owner.properties,
      verification: owner.emailVerified ? "Verified" : "Unverified",
      status: owner.isActive ? "Active" : "Suspended",
      joined: owner.createdAt,
      type: "Individual",
      description: "Property owner account registered on TALPLACE.",
    }));

    return res.json({
      success: true,
      owners,
    });
  } catch (error) {
    console.error("Get admin owners error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve property owners.",
    });
  }
});

// =====================================================
// PATCH /api/admin/owners/:id/status
// Suspend or reactivate an owner
// =====================================================

router.patch("/:id/status", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    if (req.adminUser.id === id && isActive === false) {
      return res.status(400).json({
        success: false,
        message: "You cannot suspend your own account.",
      });
    }

    const result = await pool.query(
      `UPDATE "User"
       SET "isActive" = $1,
           "updatedAt" = NOW()
       WHERE "id" = $2
         AND "role" = 'LANDLORD'
       RETURNING "id", "name", "email", "isActive"`,
      [isActive, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Property owner not found.",
      });
    }

    return res.json({
      success: true,
      message: isActive
        ? "Owner account reactivated successfully."
        : "Owner account suspended successfully.",
      owner: result.rows[0],
    });
  } catch (error) {
    console.error("Update owner status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update owner account status.",
    });
  }
});

// =====================================================
// PATCH /api/admin/owners/:id/verification
// Update the owner's email verification status
// =====================================================

router.patch("/:id/verification", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { emailVerified } = req.body;

    if (typeof emailVerified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "emailVerified must be true or false.",
      });
    }

    const result = await pool.query(
      `UPDATE "User"
       SET "emailVerified" = $1,
           "updatedAt" = NOW()
       WHERE "id" = $2
         AND "role" = 'LANDLORD'
       RETURNING "id", "name", "email", "emailVerified"`,
      [emailVerified, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Property owner not found.",
      });
    }

    return res.json({
      success: true,
      message: emailVerified
        ? "Owner email marked as verified."
        : "Owner email marked as unverified.",
      owner: result.rows[0],
    });
  } catch (error) {
    console.error("Update owner verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update owner verification.",
    });
  }
});

module.exports = router;
