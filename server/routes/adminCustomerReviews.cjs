
const express = require("express");
const { validate: isUuid } = require("uuid");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const allowedStatuses = ["Pending", "Approved", "Rejected"];

function formatReview(row) {
    return {
        id: row.id,
        customer: row.customer,
        subject: row.subject,
        rating: Number(row.rating),
        comment: row.comment,
        status: row.status,
        date: row.createdAt
            ? new Date(row.createdAt).toISOString().slice(0, 10)
            : null,
    };
}

// GET /api/admin/customer-reviews
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                "id",
                "customer",
                "subject",
                "rating",
                "comment",
                "status",
                "createdAt"
            FROM public."CustomerReviews"
            ORDER BY "createdAt" DESC
        `);

        return res.json({
            success: true,
            reviews: result.rows.map(formatReview),
        });
    } catch (error) {
        console.error("Get customer reviews error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not load customer reviews.",
        });
    }
});

// PATCH /api/admin/customer-reviews/:id/status
router.patch("/:id/status", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!isUuid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid review ID.",
        });
    }

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid review status.",
        });
    }

    try {
        const result = await pool.query(
            `
                UPDATE public."CustomerReviews"
                SET "status" = $1,
                    "updatedAt" = NOW()
                WHERE "id" = $2
                RETURNING
                    "id",
                    "customer",
                    "subject",
                    "rating",
                    "comment",
                    "status",
                    "createdAt"
            `,
            [status, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer review not found.",
            });
        }

        return res.json({
            success: true,
            message: `Review ${status.toLowerCase()} successfully.`,
            review: formatReview(result.rows[0]),
        });
    } catch (error) {
        console.error("Update customer review status error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update review status.",
        });
    }
});

// DELETE /api/admin/customer-reviews/:id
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
            `DELETE FROM public."CustomerReviews" WHERE "id" = $1`,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer review not found.",
            });
        }

        return res.json({
            success: true,
            message: "Customer review deleted successfully.",
        });
    } catch (error) {
        console.error("Delete customer review error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete customer review.",
        });
    }
});

module.exports = router;
