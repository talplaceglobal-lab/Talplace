const express = require("express");
const { randomUUID } = require("crypto");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const categories = [
  "General",
  "Buying",
  "Renting",
  "Agents",
  "Payments",
];

const statuses = ["Published", "Draft"];

function validateFaq(body) {
  const { question, answer, category, status } = body;

  if (
    typeof question !== "string" ||
    !question.trim()
  ) {
    return "Please provide an FAQ question.";
  }

  if (
    typeof answer !== "string" ||
    !answer.trim()
  ) {
    return "Please provide an FAQ answer.";
  }

  if (!categories.includes(category)) {
    return "Invalid FAQ category.";
  }

  if (!statuses.includes(status)) {
    return "Invalid FAQ status.";
  }

  return null;
}

// GET /api/admin/faqs
// Get all FAQs
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM "FAQ"
      ORDER BY "createdAt" DESC
    `);

    res.json({
      success: true,
      faqs: result.rows,
    });
  } catch (error) {
    console.error("GET FAQS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve FAQs.",
    });
  }
});

// GET /api/admin/faqs/:id
// Get one FAQ
router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM "FAQ" WHERE "id" = $1`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found.",
      });
    }

    res.json({
      success: true,
      faq: result.rows[0],
    });
  } catch (error) {
    console.error("GET FAQ ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve FAQ.",
    });
  }
});

// POST /api/admin/faqs
// Create an FAQ
router.post("/", async (req, res) => {
  try {
    const validationError = validateFaq(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      question,
      answer,
      category,
      status,
    } = req.body;

    const id = randomUUID();

    const result = await pool.query(
      `INSERT INTO "FAQ" (
        "id",
        "question",
        "answer",
        "category",
        "status"
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        id,
        question.trim(),
        answer.trim(),
        category,
        status,
      ]
    );

    res.status(201).json({
      success: true,
      message: "FAQ created successfully.",
      faq: result.rows[0],
    });
  } catch (error) {
    console.error("CREATE FAQ ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create FAQ.",
    });
  }
});

// PUT /api/admin/faqs/:id
// Edit an FAQ
router.put("/:id", async (req, res) => {
  try {
    const validationError = validateFaq(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      question,
      answer,
      category,
      status,
    } = req.body;

    const result = await pool.query(
      `UPDATE "FAQ"
       SET
         "question" = $1,
         "answer" = $2,
         "category" = $3,
         "status" = $4,
         "updatedAt" = NOW()
       WHERE "id" = $5
       RETURNING *`,
      [
        question.trim(),
        answer.trim(),
        category,
        status,
        req.params.id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found.",
      });
    }

    res.json({
      success: true,
      message: "FAQ updated successfully.",
      faq: result.rows[0],
    });
  } catch (error) {
    console.error("UPDATE FAQ ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update FAQ.",
    });
  }
});

// PATCH /api/admin/faqs/:id/status
// Publish or unpublish an FAQ
router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!statuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid FAQ status.",
      });
    }

    const result = await pool.query(
      `UPDATE "FAQ"
       SET "status" = $1, "updatedAt" = NOW()
       WHERE "id" = $2
       RETURNING *`,
      [status, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found.",
      });
    }

    res.json({
      success: true,
      message: "FAQ status updated successfully.",
      faq: result.rows[0],
    });
  } catch (error) {
    console.error("UPDATE FAQ STATUS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update FAQ status.",
    });
  }
});

// DELETE /api/admin/faqs/:id
// Delete an FAQ
router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM "FAQ"
       WHERE "id" = $1
       RETURNING "id"`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found.",
      });
    }

    res.json({
      success: true,
      message: "FAQ deleted successfully.",
      id: result.rows[0].id,
    });
  } catch (error) {
    console.error("DELETE FAQ ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete FAQ.",
    });
  }
});

module.exports = router;