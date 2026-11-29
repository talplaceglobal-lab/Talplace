
const express = require("express");
const pool = require("../db/pool.cjs");
const requireAdmin = require("../middleware/requireAdmin.cjs");

const router = express.Router();

// GET ALL VERIFICATION REQUESTS
router.get("/", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        vr.*,
        json_build_object(
          'id', u.id,
          'name', u.name,
          'email', u.email,
          'phone', u.phone,
          'role', u.role
        ) AS user
      FROM public."VerificationRequest" vr
      JOIN public."User" u ON u.id = vr."userId"
      ORDER BY
        CASE WHEN vr.status = 'Pending' THEN 0 ELSE 1 END,
        vr."createdAt" DESC
    `);

    return res.json({
      success: true,
      verifications: result.rows,
    });
  } catch (error) {
    console.error("Get verification requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch verification requests.",
    });
  }
});

// APPROVE OR REJECT VERIFICATION REQUEST
router.patch("/:id/decision", requireAdmin, async (req, res) => {
  const { status, reason } = req.body || {};
  const verificationId = req.params.id;

  if (!["Approved", "Rejected"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be Approved or Rejected.",
    });
  }

  if (status === "Rejected" && !String(reason || "").trim()) {
    return res.status(400).json({
      success: false,
      message: "Rejection reason is required.",
    });
  }

  if (reason && String(reason).length > 2000) {
    return res.status(400).json({
      success: false,
      message: "Rejection reason cannot exceed 2000 characters.",
    });
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the verification request.
    const verificationResult = await client.query(
      `
        SELECT
          vr.*,
          u.role AS "userRole"
        FROM public."VerificationRequest" vr
        JOIN public."User" u ON u.id = vr."userId"
        WHERE vr.id = $1
        FOR UPDATE OF vr
      `,
      [verificationId]
    );

    if (!verificationResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Verification request not found.",
      });
    }

    const verification = verificationResult.rows[0];

    if (verification.status !== "Pending") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: `This verification request has already been ${verification.status.toLowerCase()}.`,
      });
    }

    // Identify whether this is an agent verification request.
    const isAgent =
      String(verification.applicantRole || verification.userRole || "")
        .toUpperCase() === "AGENT";

    // An agent verification request must have an AgentProfile.
    let agentProfile = null;

    if (isAgent) {
      const profileResult = await client.query(
        `
          SELECT id, "userId", "isVerified", "verificationStatus"
          FROM public."AgentProfile"
          WHERE "userId" = $1
          FOR UPDATE
        `,
        [verification.userId]
      );

      if (!profileResult.rows.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message:
            "This user does not have an agent profile. Create the agent profile before approving verification.",
        });
      }

      agentProfile = profileResult.rows[0];
    }

    // Update the verification request.
    const updatedVerification = await client.query(
      `
        UPDATE public."VerificationRequest"
        SET
          status = $1,
          "rejectionReason" = $2,
          "reviewedBy" = $3,
          "reviewedAt" = NOW(),
          "updatedAt" = NOW()
        WHERE id = $4
        RETURNING *
      `,
      [
        status,
        status === "Rejected" ? String(reason).trim() : null,
        req.user.id,
        verificationId,
      ]
    );

    // Synchronize the AgentProfile verification status.
    if (isAgent && agentProfile) {
      if (status === "Approved") {
        await client.query(
          `
            UPDATE public."AgentProfile"
            SET
              "isVerified" = TRUE,
              "verificationStatus" = 'VERIFIED'::"AgentVerificationStatus",
              "updatedAt" = NOW()
            WHERE id = $1
          `,
          [agentProfile.id]
        );
      } else {
        await client.query(
          `
            UPDATE public."AgentProfile"
            SET
              "isVerified" = FALSE,
              "verificationStatus" = 'REJECTED'::"AgentVerificationStatus",
              "updatedAt" = NOW()
            WHERE id = $1
          `,
          [agentProfile.id]
        );
      }
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message:
        status === "Approved"
          ? isAgent
            ? "Agent verification approved successfully."
            : "Verification approved successfully."
          : isAgent
            ? "Agent verification rejected successfully."
            : "Verification rejected successfully.",
      verification: updatedVerification.rows[0],
      agentVerificationStatus: isAgent
        ? status === "Approved"
          ? "VERIFIED"
          : "REJECTED"
        : null,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Verification decision error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update verification decision.",
    });
  } finally {
    if (client) client.release();
  }
});

module.exports = router;
