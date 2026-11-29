
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

router.use(requireAdmin);

function formatProfile(row) {
  return {
    companyName: row.companyName,
    email: row.email,
    phone: row.phone,
    website: row.website,
    address: row.address,
    description: row.description,
  };
}

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM public."CompanyProfile"
      WHERE "id" = 1
    `);

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Company profile has not been initialized.",
      });
    }

    return res.json({
      success: true,
      profile: formatProfile(result.rows[0]),
    });
  } catch (error) {
    console.error("Load company profile:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load company profile.",
    });
  }
});

router.put("/", async (req, res) => {
  try {
    const body = req.body || {};

    const fields = [
      ["companyName", 150],
      ["email", 255],
      ["phone", 50],
      ["website", 255],
    ];

    for (const [field, maxLength] of fields) {
      if (
        typeof body[field] !== "string" ||
        body[field].length > maxLength
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}.`,
        });
      }
    }

    for (const field of ["address", "description"]) {
      if (typeof body[field] !== "string") {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}.`,
        });
      }
    }

    if (!body.companyName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Company name is required.",
      });
    }

    if (
      body.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid company email address.",
      });
    }

    if (
      body.website.trim() &&
      !/^https?:\/\/.+/i.test(body.website.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Website must start with http:// or https://.",
      });
    }

    const result = await pool.query(
      `
      UPDATE public."CompanyProfile"
      SET
        "companyName" = $1,
        "email" = $2,
        "phone" = $3,
        "website" = $4,
        "address" = $5,
        "description" = $6,
        "updatedAt" = NOW()
      WHERE "id" = 1
      RETURNING *
      `,
      [
        body.companyName.trim(),
        body.email.trim(),
        body.phone.trim(),
        body.website.trim(),
        body.address.trim(),
        body.description.trim(),
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Company profile has not been initialized.",
      });
    }

    return res.json({
      success: true,
      message: "Company profile saved successfully.",
      profile: formatProfile(result.rows[0]),
    });
  } catch (error) {
    console.error("Save company profile:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save company profile.",
    });
  }
});

module.exports = router;
