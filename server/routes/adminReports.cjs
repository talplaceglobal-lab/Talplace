
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

const periodOptions = {
  "30days": 30,
  "3months": 90,
  "6months": 180,
  "12months": 365,
};

const reportTypes = [
  "overview",
  "users",
  "properties",
  "inspections",
  "verification",
];

router.get("/", requireAdmin, async (req, res) => {
  const period = req.query.period || "6months";
  const reportType = req.query.type || "overview";
  const days = periodOptions[period];

  if (!days || !reportTypes.includes(reportType)) {
    return res.status(400).json({
      success: false,
      message: "Invalid reporting period or report category.",
    });
  }

  try {
    const [
      totalsResult,
      monthlyResult,
      listingsResult,
      verificationResult,
      activityResult,
    ] = await Promise.all([
      // Current platform totals
      pool.query(`
        SELECT
          (SELECT COUNT(*) FROM "User")::int AS "totalUsers",
          (SELECT COUNT(*) FROM "Property")::int AS "totalProperties",
          (
            SELECT COUNT(*)
            FROM "User"
            WHERE "role" = 'AGENT'
              AND "isActive" = TRUE
          )::int AS "activeAgents",
          (
            SELECT COUNT(*)
            FROM "Inspection"
          )::int AS "totalInspections"
      `),

      // Monthly activity for the selected period
      pool.query(
        `
          WITH months AS (
            SELECT generate_series(
              date_trunc('month', NOW() - ($1::int * INTERVAL '1 day')),
              date_trunc('month', NOW()),
              INTERVAL '1 month'
            ) AS month_start
          )
          SELECT
            TO_CHAR(m.month_start, 'YYYY-MM') AS "monthKey",
            TO_CHAR(m.month_start, 'Mon') AS "month",
            (
              SELECT COUNT(*)::int
              FROM "User" u
              WHERE u."createdAt" >= m.month_start
                AND u."createdAt" < m.month_start + INTERVAL '1 month'
            ) AS "users",
            (
              SELECT COUNT(*)::int
              FROM "Property" p
              WHERE p."createdAt" >= m.month_start
                AND p."createdAt" < m.month_start + INTERVAL '1 month'
            ) AS "properties",
            (
              SELECT COUNT(*)::int
              FROM "Inspection" i
              WHERE i."createdAt" >= m.month_start
                AND i."createdAt" < m.month_start + INTERVAL '1 month'
            ) AS "inspections"
          FROM months m
          ORDER BY m.month_start
        `,
        [days]
      ),

      // Listing categories
      pool.query(`
        SELECT
          CASE
            WHEN LOWER(COALESCE(p."listingType"::text, '')) IN ('rent', 'for rent')
              THEN 'For Rent'
            WHEN LOWER(COALESCE(p."listingType"::text, '')) IN ('sale', 'for sale')
              THEN 'For Sale'
            WHEN LOWER(COALESCE(p."listingType"::text, '')) IN ('shortlet', 'short-let', 'short let')
              THEN 'Short Let'
            WHEN LOWER(COALESCE(p."type"::text, '')) = 'land'
              THEN 'Land'
            WHEN LOWER(COALESCE(p."type"::text, '')) = 'commercial'
              THEN 'Commercial'
            ELSE 'Other'
          END AS "category",
          COUNT(*)::int AS "count"
        FROM "Property" p
        GROUP BY 1
        ORDER BY "count" DESC
      `),

      // Verification decisions within the selected period
      pool.query(
        `
          SELECT
            "status" AS "name",
            COUNT(*)::int AS "count"
          FROM "VerificationRequest"
          WHERE "createdAt" >= NOW() - ($1::int * INTERVAL '1 day')
          GROUP BY "status"
        `,
        [days]
      ),

      // Recent events from the platform
      pool.query(`
        SELECT *
        FROM (
          SELECT
            'user-' || u."id" AS "id",
            'New user registered' AS "title",
            COALESCE(u."name", u."email", 'New user') AS "detail",
            u."createdAt" AS "createdAt",
            'New' AS "status"
          FROM "User" u

          UNION ALL

          SELECT
            'property-' || p."id" AS "id",
            'New property listing submitted' AS "title",
            COALESCE(p."title", 'Property listing') AS "detail",
            p."createdAt" AS "createdAt",
            'New' AS "status"
          FROM "Property" p

          UNION ALL

          SELECT
            'inspection-' || i."id" AS "id",
            'Inspection booking created' AS "title",
            COALESCE(p."title", 'Property inspection') AS "detail",
            i."createdAt" AS "createdAt",
            i."status" AS "status"
          FROM "Inspection" i
          LEFT JOIN "Property" p ON p."id" = i."propertyId"

          UNION ALL

          SELECT
            'verification-' || vr."id" AS "id",
            'Verification request submitted' AS "title",
            COALESCE(u."name", u."email", 'Applicant') AS "detail",
            vr."createdAt" AS "createdAt",
            vr."status" AS "status"
          FROM "VerificationRequest" vr
          LEFT JOIN "User" u ON u."id" = vr."userId"
        ) events
        ORDER BY "createdAt" DESC
        LIMIT 10
      `),
    ]);

    const totals = totalsResult.rows[0];

    const verificationCounts = {
      Approved: 0,
      Pending: 0,
      Rejected: 0,
    };

    for (const item of verificationResult.rows) {
      if (item.name in verificationCounts) {
        verificationCounts[item.name] = item.count;
      }
    }

    const verificationTotal = Object.values(
      verificationCounts
    ).reduce((sum, count) => sum + count, 0);

    const verification = Object.entries(verificationCounts).map(
      ([name, count]) => ({
        name,
        count,
        value: verificationTotal
          ? Math.round((count / verificationTotal) * 100)
          : 0,
      })
    );

    res.json({
      success: true,
      period,
      reportType,
      stats: {
        totalUsers: totals.totalUsers,
        totalProperties: totals.totalProperties,
        activeAgents: totals.activeAgents,
        totalInspections: totals.totalInspections,
      },
      monthlyData: monthlyResult.rows,
      listingData: listingsResult.rows,
      verificationData: verification,
      activityData: activityResult.rows,
    });
  } catch (error) {
    console.error("Failed to generate admin reports:", error);

    res.status(500).json({
      success: false,
      message: "Failed to generate reports. Check the server logs.",
    });
  }
});

module.exports = router;
