
const express = require("express");
const pool = require("../db/pool.cjs");

const router = express.Router();

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toParagraphs(value) {
  if (Array.isArray(value)) return value;

  if (typeof value !== "string" || !value.trim()) return [];

  // Support JSON-encoded content when it contains an array.
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Normal text content is handled below.
  }

  return value
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function serializePublicPost(row) {
  const contentImages = Array.isArray(row.contentImages)
    ? row.contentImages
    : [];

  const introduction = toParagraphs(row.description);
  const paragraphs = toParagraphs(row.content);

  return {
    id: row.id,
    _id: String(row.id),
    slug: slugify(row.title) + "-" + row.id,
    title: row.title,
    author: row.author || "TALPLACE Team",
    category: row.category,
    date: row.createdAt
      ? new Date(row.createdAt).toISOString().slice(0, 10)
      : "",
    image: row.featuredImage || contentImages[0] || "/house.png",
    images: contentImages,
    excerpt: introduction[0] || "",
    introduction,
    sections: paragraphs.length
      ? [
          {
            heading: "Read the Article",
            content: paragraphs,
            image: "",
          },
        ]
      : [],
    content: row.content,
    tags: row.category ? [row.category] : ["Real Estate"],
    readTime: `${Math.max(
      1,
      Math.ceil(
        paragraphs.join(" ").split(/\s+/).filter(Boolean).length / 200
      )
    )} Min Read`,
    quote: "",
  };
}

// GET /api/blog
// Public endpoint: return published posts only.
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        "id",
        "title",
        "author",
        "category",
        "description",
        "content",
        "featuredImage",
        "featuredAlt",
        "contentImages",
        "createdAt",
        "updatedAt"
      FROM "BlogPost"
      WHERE "status" = $1
      ORDER BY "createdAt" DESC, "id" DESC
    `, ["Published"]);

    return res.json({
      success: true,
      posts: result.rows.map(serializePublicPost),
    });
  } catch (error) {
    console.error("Fetch public blog posts failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load blog posts.",
    });
  }
});

// GET /api/blog/:slug/comments
// Public endpoint: return approved comments only.
router.get("/:slug/comments", async (req, res) => {
  try {
    const postsResult = await pool.query(`
      SELECT "id", "title"
      FROM "BlogPost"
      WHERE "status" = $1
    `, ["Published"]);

    const post = postsResult.rows.find(
      (row) => `${slugify(row.title)}-${row.id}` === req.params.slug
    );

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Published blog post not found.",
      });
    }

    const result = await pool.query(`
      SELECT
        "id",
        "name",
        "comment",
        "createdAt"
      FROM "BlogComment"
      WHERE "blogPostId" = $1
        AND "status" = $2
      ORDER BY "createdAt" ASC
    `, [post.id, "APPROVED"]);

    return res.json({
      success: true,
      comments: result.rows,
    });
  } catch (error) {
    console.error("Fetch blog comments failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load comments.",
    });
  }
});

// POST /api/blog/:slug/comments
// Guest comments require admin approval before publication.
router.post("/:slug/comments", async (req, res) => {
  try {
    const name = typeof req.body?.name === "string"
      ? req.body.name.trim()
      : "";

    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    const comment = typeof req.body?.comment === "string"
      ? req.body.comment.trim()
      : "";

    // Honeypot: silently accept automated submissions without saving.
    const website = typeof req.body?.website === "string"
      ? req.body.website.trim()
      : "";

    if (website) {
      return res.status(201).json({
        success: true,
        message: "Your comment has been submitted and is awaiting approval.",
      });
    }

    if (!name || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Name is required and must not exceed 120 characters.",
      });
    }

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (!comment || comment.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Comment is required and must not exceed 5,000 characters.",
      });
    }

    const postsResult = await pool.query(`
      SELECT "id", "title"
      FROM "BlogPost"
      WHERE "status" = $1
    `, ["Published"]);

    const post = postsResult.rows.find(
      (row) => `${slugify(row.title)}-${row.id}` === req.params.slug
    );

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Published blog post not found.",
      });
    }

    await pool.query(`
      INSERT INTO "BlogComment" (
        "blogPostId",
        "name",
        "email",
        "comment",
        "status"
      )
      VALUES ($1, $2, $3, $4, $5)
    `, [post.id, name, email, comment, "PENDING"]);

    return res.status(201).json({
      success: true,
      message: "Your comment has been submitted and is awaiting approval.",
    });
  } catch (error) {
    console.error("Submit blog comment failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your comment.",
    });
  }
});
// GET /api/blog/:slug
// Return one published article.
router.get("/:slug", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        "id",
        "title",
        "author",
        "category",
        "description",
        "content",
        "featuredImage",
        "featuredAlt",
        "contentImages",
        "createdAt",
        "updatedAt"
      FROM "BlogPost"
      WHERE "status" = $1
      ORDER BY "createdAt" DESC, "id" DESC
    `, ["Published"]);

    const post = result.rows
      .map(serializePublicPost)
      .find((item) => item.slug === req.params.slug);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Published blog post not found.",
      });
    }

    return res.json({
      success: true,
      post,
    });
  } catch (error) {
    console.error("Fetch public blog post failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load this blog post.",
    });
  }
});

module.exports = router;
