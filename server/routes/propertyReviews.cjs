const express = require("express");
const { randomUUID } = require("crypto");

const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");

const router = express.Router();

const MAX_COMMENT_LENGTH = 2000;

// GET /api/property-reviews/:propertyId
// Publicly returns approved reviews for publicly available properties.
router.get("/:propertyId", async (req, res) => {
    const { propertyId } = req.params;

    if (!propertyId || !propertyId.trim()) {
        return res.status(400).json({
            success: false,
            message: "Property ID is required.",
        });
    }

    try {
        const propertyResult = await pool.query(
            `
            SELECT "id"
            FROM public."Property"
            WHERE "id" = $1
              AND "status" = 'PUBLISHED'::"PropertyStatus"
              AND "availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
            LIMIT 1
            `,
            [propertyId]
        );

        if (propertyResult.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Property not found or is not available for public reviews.",
            });
        }

        const [summaryResult, reviewsResult] = await Promise.all([
            pool.query(
                `
                SELECT
                    COUNT(*)::integer AS "reviewCount",
                    COALESCE(ROUND(AVG("rating")::numeric, 2), 0) AS "averageRating"
                FROM public."PropertyReview"
                WHERE "propertyId" = $1
                  AND "status" = 'Approved'
                `,
                [propertyId]
            ),
            pool.query(
                `
                SELECT
                    r."id",
                    r."rating",
                    r."comment",
                    r."createdAt",
                    u."name" AS "reviewerName"
                FROM public."PropertyReview" r
                INNER JOIN public."User" u ON u."id" = r."userId"
                WHERE r."propertyId" = $1
                  AND r."status" = 'Approved'
                ORDER BY r."createdAt" DESC
                `,
                [propertyId]
            ),
        ]);

        return res.json({
            success: true,
            summary: {
                reviewCount: Number(summaryResult.rows[0].reviewCount),
                averageRating: Number(summaryResult.rows[0].averageRating),
            },
            reviews: reviewsResult.rows.map((review) => ({
                id: review.id,
                rating: Number(review.rating),
                comment: review.comment,
                reviewerName: review.reviewerName || "TalPlace user",
                createdAt: review.createdAt,
            })),
        });
    } catch (error) {
        console.error("Get property reviews error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load property reviews.",
        });
    }
});

// POST /api/property-reviews/:propertyId
// Only authenticated users can submit reviews.
router.post("/:propertyId", requireUserAuth, async (req, res) => {
    const { propertyId } = req.params;
    const rating = Number(req.body?.rating);
    const comment =
        typeof req.body?.comment === "string"
            ? req.body.comment.trim()
            : "";

    if (!propertyId || !propertyId.trim()) {
        return res.status(400).json({
            success: false,
            message: "Property ID is required.",
        });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
            success: false,
            message: "Rating must be a whole number between 1 and 5.",
        });
    }

    if (!comment || comment.length > MAX_COMMENT_LENGTH) {
        return res.status(400).json({
            success: false,
            message: "Please provide a comment of up to 2,000 characters.",
        });
    }

    try {
        const propertyResult = await pool.query(
            `
            SELECT "id"
            FROM public."Property"
            WHERE "id" = $1
              AND "status" = 'PUBLISHED'::"PropertyStatus"
              AND "availabilityStatus" = 'AVAILABLE'::"PropertyAvailabilityStatus"
            LIMIT 1
            `,
            [propertyId]
        );

        if (propertyResult.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Property not found or is not available for reviews.",
            });
        }

        const reviewId = randomUUID();

        const result = await pool.query(
            `
            INSERT INTO public."PropertyReview" (
                "id",
                "propertyId",
                "userId",
                "rating",
                "comment",
                "status",
                "createdAt",
                "updatedAt"
            )
            VALUES ($1, $2, $3, $4, $5, 'Pending', NOW(), NOW())
            RETURNING
                "id",
                "rating",
                "comment",
                "status",
                "createdAt"
            `,
            [
                reviewId,
                propertyId,
                req.user.id,
                rating,
                comment,
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Your review has been submitted and is awaiting admin approval.",
            review: result.rows[0],
        });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "You have already submitted a review for this property.",
            });
        }

        console.error("Submit property review error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit your property review.",
        });
    }
});

module.exports = router;