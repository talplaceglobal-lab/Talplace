
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

// Protect every endpoint in this router.
router.use(requireAdmin);

function isValidId(id) {
  return typeof id === "string" && id.trim().length >= 10 && id.length <= 100;
}

/**
 * GET /api/admin/agent-reposts
 * List reposts awaiting administrator review.
 */
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        r."id",
        r."propertyId",
        r."agentProfileId",
        r."agreementId",
        r."title",
        r."slug",
        r."type"::text AS "propertyType",
        r."listingType"::text AS "listingType",
        r."price",
        r."currency",
        r."address",
        r."city",
        r."state",
        r."country",
        r."status"::text AS "status",
        r."submittedAt",
        r."createdAt",
        ap."userId" AS "agentUserId",
        agentUser."name" AS "agentName",
        agentUser."email" AS "agentEmail",
        owner."name" AS "ownerName",
        owner."email" AS "ownerEmail",
        (
          SELECT m."url"
          FROM public."AgentPropertyRepostMedia" m
          WHERE m."repostId" = r."id"
            AND m."mediaType" = 'IMAGE'
          ORDER BY m."position" ASC, m."createdAt" ASC
          LIMIT 1
        ) AS "image"
      FROM public."AgentPropertyRepost" r
      INNER JOIN public."AgentProfile" ap
        ON ap."id" = r."agentProfileId"
      INNER JOIN public."User" agentUser
        ON agentUser."id" = ap."userId"
      INNER JOIN public."Property" p
        ON p."id" = r."propertyId"
      LEFT JOIN public."User" owner
        ON owner."id" = p."ownerId"
      WHERE r."status" = 'PENDING_REVIEW'
      ORDER BY r."submittedAt" ASC NULLS LAST, r."createdAt" ASC
      LIMIT 100
    `);

    return res.json({
      success: true,
      reposts: result.rows,
    });
  } catch (error) {
    console.error("Fetch pending agent reposts error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load agent reposts awaiting review.",
    });
  }
});

/**
 * GET /api/admin/agent-reposts/:id
 * Get one repost and its media for moderation.
 */
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid repost ID.",
    });
  }

  try {
    const repostResult = await pool.query(
      `
      SELECT
        r.*,
        r."type"::text AS "propertyType",
        r."listingType"::text AS "listingType",
        r."status"::text AS "status",
        ap."userId" AS "agentUserId",
        ap."isVerified" AS "agentIsVerified",
        ap."verificationStatus"::text AS "agentVerificationStatus",
        agentUser."name" AS "agentName",
        agentUser."email" AS "agentEmail",
        owner."name" AS "ownerName",
        owner."email" AS "ownerEmail",
        p."title" AS "originalPropertyTitle",
        p."slug" AS "originalPropertySlug"
      FROM public."AgentPropertyRepost" r
      INNER JOIN public."AgentProfile" ap
        ON ap."id" = r."agentProfileId"
      INNER JOIN public."User" agentUser
        ON agentUser."id" = ap."userId"
      INNER JOIN public."Property" p
        ON p."id" = r."propertyId"
      LEFT JOIN public."User" owner
        ON owner."id" = p."ownerId"
      WHERE r."id" = $1
      LIMIT 1
      `,
      [id]
    );

    if (repostResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Agent repost not found.",
      });
    }

    const mediaResult = await pool.query(
      `
      SELECT
        "id",
        "mediaType",
        "url",
        "altText",
        "position",
        "createdAt"
      FROM public."AgentPropertyRepostMedia"
      WHERE "repostId" = $1
      ORDER BY "position" ASC, "createdAt" ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      repost: repostResult.rows[0],
      media: mediaResult.rows,
    });
  } catch (error) {
    console.error("Fetch admin agent repost error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load this agent repost.",
    });
  }
});

/**
 * PATCH /api/admin/agent-reposts/:id/review
 *
 * Body:
 * { "action": "APPROVE" }
 * { "action": "REJECT", "rejectionReason": "Reason..." }
 */
