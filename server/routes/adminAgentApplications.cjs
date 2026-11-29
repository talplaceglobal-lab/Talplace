
const express = require("express");
const path = require("path");
const fs = require("fs");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");
const crypto = require("crypto");

const router = express.Router();

const uploadRoot = path.resolve(
  __dirname,
  "../private-uploads/agent-ids"
);

function parseApplicationId(value) {
  // AgentApplication uses a bigint ID.
  if (!/^\d+$/.test(String(value || ""))) return null;
  return String(value);
}

/**
 * GET /api/admin/agent-applications
 * List applications for administrator review.
 */
router.get("/", requireAdmin, async (req, res) => {
  try {
    const status = String(req.query.status || "").toUpperCase();
    const search = String(req.query.search || "").trim();

    const allowedStatuses = ["PENDING", "APPROVED", "REJECTED"];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        aa.id,
        aa."userId",
        aa."fullName",
        aa.email,
        aa.phone,
        aa.agency,
        aa.location,
        aa.experience,
        aa.specialty,
        aa.status,
        aa."adminNote",
        aa."reviewedBy",
        aa."reviewedAt",
        aa."createdAt"
      FROM "AgentApplication" aa
      WHERE
        ($1 = '' OR UPPER(aa.status) = $1)
        AND (
          $2 = ''
          OR aa."fullName" ILIKE '%' || $2 || '%'
          OR aa.email ILIKE '%' || $2 || '%'
          OR aa.phone ILIKE '%' || $2 || '%'
          OR aa.agency ILIKE '%' || $2 || '%'
        )
      ORDER BY aa."createdAt" DESC
      `,
      [status, search]
    );

    return res.json({
      success: true,
      applications: result.rows,
    });
  } catch (error) {
    console.error("Fetch agent applications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch agent applications.",
    });
  }
});

/**
 * GET /api/admin/agent-applications/:id
 * Fetch one application's full details.
 */
router.get("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseApplicationId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        id,
        "userId",
        "fullName",
        email,
        phone,
        agency,
        location,
        experience,
        specialty,
        bio,
        "idType",
        "idNumber",
        status,
        "adminNote",
        "reviewedBy",
        "reviewedAt",
        "createdAt"
      FROM "AgentApplication"
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    return res.json({
      success: true,
      application: result.rows[0],
    });
  } catch (error) {
    console.error("Fetch agent application details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch application details.",
    });
  }
});

/**
 * GET /api/admin/agent-applications/:id/document
 * Securely view an applicant's private identification document.
 */
router.get("/:id/document", requireAdmin, async (req, res) => {
  try {
    const id = parseApplicationId(req.params.id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const result = await pool.query(
      `
      SELECT "idDocumentPath"
      FROM "AgentApplication"
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const storedPath = result.rows[0].idDocumentPath;

    if (!storedPath) {
      return res.status(404).json({
        success: false,
        message: "Identification document not found.",
      });
    }

    const absolutePath = path.resolve(
      __dirname,
      "..",
      storedPath
    );

    const relativePath = path.relative(uploadRoot, absolutePath);

    // Prevent access outside the private ID upload directory.
    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid document path.",
      });
    }

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({
        success: false,
        message: "Identification document file is missing.",
      });
    }

    const extension = path.extname(absolutePath).toLowerCase();

    const contentTypes = {
      ".pdf": "application/pdf",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
    };

    const contentType = contentTypes[extension];

    if (!contentType) {
      return res.status(415).json({
        success: false,
        message: "Unsupported document format.",
      });
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    return res.sendFile(absolutePath);
  } catch (error) {
    console.error("View agent application document error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to open identification document.",
    });
  }
});

/**
 * PATCH /api/admin/agent-applications/:id/decision
 * Approve or reject an application.
 */
router.patch("/:id/decision", requireAdmin, async (req, res) => {
  const id = parseApplicationId(req.params.id);
  const decision = String(req.body.decision || "").toUpperCase();
  const adminNote =
    typeof req.body.adminNote === "string"
      ? req.body.adminNote.trim()
      : "";

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Invalid application ID.",
    });
  }

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    return res.status(400).json({
      success: false,
      message: "Decision must be APPROVED or REJECTED.",
    });
  }

  if (adminNote.length > 5000) {
    return res.status(400).json({
      success: false,
      message: "Admin note must not exceed 5000 characters.",
    });
  }

  if (decision === "REJECTED" && !adminNote) {
    return res.status(400).json({
      success: false,
      message: "Please provide a reason for rejecting this application.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const applicationResult = await client.query(
      `
      SELECT *
      FROM "AgentApplication"
      WHERE id = $1
      FOR UPDATE
      `,
      [id]
    );

    if (!applicationResult.rows.length) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const application = applicationResult.rows[0];

    if (String(application.status).toUpperCase() !== "PENDING") {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: `This application has already been ${String(application.status).toLowerCase()}.`,
      });
    }

    if (!application.userId) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This application is not linked to a user account.",
      });
    }

    const userResult = await client.query(
      `
      SELECT id, role, "isActive"
      FROM "User"
      WHERE id = $1
      FOR UPDATE
      `,
      [application.userId]
    );

    const applicant = userResult.rows[0];

    if (!applicant || !applicant.isActive) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "The applicant's account does not exist or is inactive.",
      });
    }

    if (decision === "APPROVED") {
      const profileResult = await client.query(
        `
        SELECT id
        FROM "AgentProfile"
        WHERE "userId" = $1
        FOR UPDATE
        `,
        [application.userId]
      );

      if (profileResult.rows.length) {
        await client.query(
          `
          UPDATE "AgentProfile"
          SET
            "agencyName" = $1,
            bio = $2,
            experience = $3,
            "isVerified" = TRUE,
            "verificationStatus" = 'VERIFIED',
            "verifiedAt" = NOW(),
            "verificationNote" = NULL,
            "updatedAt" = NOW()
          WHERE "userId" = $4
          `,
          [
            application.agency || null,
            application.bio,
            application.experience || null,
            application.userId,
          ]
        );
      } else {
        await client.query(
          `
          INSERT INTO "AgentProfile" (
            id,
            "userId",
            "agencyName",
            bio,
            experience,
            "licenseNumber",
            "isVerified",
            "verificationStatus",
            "verificationNote",
            "verifiedAt",
            "createdAt",
            "updatedAt"
          )
          VALUES ($1, $2, $3, $4, $5, $6, TRUE, 'VERIFIED', NULL, NOW(), NOW(), NOW())
          `,
          [
            crypto.randomUUID(),
            application.userId,
            application.agency || null,
            application.bio,
            application.experience || null,
            null,
          ]
        );
      }

      await client.query(
        `
        UPDATE "User"
        SET role = 'AGENT'
        WHERE id = $1
        `,
        [application.userId]
      );
    }

    const updatedApplication = await client.query(
      `
      UPDATE "AgentApplication"
      SET
        status = $1,
        "adminNote" = $2,
        "reviewedBy" = $3,
        "reviewedAt" = NOW(),
        "updatedAt" = NOW()
      WHERE id = $4
      RETURNING
        id,
        "userId",
        "fullName",
        email,
        status,
        "adminNote",
        "reviewedAt"
      `,
      [
        decision,
        adminNote || null,
        req.adminUser.id,
        id,
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message:
        decision === "APPROVED"
          ? "Agent application approved successfully."
          : "Agent application rejected successfully.",
      application: updatedApplication.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Agent application decision error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process this application.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
