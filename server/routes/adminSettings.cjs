
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

const allowedCurrencies = ["NGN", "USD", "GBP"];
const allowedTimezones = [
  "Africa/Lagos",
  "UTC",
  "Europe/London",
];
const allowedSessionTimeouts = [15, 30, 60, 240];

const booleanFields = [
  "allowRegistration",
  "requireEmailVerification",
  "requireAgentVerification",
  "autoApproveListings",
  "allowShortlet",
  "allowPropertyRent",
  "allowPropertySale",
  "maintenanceMode",
  "emailNotifications",
  "inspectionNotifications",
  "messageNotifications",
  "newUserAlerts",
  "twoFactorAuth",
];

const textLimits = {
  platformName: 150,
  supportEmail: 255,
  supportPhone: 50,
};

function formatSettings(row) {
  return {
    ...row,
    maxImages: String(row.maxImages),
    sessionTimeout: String(row.sessionTimeout),
  };
}

// GET /api/admin/settings
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM public."PlatformSettings"
      WHERE "id" = 1
    `);

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Platform settings have not been initialized.",
      });
    }

    return res.json({
      success: true,
      settings: formatSettings(result.rows[0]),
    });
  } catch (error) {
    console.error("Load platform settings:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load platform settings.",
    });
  }
});

// PUT /api/admin/settings
router.put("/", async (req, res) => {
  try {
    const body = req.body || {};

    for (const [field, maxLength] of Object.entries(textLimits)) {
      if (
        typeof body[field] !== "string" ||
        !body[field].trim() ||
        body[field].trim().length > maxLength
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}.`,
        });
      }
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.supportEmail.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid support email address.",
      });
    }

    if (!allowedCurrencies.includes(body.currency)) {
      return res.status(400).json({
        success: false,
        message: "Invalid currency.",
      });
    }

    if (!allowedTimezones.includes(body.timezone)) {
      return res.status(400).json({
        success: false,
        message: "Invalid timezone.",
      });
    }

    for (const field of booleanFields) {
      if (typeof body[field] !== "boolean") {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`,
        });
      }
    }

    const maxImages = Number(body.maxImages);
    const sessionTimeout = Number(body.sessionTimeout);

    if (
      !Number.isInteger(maxImages) ||
      maxImages < 1 ||
      maxImages > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Maximum images must be between 1 and 50.",
      });
    }

    if (!allowedSessionTimeouts.includes(sessionTimeout)) {
      return res.status(400).json({
        success: false,
        message: "Invalid session timeout.",
      });
    }

    const values = [
      body.platformName.trim(),
      body.supportEmail.trim(),
      body.supportPhone.trim(),
      body.currency,
      body.timezone,
      ...booleanFields.map((field) => body[field]),
      maxImages,
      sessionTimeout,
    ];

    const result = await pool.query(
      `
      UPDATE public."PlatformSettings"
      SET
        "platformName" = $1,
        "supportEmail" = $2,
        "supportPhone" = $3,
        "currency" = $4,
        "timezone" = $5,
        "allowRegistration" = $6,
        "requireEmailVerification" = $7,
        "requireAgentVerification" = $8,
        "autoApproveListings" = $9,
        "allowShortlet" = $10,
        "allowPropertyRent" = $11,
        "allowPropertySale" = $12,
        "maintenanceMode" = $13,
        "emailNotifications" = $14,
        "inspectionNotifications" = $15,
        "messageNotifications" = $16,
        "newUserAlerts" = $17,
        "twoFactorAuth" = $18,
        "maxImages" = $19,
        "sessionTimeout" = $20,
        "updatedAt" = NOW()
      WHERE "id" = 1
      RETURNING *
      `,
      values
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Platform settings have not been initialized.",
      });
    }

    return res.json({
      success: true,
      message: "Platform settings saved successfully.",
      settings: formatSettings(result.rows[0]),
    });
  } catch (error) {
    console.error("Save platform settings:", error);

    return res.status(500).json({
      success: false,
      message: "Could not save platform settings.",
    });
  }
});

module.exports = router;