router.patch("/:id/review", async (req, res) => {
  const { id } = req.params;
  const { action, rejectionReason } = req.body || {};

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid repost ID.",
    });
  }

  if (!["APPROVE", "REJECT"].includes(action)) {
    return res.status(400).json({
      success: false,
      message: "Action must be APPROVE or REJECT.",
    });
  }

  const reason =
    typeof rejectionReason === "string"
      ? rejectionReason.trim()
      : "";

  if (action === "REJECT" && !reason) {
    return res.status(400).json({
      success: false,
      message: "Please provide a reason for rejecting this repost.",
    });
  }

  if (reason.length > 2000) {
    return res.status(400).json({
      success: false,
      message: "The rejection reason cannot exceed 2,000 characters.",
    });
  }

  const newStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const repostResult = await client.query(
      `
      SELECT
        r."id",
        r."status"::text AS "status",
        r."agentProfileId",
        r."agreementId",
        r."propertyId",
        p."availabilityStatus"::text AS "originalAvailabilityStatus",
        ap."isVerified",
        ap."verificationStatus"::text AS "verificationStatus",
        ra."status"::text AS "agreementStatus",
        ra."revokedAt",
        ra."activatedAt",
        ra."startsAt",
        ra."endsAt",
        ra."termsVersion",
        ra."ownerAcceptedVersion",
        ra."agentAcceptedVersion"
      FROM public."AgentPropertyRepost" r
      INNER JOIN public."Property" p
        ON p."id" = r."propertyId"
      INNER JOIN public."AgentProfile" ap
        ON ap."id" = r."agentProfileId"
      LEFT JOIN public."RepresentationAgreement" ra
        ON ra."id" = r."agreementId"
      WHERE r."id" = $1
      FOR UPDATE OF r, p
      `,
      [id]
    );

    if (repostResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Agent repost not found.",
      });
    }

    const repost = repostResult.rows[0];

    if (repost.status !== "PENDING_REVIEW") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "This repost is no longer awaiting review.",
      });
    }

    // Before approval, confirm the original property is available.
    // Rejection remains possible when the original is unavailable.
    if (action === "APPROVE") {
      if (repost.originalAvailabilityStatus !== "AVAILABLE") {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message:
            "This original property is no longer available. The repost cannot be approved.",
        });
      }

      const agreementIsValid =
        repost.isVerified === true &&
        repost.verificationStatus === "VERIFIED" &&
        repost.agreementStatus === "ACTIVE" &&
        repost.revokedAt === null &&
        repost.activatedAt !== null &&
        repost.startsAt !== null &&
        new Date(repost.startsAt) <= new Date() &&
        (repost.endsAt === null ||
          new Date(repost.endsAt) > new Date()) &&
        repost.ownerAcceptedVersion === repost.termsVersion &&
        repost.agentAcceptedVersion === repost.termsVersion;

      if (!agreementIsValid) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(403).json({
          success: false,
          message:
            "This agent or representation agreement is no longer eligible for approval.",
        });
      }
    }

    const updateResult = await client.query(
      `
      UPDATE public."AgentPropertyRepost"
      SET
        "status" = $1::"AgentPropertyRepostStatus",
        "reviewedAt" = NOW(),
        "reviewedById" = $2,
        "rejectionReason" = $3,
        "publishedAt" = CASE
          WHEN $1 = 'APPROVED' THEN NOW()
          ELSE NULL
        END,
        "updatedAt" = NOW()
      WHERE "id" = $4
        AND "status" = 'PENDING_REVIEW'
      RETURNING
        "id",
        "title",
        "slug",
        "status"::text AS "status",
        "reviewedAt",
        "reviewedById",
        "rejectionReason",
        "publishedAt"
      `,
      [
        newStatus,
        req.adminUser.id,
        action === "REJECT" ? reason : null,
        id,
      ]
    );

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "The repost has already been reviewed.",
      });
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message:
        action === "APPROVE"
          ? "Agent repost approved successfully."
          : "Agent repost rejected successfully.",
      repost: updateResult.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Review agent repost error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review this agent repost.",
    });
  } finally {
    if (client) client.release();
  }
});

module.exports = router;
