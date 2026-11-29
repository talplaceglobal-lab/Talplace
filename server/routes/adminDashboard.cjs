
const express = require("express");
const pool = require("../db/pool.cjs");

// Adjust this path if your middleware lives elsewhere.
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.get("/", requireAdmin, async (req, res) => {
  try {
    const [
      usersResult,
      propertiesResult,
      inspectionsResult,
      revenueResult,
      recentPropertiesResult,
      activitiesResult,
      invoicesResult,
      categoriesResult,
      locationsResult,
    ] = await Promise.all([
      // Users
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (
            WHERE "createdAt" >= NOW() - INTERVAL '30 days'
          )::int AS new_last_30_days
        FROM public."User"
      `),

      // Properties
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (
            WHERE LOWER("status"::text) = 'verified'
          )::int AS verified,
          COUNT(*) FILTER (
            WHERE LOWER("status"::text) IN
              ('pending', 'pending_verification', 'review')
          )::int AS pending,
          COUNT(*) FILTER (
            WHERE LOWER("status"::text) IN
              ('rejected', 'declined')
          )::int AS rejected
        FROM public."Property"
      `),

      // Inspections
      pool.query(`
        SELECT COUNT(*)::int AS total
        FROM public."Inspection"
      `),

      // Realized platform revenue, not property listing prices
      pool.query(`
        SELECT
          COALESCE(SUM("amount"), 0)::numeric AS total,
          COALESCE(SUM("amount") FILTER (
            WHERE "paidAt" >= DATE_TRUNC('month', NOW())
          ), 0)::numeric AS this_month
        FROM public."PlatformTransactions"
        WHERE UPPER("status") = 'PAID'
          AND "paidAt" IS NOT NULL
          AND "currency" = 'NGN'
      `),

      // Recent properties
      pool.query(`
        SELECT
          p."id",
          p."title",
          p."city",
          p."state",
          p."price",
          p."currency",
          p."listingType",
          p."status",
          p."createdAt",
          u."name" AS "ownerName",
          u."role" AS "ownerRole"
        FROM public."Property" p
        LEFT JOIN public."User" u
          ON u."id" = p."ownerId"
        ORDER BY p."createdAt" DESC
        LIMIT 5
      `),

      // Recent activity
      pool.query(`
        SELECT
          a."id",
          a."type",
          a."title",
          a."description",
          a."createdAt"
        FROM public."DashboardActivities" a
        ORDER BY a."createdAt" DESC
        LIMIT 8
      `),

      // Recent invoices
      pool.query(`
        SELECT
          "id",
          "invoiceNumber",
          "description",
          "amount",
          "currency",
          "status",
          "createdAt"
        FROM public."Invoices"
        ORDER BY "createdAt" DESC
        LIMIT 5
      `),

      // Property category distribution
      pool.query(`
        SELECT
          "type"::text AS "category",
          COUNT(*)::int AS "count"
        FROM public."Property"
        GROUP BY "type"::text
        ORDER BY COUNT(*) DESC
      `),

      // Property activity by location
      pool.query(`
        SELECT
          COALESCE(NULLIF("city", ''), 'Other locations') AS "location",
          COUNT(*)::int AS "count"
        FROM public."Property"
        GROUP BY COALESCE(NULLIF("city", ''), 'Other locations')
        ORDER BY COUNT(*) DESC
        LIMIT 5
      `),
    ]);

    const users = usersResult.rows[0];
    const properties = propertiesResult.rows[0];
    const inspections = inspectionsResult.rows[0];
    const revenue = revenueResult.rows[0];

    res.json({
      success: true,
      stats: {
        totalUsers: users.total,
        newUsersLast30Days: users.new_last_30_days,
        totalProperties: properties.total,
        verifiedProperties: properties.verified,
        pendingProperties: properties.pending,
        rejectedProperties: properties.rejected,
        inspectionsBooked: inspections.total,
        platformRevenue: Number(revenue.total),
        revenueThisMonth: Number(revenue.this_month),
      },
      recentProperties: recentPropertiesResult.rows,
      recentActivities: activitiesResult.rows,
      invoices: invoicesResult.rows,
      categories: categoriesResult.rows,
      locations: locationsResult.rows,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard data.",
    });
  }
});

module.exports = router;
