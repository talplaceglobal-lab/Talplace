
const express = require("express");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const pool = require("../db/pool.cjs");

const router = express.Router();

// =====================================================
// CLOUDINARY CONFIGURATION
// =====================================================

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// =====================================================
// IMAGE UPLOAD CONFIGURATION
// =====================================================

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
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
        new Error("Only JPG, PNG, WEBP and GIF images are allowed.")
      );
    }

    callback(null, true);
  },
});

// =====================================================
// AUTHENTICATION
// =====================================================

function requireAuth(req, res, next) {
  if (!req.session?.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Please log in to manage your account.",
    });
  }

  next();
}

// =====================================================
// USER FORMAT
// =====================================================

function formatUser(row) {
  return {
    id: row.id,
    name: row.name || "",
    email: row.email || "",
    phone: row.phone || "",
    image: row.image || "",
    profileImage: row.image || "",
    role: row.role,
  };
}

// =====================================================
// GET PROFILE
// GET /api/auth/profile
// =====================================================

router.get("/", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT "id", "name", "email", "phone", "image", "role"
       FROM public."User"
       WHERE "id" = $1
       LIMIT 1`,
      [req.session.user.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    const user = formatUser(result.rows[0]);

    return res.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Load profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your profile.",
    });
  }
});

// =====================================================
// UPDATE PROFILE
// PATCH /api/auth/profile
// PUT /api/auth/profile
// =====================================================

async function updateProfile(req, res) {
  try {
    const name =
      typeof req.body.name === "string"
        ? req.body.name.trim()
        : "";

    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    const phone =
      typeof req.body.phone === "string"
        ? req.body.phone.trim()
        : "";

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Full name and email address are required.",
      });
    }

    if (name.length > 120 || email.length > 254 || phone.length > 30) {
      return res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const result = await pool.query(
      `UPDATE public."User"
       SET "name" = $1,
           "email" = $2,
           "phone" = $3,
           "updatedAt" = NOW()
       WHERE "id" = $4
       RETURNING "id", "name", "email", "phone", "image", "role"`,
      [name, email, phone || null, req.session.user.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    const user = formatUser(result.rows[0]);

    req.session.user = {
      ...req.session.user,
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      image: user.image,
    };

    req.session.save((error) => {
      if (error) {
        console.error("Profile session update error:", error);

        return res.status(500).json({
          success: false,
          message: "Profile updated, but session refresh failed.",
        });
      }

      return res.json({
        success: true,
        message: "Profile updated successfully.",
        user,
      });
    });
  } catch (error) {
    console.error("Update profile error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "That email address is already in use.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update your profile.",
    });
  }
}

router.patch("/", requireAuth, updateProfile);
router.put("/", requireAuth, updateProfile);

// =====================================================
// CLOUDINARY IMAGE UPLOAD HELPER
// =====================================================

function uploadToCloudinary(fileBuffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "talplace/profile-images",
        resource_type: "image",
        transformation: [
          {
            width: 800,
            height: 800,
            crop: "limit",
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(fileBuffer);
  });
}

// =====================================================
// UPLOAD PROFILE PICTURE
// POST /api/auth/profile/photo
// =====================================================

router.post(
  "/photo",
  requireAuth,
  (req, res, next) => {
    upload.single("profileImage")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message || "Unable to process image.",
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a profile picture.",
        });
      }

      if (
        !process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET
      ) {
        return res.status(500).json({
          success: false,
          message: "Cloudinary is not configured on the server.",
        });
      }

      const uploadedImage = await uploadToCloudinary(req.file.buffer);

      if (!uploadedImage?.secure_url) {
        throw new Error("Cloudinary did not return an image URL.");
      }

      const result = await pool.query(
        `UPDATE public."User"
         SET "image" = $1,
             "updatedAt" = NOW()
         WHERE "id" = $2
         RETURNING "id", "name", "email", "phone", "image", "role"`,
        [uploadedImage.secure_url, req.session.user.id]
      );

      if (!result.rowCount) {
        return res.status(404).json({
          success: false,
          message: "Account not found.",
        });
      }

      const user = formatUser(result.rows[0]);

      req.session.user = {
        ...req.session.user,
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        image: user.image,
      };

      req.session.save((error) => {
        if (error) {
          console.error("Profile image session error:", error);

          return res.status(500).json({
            success: false,
            message: "Image uploaded, but session refresh failed.",
          });
        }

        return res.json({
          success: true,
          message: "Profile picture updated successfully.",
          user,
        });
      });
    } catch (error) {
      console.error("Profile picture upload error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload your profile picture.",
      });
    }
  }
);

module.exports = router;
