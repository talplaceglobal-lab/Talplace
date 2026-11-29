
const express = require("express");
const pool = require("../db/pool.cjs");

const router = express.Router();

// GET /api/hero-slides
// Public homepage endpoint: returns active hero slides only.
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                id,
                title,
                description,
                images,
                "badgeText",
                "buttonText",
                "buttonLink",
                "secondaryButtonText",
                "secondaryButtonLink",
                status,
                "createdAt",
                "updatedAt"
            FROM "HeroSlide"
            WHERE status = 'Active'
            ORDER BY "createdAt" ASC
        `);

        const slides = result.rows.map((row) => {
            const images = Array.isArray(row.images)
                ? row.images
                : [];

            return {
                id: row.id,
                title: row.title,
                description: row.description,
                images,
                imageUrl: images[0] || "",
                badgeText: row.badgeText || "",
                buttonText: row.buttonText || "Explore Properties",
                buttonLink: row.buttonLink || "/properties",
                secondaryButtonText:
                    row.secondaryButtonText || "Meet Our Agents",
                secondaryButtonLink:
                    row.secondaryButtonLink || "/agents",
            };
        });

        return res.json({
            success: true,
            slides,
        });
    } catch (error) {
        console.error("Public hero slides error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load homepage slides.",
        });
    }
});

module.exports = router;
