
const express = require("express");
const pool = require("../db/pool.cjs");

const router = express.Router();

// GET /api/about
// Public endpoint for the TALPLACE About page.
router.get("/", async (req, res) => {
  try {
    const [profileResult, teamResult] = await Promise.all([
      pool.query(`
        SELECT
          "companyName",
          "email",
          "phone",
          "website",
          "address",
          "description"
        FROM public."CompanyProfile"
        WHERE "id" = 1
        LIMIT 1
      `),

      pool.query(`
        SELECT
          "id",
          "name",
          "role",
          "bio",
          "image",
          "featured"
        FROM public."ManagementTeam"
        WHERE "status" = $1
        ORDER BY "featured" DESC, "createdAt" ASC
      `, ["Active"]),
    ]);

    const profile = profileResult.rows[0] || null;

    return res.status(200).json({
      success: true,
      profile,
      team: teamResult.rows,
    });
  } catch (error) {
    console.error("Load public About page:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load About page information.",
    });
  }
});

module.exports = router;
