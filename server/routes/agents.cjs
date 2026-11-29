
const express = require("express");
const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");

const router = express.Router();

/**
 * GET /api/agents
 * Get a paginated list of active agents.
 *
 * Optional query parameters:
 * ?page=1&limit=12&search=lagos
 */
router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const requestedLimit =
      Number.parseInt(req.query.limit, 10) || 12;
    const limit = Math.min(50, Math.max(1, requestedLimit));
    const offset = (page - 1) * limit;
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const values = [];
    let searchCondition = "";

    if (search) {
      values.push(`%${search}%`);
      searchCondition = `
        AND (
          u.name ILIKE $${values.length}
          OR ap."agencyName" ILIKE $${values.length}
          OR ap.bio ILIKE $${values.length}
        )
      `;
    }

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM "AgentProfile" ap
      INNER JOIN "User" u ON u.id = ap."userId"
      WHERE u.role = 'AGENT'
        AND u."isActive" = true
        AND ap."isVerified" = true
        ${searchCondition}
      `,
      values
    );

    const total = countResult.rows[0].total;

    const listValues = [...values, limit, offset];

    const agentsResult = await pool.query(
      `
      SELECT
        ap.id,
        ap."userId",
        u.name,
        u.image AS avatar,
        ap."agencyName",
        ap.experience,
        ap.bio AS description,
        ap."isVerified",
        ap."createdAt" AS joined,
        COALESCE((
          SELECT ROUND(AVG(ar.rating)::numeric, 1)
          FROM "AgentReviews" ar
          WHERE ar."agentProfileId" = ap.id
            AND ar.status = 'Approved'
        ), 0)::float AS rating,
        (
          SELECT COUNT(*)::int
          FROM "AgentReviews" ar
          WHERE ar."agentProfileId" = ap.id
            AND ar.status = 'Approved'
        ) AS "reviewsCount",
        (
          (
            SELECT COUNT(*)
            FROM "Property" p
            WHERE p."agentProfileId" = ap.id
              AND p.status = 'PUBLISHED'
          )
          +
          (
            SELECT COUNT(*)
            FROM "AgentPropertyRepost" r
            WHERE r."agentProfileId" = ap.id
              AND r.status = 'APPROVED'
              AND r."publishedAt" IS NOT NULL
              AND EXISTS (
                SELECT 1
                FROM "Property" p
                WHERE p.id = r."propertyId"
                  AND p."availabilityStatus" = 'AVAILABLE'
              )
          )
        )::int AS "propertyCount"
      FROM "AgentProfile" ap
      INNER JOIN "User" u ON u.id = ap."userId"
      WHERE u.role = 'AGENT'
        AND u."isActive" = true
        AND ap."isVerified" = true
        ${searchCondition}
           ORDER BY
        rating DESC,
        "reviewsCount" DESC,
        ap."createdAt" DESC
      LIMIT $${listValues.length - 1}
      OFFSET $${listValues.length}
      `,
      listValues
    );

    return res.json({
      success: true,
      agents: agentsResult.rows.map((agent) => ({
        ...agent,
        name: agent.name || "Real Estate Agent",
        agencyName: agent.agencyName || "Independent Agent",
        description:
          agent.description ||
          "Contact this agent to learn more about their real estate services.",
        isVerified: Boolean(agent.isVerified),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Public agents list error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load agents.",
    });
  }
});

/**
 * GET /api/agents/:id
 * Get one public agent profile and their published properties.
 */
/**
 * POST /api/agents/:id/reviews
 * Submit an authenticated review for a verified public agent.
 * Reviews require admin approval before appearing publicly.
 */
router.post("/:id/reviews", requireUserAuth, async (req, res) => {
  const agentId =
    typeof req.params.id === "string" ? req.params.id.trim() : "";

  const rating = Number(req.body?.rating);
  const comment =
    typeof req.body?.comment === "string"
      ? req.body.comment.trim()
      : "";

  if (!agentId) {
    return res.status(400).json({
      success: false,
      message: "Invalid agent ID.",
    });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({
      success: false,
      message: "Rating must be a whole number between 1 and 5.",
    });
  }

  if (!comment || comment.length > 2000) {
    return res.status(400).json({
      success: false,
      message: "Please provide a review of no more than 2,000 characters.",
    });
  }

  try {
    const agentResult = await pool.query(
      `
      SELECT ap.id, u.name
      FROM "AgentProfile" ap
      INNER JOIN "User" u ON u.id = ap."userId"
      WHERE ap.id = $1
        AND u.role = 'AGENT'
        AND u."isActive" = true
        AND ap."isVerified" = true
      LIMIT 1
      `,
      [agentId]
    );

    if (!agentResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Verified agent not found.",
      });
    }

    const agent = agentResult.rows[0];

    const customerName =
      String(req.user.name || req.user.email || "TALPLACE User").trim();

    const reviewResult = await pool.query(
      `
      INSERT INTO "AgentReviews" (
        customer,
        agent,
        rating,
        comment,
        status,
        "agentProfileId",
        "customerUserId"
      )
      VALUES ($1, $2, $3, $4, 'Pending', $5, $6)
      RETURNING id, rating, comment, status, "createdAt"
      `,
      [
        customerName,
        agent.name || "Real Estate Agent",
        rating,
        comment,
        agent.id,
        req.user.id,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Your review has been submitted for approval.",
      review: reviewResult.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this agent.",
      });
    }

    console.error("Agent review submission error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your review.",
    });
  }
});

/**
 * GET /api/agents/:id/reviews
 * Return approved public reviews for a verified agent.
 */
router.get("/:id/reviews", async (req, res) => {
  const agentId =
    typeof req.params.id === "string" ? req.params.id.trim() : "";

  if (!agentId) {
    return res.status(400).json({
      success: false,
      message: "Invalid agent ID.",
    });
  }

  try {
    const agentResult = await pool.query(
      `
      SELECT ap.id
      FROM "AgentProfile" ap
      INNER JOIN "User" u ON u.id = ap."userId"
      WHERE ap.id = $1
        AND u.role = 'AGENT'
        AND u."isActive" = true
        AND ap."isVerified" = true
      LIMIT 1
      `,
      [agentId]
    );

    if (!agentResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
    }

    const reviewsResult = await pool.query(
      `
      SELECT
        ar.id,
        ar.customer AS "customerName",
        ar.rating,
        ar.comment,
        ar."createdAt"
      FROM "AgentReviews" ar
      WHERE ar."agentProfileId" = $1
        AND ar.status = 'Approved'
      ORDER BY ar."createdAt" DESC
      LIMIT 100
      `,
      [agentId]
    );

    return res.json({
      success: true,
      reviews: reviewsResult.rows,
    });
  } catch (error) {
    console.error("Public agent reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load agent reviews.",
    });
  }
});
router.get("/:id", async (req, res) => {
  const agentId =
    typeof req.params.id === "string" ? req.params.id.trim() : "";

  if (!agentId) {
    return res.status(400).json({
      success: false,
      message: "Invalid agent ID.",
    });
  }

  try {
    const agentResult = await pool.query(
      `
      SELECT
        ap.id,
        ap."userId",
        u.name,
        u.email,
        u.phone,
        u.image AS avatar,
        ap."agencyName",
        ap.experience,
        ap.bio AS description,
        ap."isVerified",
        ap."createdAt" AS joined,
        COALESCE((
          SELECT ROUND(AVG(ar.rating)::numeric, 1)
          FROM "AgentReviews" ar
          WHERE ar."agentProfileId" = ap.id
            AND ar.status = 'Approved'
        ), 0)::float AS rating,
        (
          SELECT COUNT(*)::int
          FROM "AgentReviews" ar
          WHERE ar."agentProfileId" = ap.id
            AND ar.status = 'Approved'
        ) AS "reviewsCount",
        (
          (
            SELECT COUNT(*)
            FROM "Property" p
            WHERE p."agentProfileId" = ap.id
              AND p.status = 'PUBLISHED'
          )
          +
          (
            SELECT COUNT(*)
            FROM "AgentPropertyRepost" r
            WHERE r."agentProfileId" = ap.id
              AND r.status = 'APPROVED'
              AND r."publishedAt" IS NOT NULL
              AND EXISTS (
                SELECT 1
                FROM "Property" p
                WHERE p.id = r."propertyId"
                  AND p."availabilityStatus" = 'AVAILABLE'
              )
          )
        )::int AS "propertyCount"
      FROM "AgentProfile" ap
      INNER JOIN "User" u ON u.id = ap."userId"
      WHERE ap.id = $1
        AND u.role = 'AGENT'
        AND u."isActive" = true
        AND ap."isVerified" = true
      LIMIT 1
      `,
      [agentId]
    );

    if (!agentResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
    }

    const agent = agentResult.rows[0];

    const propertiesResult = await pool.query(
      `
      SELECT
        p.id,
        p.title,
        p.slug,
        p.description,
        p.type,
        p."listingType",
        p.price,
        p.currency,
        p.address,
        p.city,
        p.state,
        p.country,
        p.bedrooms,
        p.bathrooms,
        p.area,
        p."areaUnit",
        p."createdAt"
      FROM "Property" p
      WHERE p."agentProfileId" = $1
        AND p.status = 'PUBLISHED'
      ORDER BY p."createdAt" DESC
      LIMIT 50
      `,
      [agentId]
    );

    return res.json({
      success: true,
      agent: {
        ...agent,
        name: agent.name || "Real Estate Agent",
        agencyName: agent.agencyName || "Independent Agent",
        description:
          agent.description ||
          "Contact this agent to learn more about their real estate services.",
        isVerified: Boolean(agent.isVerified),
      },
      properties: propertiesResult.rows,
    });
  } catch (error) {
    console.error("Public agent profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load this agent profile.",
    });
  }
});

module.exports = router;
