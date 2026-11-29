
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const multer = require("multer");
const cloudinary = require("../config/cloudinary.cjs");
const { Readable } = require("stream");




const router = express.Router();

const categories = [
  "Buying Guide",
  "Renting",
  "Investment",
  "Property News",
  "Selling Guide",
  "Lifestyle",
];

const statuses = ["Draft", "Published", "Archived"];

const allowedFields = [
  "title",
  "author",
  "category",
  "description",
  "content",
  "featuredImage",
  "featuredAlt",
  "contentImages",
  "status",
];

function validatePost(body) {
  const errors = [];

  for (const field of [
    "title",
    "author",
    "description",
    "content",
  ]) {
    if (
      typeof body[field] !== "string" ||
      !body[field].trim()
    ) {
      errors.push(`${field} is required.`);
    }
  }

  if (body.title?.trim().length > 255) {
    errors.push("Title must not exceed 255 characters.");
  }

  if (body.author?.trim().length > 150) {
    errors.push("Author must not exceed 150 characters.");
  }

  if (body.description?.trim().length > 300) {
    errors.push("Description must not exceed 300 characters.");
  }

  if (
    body.category !== undefined &&
    !categories.includes(body.category)
  ) {
    errors.push("Invalid blog category.");
  }

  if (
    body.status !== undefined &&
    !statuses.includes(body.status)
  ) {
    errors.push("Invalid blog status.");
  }

  if (
    body.contentImages !== undefined &&
    !Array.isArray(body.contentImages)
  ) {
    errors.push("contentImages must be an array.");
  }

  return errors;
}



function isCloudinaryImageUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes("/image/upload/")
    );
  } catch {
    return false;
  }
}

function validateBlogImages(body, existingPost = null) {
  const errors = [];

  if (body.featuredImage !== undefined) {
    const unchangedLegacyImage =
      existingPost &&
      body.featuredImage === existingPost.featuredImage;

    if (
      body.featuredImage &&
      !isCloudinaryImageUrl(body.featuredImage) &&
      !unchangedLegacyImage
    ) {
      errors.push("Featured image must be uploaded to Cloudinary.");
    }
  }

  if (body.contentImages !== undefined &&
    Array.isArray(body.contentImages)) {
    for (const image of body.contentImages) {
      const previousImage = existingPost?.contentImages?.find(
        (item) => item.id === image?.id
      );

      const unchangedLegacyImage =
        previousImage &&
        previousImage.src === image?.src;

      if (
        !isCloudinaryImageUrl(image?.src) &&
        !unchangedLegacyImage
      ) {
        errors.push(
          "Content images must be uploaded to Cloudinary."
        );
        break;
      }
    }
  }

  return errors;
}


function serializePost(row) {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    category: row.category,
    description: row.description,
    content: row.content,
    featuredImage: row.featuredImage,
    featuredAlt: row.featuredAlt,
    contentImages: row.contentImages || [],
    status: row.status,
    date: row.createdAt
      ? new Date(row.createdAt).toISOString().slice(0, 10)
      : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

// All blog management endpoints require an administrator.
router.use(requireAdmin);

// GET /api/admin/blog
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM "BlogPost"
      ORDER BY "createdAt" DESC
    `);

    return res.json({
      success: true,
      posts: result.rows.map(serializePost),
    });
  } catch (error) {
    console.error("Fetch blog posts failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch blog posts.",
    });
  }
});



const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
  },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype || !file.mimetype.startsWith("image/")) {
      return callback(new Error("Only image files are allowed."));
    }

    callback(null, true);
  },
});

router.post("/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "talplace/blog",
          resource_type: "image",
        },
        (error, uploadedImage) => {
          if (error) return reject(error);
          resolve(uploadedImage);
        }
      );

      Readable.from(req.file.buffer).pipe(stream);
    });

    return res.status(201).json({
      success: true,
      image: {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
      },
    });
  } catch (error) {
    console.error("Cloudinary upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Image upload failed. Please try again.",
    });
  }
});


// GET /api/admin/blog/comments
// List comments for administrator moderation.
router.get("/comments", async (req, res) => {
  try {
    const requestedStatus = String(req.query.status || "PENDING").toUpperCase();
    const allowedStatuses = ["PENDING", "APPROVED", "REJECTED", "ALL"];

    if (!allowedStatuses.includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid comment status filter.",
      });
    }

    const values = [];
    let statusCondition = "";

    if (requestedStatus !== "ALL") {
      values.push(requestedStatus);
      statusCondition = `WHERE c."status" = $1`;
    }

    const result = await pool.query(`
      SELECT
        c."id",
        c."blogPostId",
        c."name",
        c."email",
        c."comment",
        c."status",
        c."createdAt",
        c."updatedAt",
        p."title" AS "postTitle",
        p."id" AS "postId"
      FROM "BlogComment" c
      INNER JOIN "BlogPost" p
        ON p."id" = c."blogPostId"
      ${statusCondition}
      ORDER BY c."createdAt" DESC
    `, values);

    const comments = result.rows.map((row) => ({
      ...row,
      postSlug: `${String(row.postTitle || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")}-${row.postId}`,
    }));

    return res.json({
      success: true,
      comments,
    });
  } catch (error) {
    console.error("Fetch blog comments for moderation failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load blog comments.",
    });
  }
});

