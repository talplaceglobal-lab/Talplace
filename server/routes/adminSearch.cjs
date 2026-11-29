
const express = require("express");
const router = express.Router();

const pool = require("../db/pool.cjs");

// IMPORTANT: Change this import to the actual location of
// your existing admin authentication middleware.
const requireAdmin = require("../middleware/requireAdmin.cjs");

router.get("/", requireAdmin, async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (q.length < 2) {
      return res.json({ success: true, results: [] });
    }

    const search = `%${q.replace(/[%_\\]/g, "\\$&")}%`;

    const sql = `
      SELECT *
      FROM (
        SELECT
          u.id::text AS id,
          COALESCE(u.name, 'Unnamed user') AS title,
          COALESCE(u.email, '') AS subtitle,
          'User' AS type,
          '/admin/users' AS href,
          u."createdAt" AS "createdAt"
        FROM public."User" u
        WHERE
          u.name ILIKE $1 OR
          u.email ILIKE $1 OR
          u.phone ILIKE $1

        UNION ALL

        SELECT
          p.id::text AS id,
          p.title AS title,
          CONCAT_WS(', ', p.city, p.state) AS subtitle,
          'Property' AS type,
          '/admin/properties' AS href,
          p."createdAt" AS "createdAt"
        FROM public."Property" p
        WHERE
          p.title ILIKE $1 OR
          p.address ILIKE $1 OR
          p.city ILIKE $1 OR
          p.state ILIKE $1 OR
          p.slug ILIKE $1

        UNION ALL

        SELECT
          ap.id::text AS id,
          COALESCE(ap."agencyName", u.name, 'Agent') AS title,
          COALESCE(u.email, '') AS subtitle,
          'Agent' AS type,
          '/admin/agents' AS href,
          ap."createdAt" AS "createdAt"
        FROM public."AgentProfile" ap
        INNER JOIN public."User" u ON u.id = ap."userId"
        WHERE
          ap."agencyName" ILIKE $1 OR
          ap."licenseNumber" ILIKE $1 OR
          ap.bio ILIKE $1 OR
          u.name ILIKE $1 OR
          u.email ILIKE $1

        UNION ALL

        SELECT
          i.id::text AS id,
          CONCAT('Inspection: ', p.title) AS title,
          CONCAT_WS(
            ' · ',
            u.name,
            TO_CHAR(i."scheduledAt", 'DD Mon YYYY')
          ) AS subtitle,
          'Inspection' AS type,
          '/admin/inspection' AS href,
          i."createdAt" AS "createdAt"
        FROM public."Inspection" i
        INNER JOIN public."Property" p ON p.id = i."propertyId"
        INNER JOIN public."User" u ON u.id = i."userId"
        WHERE
          p.title ILIKE $1 OR
          u.name ILIKE $1 OR
          u.email ILIKE $1 OR
          i.status::text ILIKE $1
      ) AS search_results
      ORDER BY "createdAt" DESC NULLS LAST
      LIMIT 20
    `;

    const { rows } = await pool.query(sql, [search]);

    return res.json({
      success: true,
      results: rows,
    });
  } catch (error) {
    console.error("Admin search failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search admin records.",
    });
  }
});

module.exports = router;
