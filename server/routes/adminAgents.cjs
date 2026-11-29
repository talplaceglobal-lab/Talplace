
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

/**
 * GET /api/admin/agents
 * Fetch all agents and their profile information.
 */
router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        ap.id,
        ap."userId",
        u.name,
        ap."agencyName",
        u.email,
        u.phone,
        u.image AS avatar,
        ap."licenseNumber",
        ap.bio AS description,
        ap."isVerified",
        ap."verificationNote",
        ap."createdAt" AS joined,
        u."isActive",
        COUNT(p.id)::int AS properties
      FROM "AgentProfile" ap
      INNER JOIN "User" u
        ON u.id = ap."userId"
      LEFT JOIN "Property" p
        ON p."agentProfileId" = ap.id
      WHERE u.role = 'AGENT'
      GROUP BY
        ap.id,
        ap."userId",
        u.name,
        ap."agencyName",
        u.email,
        u.phone,
        u.image,
        ap."licenseNumber",
        ap.bio,
        ap."isVerified",
        ap."verificationNote",
        ap."createdAt",
        u."isActive"
      ORDER BY ap."createdAt" DESC
    `);

    const agents = result.rows.map((agent) => ({
      ...agent,
      name: agent.name || "Unnamed Agent",
      agency: agent.agencyName || "Independent Agent",
      location: "Not provided",
      status: agent.isActive ? "Active" : "Suspended",
      verification: agent.isVerified ? "Verified" : "Pending",
      experience: "Not provided",
    }));

    return res.json({ agents });
  } catch (error) {
    console.error("Fetch admin agents error:", error);

    return res.status(500).json({
      message: "Failed to fetch agents.",
    });
  }
});

/**
 * PATCH /api/admin/agents/:id/verification
 * Verify or unverify an agent.
 */
router.patch("/:id/verification", requireAdmin, async (req, res) => {
  try {
    const { isVerified, verificationNote } = req.body;

    if (typeof isVerified !== "boolean") {
      return res.status(400).json({
        message: "isVerified must be true or false.",
      });
    }

    if (
      verificationNote !== undefined &&
      verificationNote !== null &&
      typeof verificationNote !== "string"
    ) {
      return res.status(400).json({
        message: "verificationNote must be a string.",
      });
    }

    const result = await pool.query(
      `
        UPDATE "AgentProfile" ap
        SET
          "isVerified" = $1,
          "verificationNote" = $2,
          "updatedAt" = NOW()
        FROM "User" u
        WHERE ap.id = $3
          AND ap."userId" = u.id
          AND u.role = 'AGENT'
        RETURNING
          ap.id,
          ap."isVerified",
          ap."verificationNote"
      `,
      [
        isVerified,
        verificationNote ?? null,
        req.params.id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Agent not found.",
      });
    }

    return res.json({
      message: isVerified
        ? "Agent verified successfully."
        : "Agent verification removed.",
      agent: result.rows[0],
    });
  } catch (error) {
    console.error("Update agent verification error:", error);

    return res.status(500).json({
      message: "Failed to update agent verification.",
    });
  }
});

module.exports = router;
