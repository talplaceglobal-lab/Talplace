
const express = require("express");
const multer = require("multer");
const { Readable } = require("stream");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");
const cloudinary = require("../config/cloudinary.cjs");

const router = express.Router();

router.use(requireAdmin);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error("Upload a JPG, PNG, WEBP, or GIF image.")
            );
        }

        callback(null, true);
    },
});

const validStatuses = ["Active", "Inactive"];

function validateSlide(body) {
    const {
        title,
        description,
        images,
        status = "Active",
    } = body;

    if (!title?.trim()) {
        return "Slide title is required.";
    }

    if (!description?.trim()) {
        return "Slide description is required.";
    }

    if (
        !Array.isArray(images) ||
        images.length === 0 ||
        !images.every(
            (image) =>
                typeof image === "string" &&
                image.startsWith("https://res.cloudinary.com/")
        )
    ) {
        return "Add at least one valid Cloudinary image URL.";
    }

    if (!validStatuses.includes(status)) {
        return "Status must be Active or Inactive.";
    }

    return null;
}

function serializeSlide(row) {
    return {
        id: row.id,
        title: row.title,
        description: row.description,
        images: row.images || [],
        imageUrl: row.images?.[0] || "",
        badgeText: row["badgeText"],
        buttonText: row["buttonText"],
        buttonLink: row["buttonLink"],
        secondaryButtonText: row["secondaryButtonText"],
        secondaryButtonLink: row["secondaryButtonLink"],
        status: row.status,
        createdAt: row["createdAt"],
        updatedAt: row["updatedAt"],
    };
}

// GET /api/admin/hero-slides
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT *
      FROM "HeroSlide"
      ORDER BY "createdAt" DESC
    `);

        res.json({
            success: true,
            slides: result.rows.map(serializeSlide),
        });
    } catch (error) {
        console.error("Get hero slides error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load hero slides.",
        });
    }
});

// GET /api/admin/hero-slides/:id
router.get("/:id", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM "HeroSlide" WHERE id = $1`,
            [req.params.id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Hero slide not found.",
            });
        }

        res.json({
            success: true,
            slide: serializeSlide(result.rows[0]),
        });
    } catch (error) {
        console.error("Get hero slide error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load hero slide.",
        });
    }
});

// POST /api/admin/hero-slides/upload
router.post("/upload", (req, res) => {
    upload.single("image")(req, res, async (uploadError) => {
        if (uploadError) {
            return res.status(400).json({
                success: false,
                message: uploadError.message || "Image upload failed.",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Select an image to upload.",
            });
        }

        try {
            const uploaded = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    {
                        folder: "talplace/hero-slides",
                        resource_type: "image",
                    },
                    (error, result) => {
                        if (error) return reject(error);
                        resolve(result);
                    }
                );

                Readable.from(req.file.buffer).pipe(stream);
            });

            res.status(201).json({
                success: true,
                image: {
                    url: uploaded.secure_url,
                    publicId: uploaded.public_id,
                },
            });
        } catch (error) {
            console.error("Hero image upload error:", error);
            res.status(500).json({
                success: false,
                message: "Unable to upload image.",
            });
        }
    });
});

// POST /api/admin/hero-slides
router.post("/", async (req, res) => {
    const validationError = validateSlide(req.body);

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError,
        });
    }

    const {
        title,
        description,
        images,
        badgeText = "",
        buttonText = "Explore Properties",
        buttonLink = "/properties",
        secondaryButtonText = "Meet Our Agents",
        secondaryButtonLink = "/agents",
        status = "Active",
    } = req.body;

    try {
        const { randomUUID } = require("crypto");

        // Inside your POST route:
        const id = randomUUID();

        const result = await pool.query(
            `INSERT INTO "HeroSlide" (
    "id",
    "title",
    "description",
    "images",
    "badgeText",
    "buttonText",
    "buttonLink",
    "secondaryButtonText",
    "secondaryButtonLink",
    "status"
  )
  VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10)
  RETURNING *`,
            [
                id,
                title,
                description,
                JSON.stringify(images || []),
                badgeText || "",
                buttonText || "Explore Properties",
                buttonLink || "/properties",
                secondaryButtonText || "Meet Our Agents",
                secondaryButtonLink || "/agents",
                status || "Active",
            ]
        );

        return res.status(201).json({
            success: true,
            slide: result.rows[0],
        });
    } catch (error) {
        console.error("CREATE HERO SLIDE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create hero slide.",
            ...(process.env.NODE_ENV !== "production" && {
                error: error.message,
                code: error.code,
                detail: error.detail,
            }),
        });
    }
});

// PUT /api/admin/hero-slides/:id
router.put("/:id", async (req, res) => {
    const validationError = validateSlide(req.body);

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError,
        });
    }

    const {
        title,
        description,
        images,
        badgeText = "",
        buttonText = "Explore Properties",
        buttonLink = "/properties",
        secondaryButtonText = "Meet Our Agents",
        secondaryButtonLink = "/agents",
        status = "Active",
    } = req.body;

    try {
        const result = await pool.query(
            `UPDATE "HeroSlide"
       SET "title" = $1,
           "description" = $2,
           "images" = $3::jsonb,
           "badgeText" = $4,
           "buttonText" = $5,
           "buttonLink" = $6,
           "secondaryButtonText" = $7,
           "secondaryButtonLink" = $8,
           "status" = $9,
           "updatedAt" = NOW()
       WHERE id = $10
       RETURNING *`,
            [
                title.trim(),
                description.trim(),
                JSON.stringify(images),
                badgeText,
                buttonText,
                buttonLink,
                secondaryButtonText,
                secondaryButtonLink,
                status,
                req.params.id,
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Hero slide not found.",
            });
        }

        res.json({
            success: true,
            slide: serializeSlide(result.rows[0]),
        });
    } catch (error) {
        console.error("Update hero slide error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update hero slide.",
        });
    }
});

// DELETE /api/admin/hero-slides/:id
router.delete("/:id", async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM "HeroSlide" WHERE id = $1 RETURNING id`,
            [req.params.id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Hero slide not found.",
            });
        }

        res.json({
            success: true,
            message: "Hero slide deleted.",
        });
    } catch (error) {
        console.error("Delete hero slide error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to delete hero slide.",
        });
    }
});

module.exports = router;
