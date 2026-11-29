
const express = require("express");

const {
  adminLoginLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} = require("../middleware/authRateLimiters.cjs");

const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const pool = require("../db/pool.cjs");
const { sendPasswordResetEmail } = require("../services/emailService.cjs");

const router = express.Router();

const ADMIN_RESET_ROLES = ["ADMIN", "SUPER_ADMIN"];

/**
 * POST /api/admin/login
 * Authenticate an administrator and create a session.
 */
router.post("/login", adminLoginLimiter, async (req, res) => {
  try {
    const { email, password, remember } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email and password.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const result = await pool.query(
      `SELECT
         "id",
         "name",
         "email",
         "passwordHash",
         "role",
         "isActive"
       FROM public."User"
       WHERE LOWER("email") = $1
       LIMIT 1`,
      [normalizedEmail]
    );

    const user = result.rows[0];

    const isAdmin =
      user &&
      user.isActive === true &&
      ADMIN_RESET_ROLES.includes(String(user.role).toUpperCase());

    const passwordMatches =
      isAdmin &&
      user.passwordHash &&
      (await bcrypt.compare(password, user.passwordHash));

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid administrator credentials.",
      });
    }

    req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        console.error(
          "Admin session regeneration failed:",
          regenerateError
        );

        return res.status(500).json({
          success: false,
          message: "Unable to create a secure session.",
        });
      }

      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };

      req.session.cookie.maxAge =
        remember === true
          ? 30 * 24 * 60 * 60 * 1000
          : null;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Admin session save failed:", saveError);

          return res.status(500).json({
            success: false,
            message: "Unable to save your login session.",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Administrator login successful.",
          user: req.session.user,
        });
      });
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to log in right now. Please try again.",
    });
  }
});


// =====================================================
// CURRENT ADMINISTRATOR
// GET /api/admin/me
// =====================================================

router.get("/me", async (req, res) => {
  try {
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Administrator is not logged in.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "name", "email", "role", "isActive"
       FROM public."User"
       WHERE "id" = $1
       LIMIT 1`,
      [userId]
    );

    const user = result.rows[0];

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Administrator account is inactive or unavailable.",
      });
    }

    if (!ADMIN_RESET_ROLES.includes(String(user.role).toUpperCase())) {
      return res.status(403).json({
        success: false,
        message: "Administrator access is required.",
      });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return res.status(200).json({
      success: true,
      user: req.session.user,
    });
  } catch (error) {
    console.error("Admin session check error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify administrator session.",
    });
  }
});



// =====================================================
// ADMIN LOGOUT
// POST /api/admin/logout
// =====================================================

router.post("/logout", (req, res) => {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };

  if (!req.session) {
    res.clearCookie("talplace.admin.sid", cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Administrator logged out.",
    });
  }

  req.session.destroy((error) => {
    if (error) {
      console.error("Admin logout error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to log out administrator.",
      });
    }

    res.clearCookie("talplace.admin.sid", cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Administrator logged out successfully.",
    });
  });
});


router.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
  const genericResponse = {
    success: true,
    message:
      "If an eligible administrator account exists for that email, a password-reset link will be sent.",
  };

  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email || email.length > 254) {
      return res.status(200).json(genericResponse);
    }

    const result = await pool.query(
      `SELECT "id", "name", "email"
       FROM public."User"
       WHERE LOWER("email") = $1
         AND "isActive" = TRUE
         AND "passwordHash" IS NOT NULL
         AND "role"::text = ANY($2::text[])
       LIMIT 1`,
      [email, ADMIN_RESET_ROLES]
    );

    const admin = result.rows[0];

    // Do not reveal whether the account exists.
    if (!admin) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const resetId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO public."AdminPasswordResetToken"
        ("id", "userId", "tokenHash", "expiresAt", "createdAt")
       VALUES ($1, $2, $3, NOW() + INTERVAL '30 minutes', NOW())`,
      [resetId, admin.id, tokenHash]
    );


    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");

    const resetUrl =
      `${frontendUrl}/admin/login?token=` +
      encodeURIComponent(rawToken);


    try {
      await sendPasswordResetEmail(admin.email, resetUrl);
    } catch (emailError) {
      console.error(
        "Admin password-reset email failed:",
        emailError
      );

      // Remove the unused token if the email could not be sent.
      await pool.query(
        `DELETE FROM public."AdminPasswordResetToken"
         WHERE "id" = $1 AND "usedAt" IS NULL`,
        [resetId]
      );
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    console.error("Admin forgot-password error:", error);

    // Keep the response generic to avoid exposing account information.
    return res.status(200).json(genericResponse);
  }
});

/**
 * POST /api/admin/reset-password
 * Validate the reset token and change the administrator's password.
 */
router.post("/reset-password", resetPasswordLimiter, async (req, res) => {
  const { token, password, confirmPassword } = req.body || {};

  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/i.test(token) ||
    typeof password !== "string" ||
    typeof confirmPassword !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired reset link.",
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Passwords do not match.",
    });
  }

 const strongPassword =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{10,}$/;

  if (!strongPassword.test(password)) {
    return res.status(400).json({
      success: false,
      message:
        "Password must contain at least 10 characters, an uppercase letter, a number, and a special character, with no spaces.",
    });
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const result = await client.query(
      `SELECT
         t."id" AS "tokenId",
         t."userId",
         u."role"::text AS "role"
       FROM public."AdminPasswordResetToken" t
       JOIN public."User" u
         ON u."id" = t."userId"
       WHERE t."tokenHash" = $1
         AND t."usedAt" IS NULL
         AND t."expiresAt" > NOW()
         AND u."isActive" = TRUE
       FOR UPDATE OF t, u`,
      [tokenHash]
    );

    const reset = result.rows[0];

    if (!reset || !ADMIN_RESET_ROLES.includes(reset.role)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await client.query(
      `UPDATE public."User"
       SET "passwordHash" = $1,
           "updatedAt" = NOW()
       WHERE "id" = $2`,
      [passwordHash, reset.userId]
    );

    // Invalidate all outstanding reset tokens for this user.
    await client.query(
      `UPDATE public."AdminPasswordResetToken"
       SET "usedAt" = NOW()
       WHERE "userId" = $1
         AND "usedAt" IS NULL`,
      [reset.userId]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please sign in.",
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Admin password-reset rollback failed:", rollbackError);
      }
    }

    console.error("Admin reset-password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset your password. Please try again.",
    });
  } finally {
    client?.release();
  }
});

module.exports = router;

