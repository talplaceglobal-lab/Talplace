
const express = require("express");
const pool = require("../db/pool.cjs");

const router = express.Router();

// GET /api/careers
// Public endpoint for the TALPLACE Careers page.
router.get("/", async (req, res) => {
  try {
    const [opportunitiesResult, programsResult] = await Promise.all([
      pool.query(`
        SELECT
          "id",
          "title",
          "category",
          "department",
          "type",
          "location",
          "description",
          "requirements",
          "emailSubject"
        FROM public."CareerOpportunity"
        WHERE "status" = $1
        ORDER BY "createdAt" DESC, "id" DESC
      `, ["Active"]),

      pool.query(`
        SELECT
          "id",
          "title",
          "tag",
          "description",
          "details",
          "action",
          "subject",
          "icon"
        FROM public."CareerProgram"
        WHERE "status" = $1
        ORDER BY "createdAt" ASC, "id" ASC
      `, ["Active"]),
    ]);

    return res.status(200).json({
      success: true,
      opportunities: opportunitiesResult.rows,
      programs: programsResult.rows,
    });
  } catch (error) {
    console.error("Load public careers page:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load careers information.",
    });
  }
});

module.exports = router;
