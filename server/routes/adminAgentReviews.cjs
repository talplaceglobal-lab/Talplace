
const express = require("express");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const VALID_STATUSES = ["Pending", "Approved", "Rejected"];

function isValidId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id
  );
}

// GET /api/admin/agent-reviews
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        "id",
        "customer",
        "agent",
        "rating",
        "comment",
        "status",
        "createdAt",
        "updatedAt"
      FROM public."AgentReviews"
      ORDER BY "createdAt" DESC
    `);

    const reviews = result.rows.map((row) => ({
      id: row.id,
      customer: row.customer,
      agent: row.agent,
      rating: row.rating,
      comment: row.comment,
      status: row.status,
      date: row.createdAt
        ? new Date(row.createdAt).toISOString().slice(0, 10)
        : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    return res.json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Fetch agent reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load agent reviews.",
    });
  }
});

// PATCH /api/admin/agent-reviews/:id/status
router.patch("/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid review ID.",
    });
  }

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be Pending, Approved, or Rejected.",
    });
  }

  try {
    const result = await pool.query(
      `
      UPDATE public."AgentReviews"
      SET
        "status" = $1,
        "updatedAt" = NOW()
      WHERE "id" = $2
      RETURNING *
      `,
      [status, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Agent review not found.",
      });
    }

    const row = result.rows[0];

    return res.json({
      success: true,
      message: `Review ${status.toLowerCase()} successfully.`,
      review: {
        id: row.id,
        customer: row.customer,
        agent: row.agent,
        rating: row.rating,
        comment: row.comment,
        status: row.status,
        date: row.createdAt
          ? new Date(row.createdAt).toISOString().slice(0, 10)
          : null,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      },
    });
  } catch (error) {
    console.error("Update agent review status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update review status.",
    });
  }
});

// DELETE /api/admin/agent-reviews/:id
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid review ID.",
    });
  }

  try {
    const result = await pool.query(
      `
      DELETE FROM public."AgentReviews"
      WHERE "id" = $1
      RETURNING "id"
      `,
      [id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Agent review not found.",
      });
    }

    return res.json({
      success: true,
      message: "Agent review deleted successfully.",
    });
  } catch (error) {
    console.error("Delete agent review error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete agent review.",
    });
  }
});

module.exports = router;
