
const express = require("express");
const { validate: isUuid } = require("uuid");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const ALLOWED_STATUSES = ["Pending", "Approved", "Rejected"];

function formatReview(row) {
    return {
        id: row.id,
        customer: row.customer,
        owner: row.owner,
        rating: String(row.rating),
        comment: row.comment,
        status: row.status,
        date: row.createdAt
            ? new Date(row.createdAt).toISOString().slice(0, 10)
            : "",
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
    };
}

// GET /api/admin/owner-reviews
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                "id",
                "customer",
                "owner",
                "rating",
                "comment",
                "status",
                "createdAt",
                "updatedAt"
            FROM public."OwnerReviews"
            ORDER BY "createdAt" DESC
        `);

        res.json({
            success: true,
            reviews: result.rows.map(formatReview),
        });
    } catch (error) {
        console.error("Get owner reviews error:", error);
        res.status(500).json({
            success: false,
            message: "Could not load owner reviews.",
        });
    }
});

// PATCH /api/admin/owner-reviews/:id/status
router.patch("/:id/status", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!isUuid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid review ID.",
        });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid review status.",
        });
    }

    try {
        const result = await pool.query(
            `
            UPDATE public."OwnerReviews"
            SET "status" = $1, "updatedAt" = NOW()
            WHERE "id" = $2
            RETURNING
                "id", "customer", "owner", "rating",
                "comment", "status", "createdAt", "updatedAt"
            `,
            [status, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Owner review not found.",
            });
        }

        res.json({
            success: true,
            review: formatReview(result.rows[0]),
            message: `Review ${status.toLowerCase()} successfully.`,
        });
    } catch (error) {
        console.error("Update owner review error:", error);
        res.status(500).json({
            success: false,
            message: "Could not update owner review.",
        });
    }
});

// DELETE /api/admin/owner-reviews/:id
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    if (!isUuid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid review ID.",
        });
    }

    try {
        const result = await pool.query(
            `DELETE FROM public."OwnerReviews" WHERE "id" = $1`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Owner review not found.",
            });
        }

        res.json({
            success: true,
            message: "Owner review deleted successfully.",
        });
    } catch (error) {
        console.error("Delete owner review error:", error);
        res.status(500).json({
            success: false,
            message: "Could not delete owner review.",
        });
    }
});

module.exports = router;