// PATCH /api/admin/blog/comments/:commentId/status
// Approve or reject a guest comment.
router.patch("/comments/:commentId/status", async (req, res) => {
  try {
    const { commentId } = req.params;
    const status = String(req.body?.status || "").toUpperCase();

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(commentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid comment ID.",
      });
    }

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be APPROVED or REJECTED.",
      });
    }

    const result = await pool.query(`
      UPDATE "BlogComment"
      SET
        "status" = $1,
        "updatedAt" = NOW()
      WHERE "id" = $2
      RETURNING
        "id",
        "name",
        "email",
        "comment",
        "status",
        "blogPostId",
        "createdAt",
        "updatedAt"
    `, [status, commentId]);

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Comment not found.",
      });
    }

    return res.json({
      success: true,
      message: status === "APPROVED"
        ? "Comment approved and published."
        : "Comment rejected.",
      comment: result.rows[0],
    });
  } catch (error) {
    console.error("Update blog comment status failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update comment status.",
    });
  }
});
// GET /api/admin/blog/:id
router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM "BlogPost" WHERE "id" = $1`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Blog post not found.",
      });
    }

    return res.json({
      success: true,
      post: serializePost(result.rows[0]),
    });
  } catch (error) {
    if (error.code === "22P02") {
      return res.status(400).json({
        success: false,
        message: "Invalid blog post ID.",
      });
    }

    console.error("Fetch blog post failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch this blog post.",
    });
  }
});

// POST /api/admin/blog
router.post("/", async (req, res) => {
  const errors = [
    ...validatePost(req.body),
    ...validateBlogImages(req.body),
  ];

  if (errors.length) {
    return res.status(400).json({
      success: false,
      message: errors.join(" "),
    });
  }


  const {
    title,
    author,
    category = "Buying Guide",
    description,
    content,
    featuredImage = "",
    featuredAlt = "",
    contentImages = [],
    status = "Draft",
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO "BlogPost" (
        "title", "author", "category", "description", "content",
        "featuredImage", "featuredAlt", "contentImages", "status"
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
      RETURNING *`,
      [
        title.trim(),
        author.trim(),
        category,
        description.trim(),
        content.trim(),
        featuredImage,
        featuredAlt,
        JSON.stringify(contentImages),
        status,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Blog post created successfully.",
      post: serializePost(result.rows[0]),
    });
  } catch (error) {
    console.error("Create blog post failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create blog post.",
    });
  }
});

// PUT /api/admin/blog/:id
router.put("/:id", async (req, res) => {
  const errors = validatePost(req.body);

  if (errors.length) {
    return res.status(400).json({
      success: false,
      message: errors.join(" "),
    });
  }

  try {
    const existingResult = await pool.query(
      `SELECT "featuredImage", "contentImages"
       FROM "BlogPost"
       WHERE "id" = $1`,
      [req.params.id]
    );

    if (!existingResult.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Blog post not found.",
      });
    }

    const imageErrors = validateBlogImages(
      req.body,
      existingResult.rows[0]
    );

    if (imageErrors.length) {
      return res.status(400).json({
        success: false,
        message: imageErrors.join(" "),
      });
    }
  } catch (error) {
    console.error("Blog image validation failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to validate blog images.",
    });
  }

  const fields = [];
  const values = [];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      let value = req.body[field];

      if (["title", "author", "description", "content"].includes(field)) {
        value = value.trim();
      }

      if (field === "contentImages") {
        value = JSON.stringify(value);
      }

      values.push(value);

      const placeholder = `$${values.length}${field === "contentImages" ? "::jsonb" : ""
        }`;

      fields.push(`"${field}" = ${placeholder}`);
    }
  }

  if (!fields.length) {
    return res.status(400).json({
      success: false,
      message: "No fields supplied to update.",
    });
  }

  fields.push('"updatedAt" = NOW()');
  values.push(req.params.id);

  try {
    const result = await pool.query(
      `UPDATE "BlogPost"
       SET ${fields.join(", ")}
       WHERE "id" = $${values.length}
       RETURNING *`,
      values
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Blog post not found.",
      });
    }

    return res.json({
      success: true,
      message: "Blog post updated successfully.",
      post: serializePost(result.rows[0]),
    });
  } catch (error) {
    if (error.code === "22P02") {
      return res.status(400).json({
        success: false,
        message: "Invalid blog post ID or image data.",
      });
    }

    console.error("Update blog post failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update blog post.",
    });
  }
});

// DELETE /api/admin/blog/:id
router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM "BlogPost"
       WHERE "id" = $1
       RETURNING "id"`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Blog post not found.",
      });
    }

    return res.json({
      success: true,
      message: "Blog post deleted successfully.",
      id: result.rows[0].id,
    });
  } catch (error) {
    if (error.code === "22P02") {
      return res.status(400).json({
        success: false,
        message: "Invalid blog post ID.",
      });
    }

    console.error("Delete blog post failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete blog post.",
    });
  }
});

module.exports = router;
