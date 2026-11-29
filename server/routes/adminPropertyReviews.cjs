const express = require("express");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const allowedStatuses = ["Pending", "Approved", "Rejected"];

function formatReview(row) {
    return {
        id: row.id,
        propertyId: row.propertyId,
        propertyTitle: row.propertyTitle,
        reviewerName: row.reviewerName || "TalPlace user",
        reviewerEmail: row.reviewerEmail,
        rating: Number(row.rating),
        comment: row.comment,
        status: row.status,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
    };
}

// GET /api/admin/property-reviews
// Optional query: ?status=Pending
router.get("/", async (req, res) => {
    const { status } = req.query;

    if (status && !allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid review status filter.",
        });
    }

    try {
        const values = [];
        let statusCondition = "";

        if (status) {
            values.push(status);
            statusCondition = `WHERE r."status" = $${values.length}`;
        }

        const result = await pool.query(
            `
            SELECT
                r."id",
                r."propertyId",
                p."title" AS "propertyTitle",
                u."name" AS "reviewerName",
                u."email" AS "reviewerEmail",
                r."rating",
                r."comment",
                r."status",
                r."createdAt",
                r."updatedAt"
            FROM public."PropertyReview" r
            INNER JOIN public."Property" p
                ON p."id" = r."propertyId"
            INNER JOIN public."User" u
                ON u."id" = r."userId"
            ${statusCondition}
            ORDER BY r."createdAt" DESC
            `,
            values
        );

        return res.json({
            success: true,
            reviews: result.rows.map(formatReview),
            counts: {
                total: result.rowCount,
                pending: result.rows.filter(
                    (review) => review.status === "Pending"
                ).length,
                approved: result.rows.filter(
                    (review) => review.status === "Approved"
                ).length,
                rejected: result.rows.filter(
                    (review) => review.status === "Rejected"
                ).length,
            },
        });
    } catch (error) {
        console.error("Get admin property reviews error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not load property reviews.",
        });
    }
});

// PATCH /api/admin/property-reviews/:id/status
router.patch("/:id/status", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!id || !id.trim()) {
        return res.status(400).json({
            success: false,
            message: "Review ID is required.",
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
            UPDATE public."PropertyReview"
            SET "status" = $1,
                "updatedAt" = NOW()
            WHERE "id" = $2
            RETURNING
                "id",
                "propertyId",
                "rating",
                "comment",
                "status",
                "createdAt",
                "updatedAt"
            `,
            [status, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Property review not found.",
            });
        }

        return res.json({
            success: true,
            message: `Review ${status.toLowerCase()} successfully.`,
            review: result.rows[0],
        });
    } catch (error) {
        console.error("Update property review status error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update property review status.",
        });
    }
});

// DELETE /api/admin/property-reviews/:id
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    if (!id || !id.trim()) {
        return res.status(400).json({
            success: false,
            message: "Review ID is required.",
        });
    }

    try {
        const result = await pool.query(
            `
            DELETE FROM public."PropertyReview"
            WHERE "id" = $1
            `,
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Property review not found.",
            });
        }

        return res.json({
            success: true,
            message: "Property review deleted successfully.",
        });
    } catch (error) {
        console.error("Delete property review error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete property review.",
        });
    }
});

module.exports = router;