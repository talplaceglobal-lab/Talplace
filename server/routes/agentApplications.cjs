const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const pool = require("../db/pool.cjs");
const requireUserAuth = require("../middleware/requireUserAuth.cjs");

const router = express.Router();

const uploadDirectory = path.join(
  __dirname,
  "../private-uploads/agent-ids"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (_req, file, callback) => {
    const extensionByMime = {
      "application/pdf": ".pdf",
      "image/jpeg": ".jpg",
      "image/png": ".png",
    };

    callback(
      null,
      `${crypto.randomUUID()}${extensionByMime[file.mimetype]}`
    );
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(
        new Error("Upload a PDF, JPG, JPEG, or PNG document.")
      );
    }

    callback(null, true);
  },
});

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function removeUploadedFile(file) {
  if (!file?.path) return;

  fs.unlink(file.path, () => {});
}

// POST /api/agent-applications
router.post(
  "/",
  requireUserAuth,
  (req, res) => {
    upload.single("idDocument")(req, res, async (uploadError) => {
      if (uploadError) {
        const isSizeError = uploadError.code === "LIMIT_FILE_SIZE";

        return res.status(400).json({
          success: false,
          message: isSizeError
            ? "The identification document must not exceed 5MB."
            : uploadError.message || "Invalid identification document.",
        });
      }

      let fileSavedToDatabase = false;

      try {
        const {
          fullName,
          email,
          phone,
          agency,
          location,
          experience,
          specialty,
          bio,
          idType,
          idNumber,
          agree,
        } = req.body;

        const values = {
          fullName: clean(fullName),
          email: clean(email).toLowerCase(),
          phone: clean(phone),
          agency: clean(agency),
          location: clean(location),
          experience: clean(experience),
          specialty: clean(specialty),
          bio: clean(bio),
          idType: clean(idType),
          idNumber: clean(idNumber),
        };

        const missingRequiredField =
          !values.fullName ||
          !values.email ||
          !values.phone ||
          !values.location ||
          !values.experience ||
          !values.specialty ||
          !values.bio ||
          !values.idType ||
          !values.idNumber;

        if (missingRequiredField || agree !== "true" || !req.file) {
          removeUploadedFile(req.file);

          return res.status(400).json({
            success: false,
            message:
              "Complete all required fields, accept the declaration, and upload your ID.",
          });
        }

        if (
          values.fullName.length > 160 ||
          values.email.length > 254 ||
          values.phone.length > 40 ||
          values.agency.length > 180 ||
          values.location.length > 180 ||
          values.experience.length > 60 ||
          values.specialty.length > 100 ||
          values.bio.length > 5000 ||
          values.idNumber.length > 100
        ) {
          removeUploadedFile(req.file);

          return res.status(400).json({
            success: false,
            message: "One or more fields exceed the allowed length.",
          });
        }

        // Validate email address.
        const emailIsValid =
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);

        if (!emailIsValid) {
          removeUploadedFile(req.file);

          return res.status(400).json({
            success: false,
            message: "Enter a valid email address.",
          });
        }

        // Ensure the submitted details match the authenticated account.
        if (
          values.email !== String(req.user.email).toLowerCase()
        ) {
          removeUploadedFile(req.file);

          return res.status(400).json({
            success: false,
            message:
              "The application email must match your registered account email.",
          });
        }

        // Prevent duplicate pending or approved applications.
        const existingApplication = await pool.query(
          `
          SELECT id, status
          FROM "AgentApplication"
          WHERE "userId" = $1
            AND UPPER(status) IN ('PENDING', 'APPROVED')
          ORDER BY "createdAt" DESC
          LIMIT 1
          `,
          [req.user.id]
        );

        if (existingApplication.rows.length > 0) {
          removeUploadedFile(req.file);

          const status = existingApplication.rows[0].status;

          return res.status(409).json({
            success: false,
            message:
              String(status).toUpperCase() === "APPROVED"
                ? "Your agent application has already been approved."
                : "You already have an application awaiting review.",
            application: existingApplication.rows[0],
          });
        }

        // Store a server-relative private path, never a public URL.
        const privateDocumentPath = path.relative(
          path.join(__dirname, ".."),
          req.file.path
        );

        const result = await pool.query(
          `
          INSERT INTO "AgentApplication" (
            "userId",
            "fullName",
            email,
            phone,
            agency,
            location,
            experience,
            specialty,
            bio,
            "idType",
            "idNumber",
            "idDocumentPath"
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING id, status, "createdAt"
          `,
          [
            req.user.id,
            values.fullName,
            values.email,
            values.phone,
            values.agency || null,
            values.location,
            values.experience,
            values.specialty,
            values.bio,
            values.idType,
            values.idNumber,
            privateDocumentPath,
          ]
        );

        fileSavedToDatabase = true;

        return res.status(201).json({
          success: true,
          message: "Your application has been submitted for review.",
          application: result.rows[0],
        });
      } catch (error) {
        console.error("Agent application submission failed:", error);

        if (!fileSavedToDatabase) {
          removeUploadedFile(req.file);
        }

        return res.status(500).json({
          success: false,
          message: "Unable to submit your application. Please try again.",
        });
      }
    });
  }
);


// GET /api/agent-applications/status-check
router.get("/status-check", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT status, COUNT(*)::int AS total
      FROM "AgentApplication"
      GROUP BY status
      ORDER BY status
    `);

    return res.json({
      success: true,
      statuses: result.rows,
    });
  } catch (error) {
    console.error("Status check failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve application statuses.",
    });
  }
});

module.exports = router;