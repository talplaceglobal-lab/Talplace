const {
  sendContactConfirmationEmail,
} = require("../services/emailService.cjs");

const express = require("express");
const pool = require("../db/pool.cjs");

const router = express.Router();

const allowedSubjects = new Set([
  "General Enquiry",
  "Property Enquiry",
  "List a Property",
  "Partnership",
  "Technical Support",
  "Report a Listing",
  "Media Enquiry",
  "Other",
]);

router.post("/", async (req, res) => {
  try {
    const {
      name,
      email,
      phone = "",
      subject = "General Enquiry",
      message,
    } = req.body || {};

    // Validate required fields.
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and message are required.",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone =
      typeof phone === "string" ? phone.trim() : "";

    const cleanSubject =
      typeof subject === "string" ? subject.trim() : "";

    const cleanMessage = message.trim();

    if (cleanName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Name must not exceed 150 characters.",
      });
    }

    if (
      cleanEmail.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (cleanPhone.length > 40) {
      return res.status(400).json({
        success: false,
        message: "Phone number must not exceed 40 characters.",
      });
    }

    if (!allowedSubjects.has(cleanSubject)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid enquiry type.",
      });
    }

    if (cleanMessage.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Message must not exceed 10,000 characters.",
      });
    }

    const result = await pool.query(
      `INSERT INTO "ContactEnquiry"
        (name, email, phone, subject, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, status, created_at`,
      [
        cleanName,
        cleanEmail,
        cleanPhone || null,
        cleanSubject,
        cleanMessage,
      ]
    );

    const enquiry = result.rows[0];

    // Send confirmation email to the user
    try {
      await sendContactConfirmationEmail({
        email: cleanEmail,
        fullName: cleanName,
        subject: cleanSubject,
        message: cleanMessage,
        referenceId: enquiry.id,
      });
    } catch (emailError) {
      // The enquiry is already saved, so don't discard it
      // just because the email provider failed.
      console.error(
        "Contact confirmation email could not be sent:",
        emailError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully.",
      enquiry: {
        id: enquiry.id,
        status: enquiry.status,
        createdAt: enquiry.created_at,
      },
    });
  } catch (error) {
    console.error("Contact enquiry submission failed:", error);

    return res.status(500).json({
      success: false,
      message:
        "We could not submit your enquiry right now. Please try again.",
    });
  }
});

module.exports = router;
