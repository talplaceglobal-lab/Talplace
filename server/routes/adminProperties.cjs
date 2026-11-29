
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

/**
 * GET /api/admin/properties
 * Fetch all properties for the admin dashboard.
 */
router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p."id",
        p."title",
        p."slug",
        p."description",
        p."type"::text AS "propertyType",
        p."listingType"::text AS "listingType",
        p."status"::text AS "status",
        p."price",
        p."currency",
        p."address",
        p."city",
        p."state",
        p."country",
        p."bedrooms",
        p."bathrooms",
        p."toilets",
        p."parkingSpaces",
        p."area",
        p."areaUnit",
        p."featured",
        p."verified",
        p."verifiedAt",
        p."reported",
        p."reportedAt",
        p."rejectionReason",
        p."rejectedAt",
        p."ownerId",
        p."agentProfileId",
        p."publishedAt",
        p."createdAt",
        p."updatedAt",
        u."name" AS "ownerName",
        u."email" AS "ownerEmail",
        u."role"::text AS "ownerRole",
        (
          SELECT pi."url"
          FROM "PropertyImage" pi
          WHERE pi."propertyId" = p."id"
          ORDER BY
            pi."position" ASC NULLS LAST,
            pi."createdAt" ASC
          LIMIT 1
        ) AS "image"
      FROM "Property" p
      LEFT JOIN "User" u
        ON u."id" = p."ownerId"
      ORDER BY p."createdAt" DESC
    `);

    return res.json({
      success: true,
      properties: result.rows,
    });
  } catch (error) {
    console.error("Fetch admin properties error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load properties.",
    });
  }
});

/**
 * PATCH /api/admin/properties/:id/status
 * Update a property's publication status.
 */

// ======================================================
// PATCH /api/admin/properties/:id/status
// ADMIN PROPERTY STATUS MANAGEMENT
// ======================================================

router.patch("/:id/status", requireAdmin, async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { status } = req.body || {};
    const propertyId = req.params.id;

    const allowedStatuses = [
      "DRAFT",
      "PUBLISHED",
      "ARCHIVED",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid property status.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // --------------------------------------------------
    // FIND AND LOCK PROPERTY
    // --------------------------------------------------

    const propertyResult = await client.query(
      `
      SELECT
        p."id",
        p."title",
        p."ownerId",
        p."agentProfileId",
        ap."userId" AS "agentUserId"
      FROM public."Property" p
      LEFT JOIN public."AgentProfile" ap
        ON ap."id" = p."agentProfileId"
      WHERE p."id" = $1
      FOR UPDATE OF p
      `,
      [propertyId]
    );

    if (propertyResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    const property = propertyResult.rows[0];

    // --------------------------------------------------
    // CHECK REPRESENTATION AGREEMENT BEFORE PUBLISHING
    // --------------------------------------------------

    const isAgentMarketingAnotherOwner =
      property.agentProfileId &&
      property.agentUserId &&
      property.agentUserId !== property.ownerId;

    if (status === "PUBLISHED" && isAgentMarketingAnotherOwner) {
      const agreementResult = await client.query(
        `
        SELECT "id"
        FROM public."RepresentationAgreement"
        WHERE "propertyId" = $1
          AND "agentProfileId" = $2
          AND "status" = 'ACTIVE'
          AND "revokedAt" IS NULL
          AND "endsAt" IS NOT NULL
          AND "endsAt" > NOW()
        LIMIT 1
        `,
        [propertyId, property.agentProfileId]
      );

      if (agreementResult.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message:
            "This property cannot be published because the agent does not have an active owner representation agreement.",
        });
      }
    }

    // --------------------------------------------------
    // UPDATE PROPERTY STATUS
    // --------------------------------------------------

    const result = await client.query(
      `
      UPDATE public."Property"
      SET
        "status" = $1::"PropertyStatus",
        "publishedAt" = CASE
          WHEN $1 = 'PUBLISHED'
            THEN COALESCE("publishedAt", NOW())
          ELSE "publishedAt"
        END,
        "rejectionReason" = CASE
          WHEN $1 = 'PUBLISHED' THEN NULL
          ELSE "rejectionReason"
        END,
        "rejectedAt" = CASE
          WHEN $1 = 'PUBLISHED' THEN NULL
          ELSE "rejectedAt"
        END,
        "updatedAt" = NOW()
      WHERE "id" = $2
      RETURNING
        "id",
        "title",
        "status"::text AS "status",
        "publishedAt",
        "rejectionReason",
        "rejectedAt",
        "updatedAt"
      `,
      [status, propertyId]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message: "Property status updated successfully.",
      property: result.rows[0],
    });
  } catch (error) {
    if (transactionStarted && client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Update property status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update property status.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});

/**
 * PATCH /api/admin/properties/:id/reject
 * Reject a property and save the admin's reason.
 */
router.patch("/:id/reject", requireAdmin, async (req, res) => {
  try {
    const reason =
      typeof req.body?.reason === "string"
        ? req.body.reason.trim()
        : "";

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason.",
      });
    }

    if (reason.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "The rejection reason cannot exceed 2000 characters.",
      });
    }

    const result = await pool.query(
      `UPDATE "Property"
       SET
         "status" = 'REJECTED'::"PropertyStatus",
         "rejectionReason" = $1,
         "rejectedAt" = NOW(),
         "updatedAt" = NOW()
       WHERE "id" = $2
       RETURNING
         "id",
         "title",
         "status"::text AS "status",
         "rejectionReason",
         "rejectedAt",
         "updatedAt"`,
      [reason, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    return res.json({
      success: true,
      message: "Property rejected successfully.",
      property: result.rows[0],
    });
  } catch (error) {
    console.error("Reject property error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reject property.",
    });
  }
});

/**
 * PATCH /api/admin/properties/:id/report
 * Mark or unmark a property as reported.
 */
router.patch("/:id/report", requireAdmin, async (req, res) => {
  try {
    const { reported } = req.body || {};

    if (typeof reported !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "The reported field must be true or false.",
      });
    }

    const result = await pool.query(
      `UPDATE "Property"
       SET
         "reported" = $1,
         "reportedAt" = CASE
           WHEN $1 = TRUE THEN NOW()
           ELSE NULL
         END,
         "updatedAt" = NOW()
       WHERE "id" = $2
       RETURNING
         "id",
         "reported",
         "reportedAt",
         "updatedAt"`,
      [reported, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    return res.json({
      success: true,
      message: reported
        ? "Property reported successfully."
        : "Property report removed successfully.",
      property: result.rows[0],
    });
  } catch (error) {
    console.error("Update property report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update property report.",
    });
  }
});

/**
 * PATCH /api/admin/properties/:id/flags
 * Update whether a property is featured or verified.
 */
router.patch("/:id/flags", requireAdmin, async (req, res) => {
  try {
    const { featured, verified } = req.body || {};
    const hasFeatured = typeof featured === "boolean";
    const hasVerified = typeof verified === "boolean";

    if (hasFeatured === hasVerified) {
      return res.status(400).json({
        success: false,
        message: "Provide either featured or verified as true or false.",
      });
    }

    const result = hasFeatured
      ? await pool.query(
          `UPDATE "Property"
           SET
             "featured" = $1,
             "updatedAt" = NOW()
           WHERE "id" = $2
           RETURNING
             "id",
             "featured",
             "verified",
             "verifiedAt",
             "updatedAt"`,
          [featured, req.params.id]
        )
      : await pool.query(
          `UPDATE "Property"
           SET
             "verified" = $1,
             "verifiedAt" = CASE
               WHEN $1 = TRUE THEN NOW()
               ELSE NULL
             END,
             "updatedAt" = NOW()
           WHERE "id" = $2
           RETURNING
             "id",
             "featured",
             "verified",
             "verifiedAt",
             "updatedAt"`,
          [verified, req.params.id]
        );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    return res.json({
      success: true,
      message: hasFeatured
        ? "Property featured status updated successfully."
        : "Property verification status updated successfully.",
      property: result.rows[0],
    });
  } catch (error) {
    console.error("Update property flags error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update property flags.",
    });
  }
});
module.exports = router;
