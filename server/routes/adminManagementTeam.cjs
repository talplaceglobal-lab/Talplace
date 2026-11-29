
const express = require("express");
const crypto = require("crypto");
const multer = require("multer");
const { Readable } = require("stream");

const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");
const cloudinary = require("../config/cloudinary.cjs");

const router = express.Router();

router.use(requireAdmin);

const VALID_STATUSES = ["Active", "Inactive"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

// Receive uploaded images in memory before sending them to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      return callback(
        new Error("Only JPEG, PNG, WebP, and GIF images are allowed.")
      );
    }

    callback(null, true);
  },
});

// Return image upload errors as JSON.
function handleImageUpload(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (!error) return next();

    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Image size must not exceed 5 MB."
        : error.message || "Unable to receive image.";

    return res.status(400).json({
      success: false,
      message,
    });
  });
}

// Upload an image to Cloudinary and return its secure URL.
function uploadImageToCloudinary(file) {
  if (!file) return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "talplace/management-team",
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);

        if (!result?.secure_url) {
          return reject(new Error("Cloudinary did not return an image URL."));
        }

        resolve(result.secure_url);
      }
    );

    Readable.from(file.buffer).pipe(stream);
  });
}

// Validate text and other form fields.
function validateMember(body = {}) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const role = typeof body.role === "string" ? body.role.trim() : "";
  const bio = typeof body.bio === "string" ? body.bio.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  const status = body.status || "Active";
  const featured = body.featured === true || body.featured === "true";

  if (!name || !role || !bio) {
    return {
      error: "Name, job title, and biography are required.",
    };
  }

  if (name.length > 150 || role.length > 150) {
    return {
      error: "Name and job title must be 150 characters or fewer.",
    };
  }

  if (bio.length > 10000) {
    return {
      error: "Biography must be 10,000 characters or fewer.",
    };
  }

  if (email.length > 254) {
    return {
      error: "Email address is too long.",
    };
  }

  // Correct email validation regex.
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      error: "Please enter a valid email address.",
    };
  }

  if (!VALID_STATUSES.includes(status)) {
    return {
      error: "Status must be Active or Inactive.",
    };
  }

  return {
    value: {
      name,
      role,
      email: email || null,
      bio,
      featured,
      status,
    },
  };
}

// Validate UUIDs.
function isValidId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id
  );
}

// GET /api/admin/management-team
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        "id",
        "name",
        "role",
        "email",
        "bio",
        "image",
        "featured",
        "status",
        "createdAt",
        "updatedAt"
      FROM public."ManagementTeam"
      ORDER BY "createdAt" DESC
    `);

    return res.json({
      success: true,
      team: result.rows,
    });
  } catch (error) {
    console.error("Fetch management team error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load management team.",
    });
  }
});

// POST /api/admin/management-team
// IMPORTANT: Multer must run before validateMember(req.body).
router.post("/", handleImageUpload, async (req, res) => {
  const validation = validateMember(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const { name, role, email, bio, featured, status } = validation.value;

  try {
    const image = await uploadImageToCloudinary(req.file);
    const id = crypto.randomUUID();

    const result = await pool.query(
      `
      INSERT INTO public."ManagementTeam" (
        "id",
        "name",
        "role",
        "email",
        "bio",
        "image",
        "featured",
        "status",
        "createdAt",
        "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
      RETURNING *
      `,
      [id, name, role, email, bio, image || "", featured, status]
    );

    return res.status(201).json({
      success: true,
      message: "Team member added successfully.",
      member: result.rows[0],
    });
  } catch (error) {
    console.error("Create management team member error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add team member.",
    });
  }
});

// PUT /api/admin/management-team/:id
// IMPORTANT: Multer must run before validateMember(req.body).
router.put("/:id", handleImageUpload, async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid team member ID.",
    });
  }

  const validation = validateMember(req.body);

  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const { name, role, email, bio, featured, status } = validation.value;

  try {
    const uploadedImage = await uploadImageToCloudinary(req.file);

    const result = await pool.query(
      `
      UPDATE public."ManagementTeam"
      SET
        "name" = $1,
        "role" = $2,
        "email" = $3,
        "bio" = $4,
        "image" = COALESCE($5, "image"),
        "featured" = $6,
        "status" = $7,
        "updatedAt" = NOW()
      WHERE "id" = $8
      RETURNING *
      `,
      [name, role, email, bio, uploadedImage, featured, status, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
      });
    }

    return res.json({
      success: true,
      message: "Team member updated successfully.",
      member: result.rows[0],
    });
  } catch (error) {
    console.error("Update management team member error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update team member.",
    });
  }
});

// PATCH /api/admin/management-team/:id/status
router.patch("/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!isValidId(id) || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid team member ID or status.",
    });
  }

  try {
    const result = await pool.query(
      `
      UPDATE public."ManagementTeam"
      SET "status" = $1, "updatedAt" = NOW()
      WHERE "id" = $2
      RETURNING *
      `,
      [status, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
      });
    }

    return res.json({
      success: true,
      member: result.rows[0],
    });
  } catch (error) {
    console.error("Toggle management team status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update member status.",
    });
  }
});

// PATCH /api/admin/management-team/:id/featured
router.patch("/:id/featured", async (req, res) => {
  const { id } = req.params;
  const { featured } = req.body || {};

  if (!isValidId(id) || typeof featured !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Invalid team member ID or featured value.",
    });
  }

  try {
    const result = await pool.query(
      `
      UPDATE public."ManagementTeam"
      SET "featured" = $1, "updatedAt" = NOW()
      WHERE "id" = $2
      RETURNING *
      `,
      [featured, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
      });
    }

    return res.json({
      success: true,
      member: result.rows[0],
    });
  } catch (error) {
    console.error("Toggle featured leader error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update featured status.",
    });
  }
});

// DELETE /api/admin/management-team/:id
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid team member ID.",
    });
  }

  try {
    const result = await pool.query(
      `
      DELETE FROM public."ManagementTeam"
      WHERE "id" = $1
      RETURNING "id"
      `,
      [id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
      });
    }

    return res.json({
      success: true,
      message: "Team member deleted successfully.",
    });
  } catch (error) {
    console.error("Delete management team member error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete team member.",
    });
  }
});

module.exports = router;
