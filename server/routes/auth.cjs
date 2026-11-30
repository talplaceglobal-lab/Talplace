
const express = require("express");

const {
  normalLoginLimiter,
  registrationLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} = require("../middleware/authRateLimiters.cjs");

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const pool = require("../db/pool.cjs");

const {
  sendPasswordResetEmail,
  sendRegistrationSuccessEmail,
  sendLoginSecurityEmail,
} = require("../services/emailService.cjs");

const router = express.Router();

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const FRONTEND_URL = (
  process.env.FRONTEND_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const accountTypeRoles = {
  buyer: "SEEKER",
  agent: "AGENT",
  property_owner: "LANDLORD",
};

const passwordRequirements =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{10,}$/;

const emailRequirements = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getDeviceName(userAgent = "") {
  const ua = userAgent.toLowerCase();

  let os = "Unknown operating system";

  if (ua.includes("iphone")) os = "iPhone / iOS";
  else if (ua.includes("ipad")) os = "iPad / iPadOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("mac os") || ua.includes("macintosh")) os = "macOS";
  else if (ua.includes("linux")) os = "Linux";

  let browser = "Unknown browser";

  if (ua.includes("edg/")) browser = "Microsoft Edge";
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("chrome/")) browser = "Chrome";
  else if (ua.includes("safari/")) browser = "Safari";

  let device = "Computer";

  if (ua.includes("iphone")) device = "iPhone";
  else if (ua.includes("ipad")) device = "iPad";
  else if (ua.includes("android") && ua.includes("mobile")) {
    device = "Android phone";
  } else if (ua.includes("android")) {
    device = "Android device";
  }

  return `${browser} on ${os} (${device})`;
}

function sendSecurityEmail(details) {
  sendLoginSecurityEmail(details).catch((error) => {
    console.error("Security alert email failed:", error.message);
  });
}

// =====================================================
// REGISTER
// POST /api/auth/register
// =====================================================

router.post("/register", registrationLimiter, async (req, res) => {
  try {
    const { fullName, email, phone, password, accountType } = req.body;

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, and password are required.",
      });
    }

    if (!passwordRequirements.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain at least 10 characters, including an uppercase letter, a number, and a special character, with no spaces.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!emailRequirements.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (
      phone !== undefined &&
      phone !== null &&
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number.",
      });
    }

    const role = accountTypeRoles[accountType];

    if (!role) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid account type.",
      });
    }

    const existingUser = await pool.query(
      `SELECT "id"
       FROM "User"
       WHERE LOWER("email") = $1
       LIMIT 1`,
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = crypto.randomUUID();

    const result = await pool.query(
      `INSERT INTO "User"
        ("id", "name", "email", "phone", "passwordHash", "role",
         "isActive", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, TRUE, NOW(), NOW())
       RETURNING "id", "name", "email", "phone", "role", "createdAt"`,
      [
        id,
        fullName.trim(),
        normalizedEmail,
        phone?.trim() || null,
        passwordHash,
        role,
      ]
    );

    const newUser = result.rows[0];

    try {
      await sendRegistrationSuccessEmail(newUser.email, newUser.name);
    } catch (error) {
      console.error("Registration welcome email failed:", error.message);
    }

    return res.status(201).json({
      success: true,
      message: "Account created successfully. You can now log in.",
      user: newUser,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create your account. Please try again.",
    });
  }
});

// =====================================================
// LOGIN
// POST /api/auth/login
// =====================================================

router.post("/login", normalLoginLimiter, async (req, res) => {
  try {
    const { email, password, remember } = req.body;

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
      `SELECT "id", "name", "email", "passwordHash", "role", "isActive"
       FROM "User"
       WHERE LOWER("email") = $1
       LIMIT 1`,
      [normalizedEmail]
    );

    const user = result.rows[0];

    const passwordMatches =
      Boolean(user?.isActive && user.passwordHash) &&
      (await bcrypt.compare(password, user.passwordHash));

    if (!passwordMatches) {
      if (user?.email && user.isActive && user.passwordHash) {
        sendSecurityEmail({
          email: user.email,
          fullName: user.name,
          subject: "TalPlace security alert: Failed login attempt",
          heading: "Failed login attempt detected",
          message:
            "An unsuccessful login attempt was made on your TalPlace account. If this was not you, consider changing your password.",
          deviceName: getDeviceName(req.get("user-agent")),
          attemptedAt: new Date().toISOString(),
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const deviceName = getDeviceName(req.get("user-agent"));

    // Read the trusted-device cookie.
    const cookieHeader = req.headers.cookie || "";
    const cookieEntry = cookieHeader
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith("talplace_device="));

    let deviceToken = "";

    if (cookieEntry) {
      try {
        deviceToken = decodeURIComponent(
          cookieEntry.slice("talplace_device=".length)
        );
      } catch {
        deviceToken = "";
      }
    }

    if (!/^[a-f0-9]{64}$/.test(deviceToken)) {
      deviceToken = "";
    }

    const tokenHash = deviceToken
      ? crypto.createHash("sha256").update(deviceToken).digest("hex")
      : "";

    let trustedDevice = null;

    if (tokenHash) {
      const deviceResult = await pool.query(
        `SELECT "id"
         FROM public."UserTrustedDevice"
         WHERE "userId" = $1 AND "tokenHash" = $2
         LIMIT 1`,
        [user.id, tokenHash]
      );

      trustedDevice = deviceResult.rows[0] || null;
    }

    const isNewDevice = !trustedDevice;

    if (isNewDevice) {
      deviceToken = crypto.randomBytes(32).toString("hex");

      const newTokenHash = crypto
        .createHash("sha256")
        .update(deviceToken)
        .digest("hex");

      await pool.query(
        `INSERT INTO public."UserTrustedDevice"
          ("id", "userId", "tokenHash", "deviceName",
           "lastSeenAt", "createdAt")
         VALUES ($1, $2, $3, $4, NOW(), NOW())`,
        [crypto.randomUUID(), user.id, newTokenHash, deviceName]
      );

      res.cookie("talplace_device", deviceToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 365 * 24 * 60 * 60 * 1000,
      });
    } else {
      await pool.query(
        `UPDATE public."UserTrustedDevice"
         SET "lastSeenAt" = NOW(), "deviceName" = $3
         WHERE "userId" = $1 AND "tokenHash" = $2`,
        [user.id, tokenHash, deviceName]
      );
    }

    // Rotate the session after successful authentication.
    req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        console.error("Session regeneration failed:", regenerateError);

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
        remember === true ? 30 * 24 * 60 * 60 * 1000 : null;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Session save failed:", saveError);

          return res.status(500).json({
            success: false,
            message: "Unable to save your login session.",
          });
        }

        if (isNewDevice) {
          sendSecurityEmail({
            email: user.email,
            fullName: user.name,
            subject: "TalPlace security alert: New sign-in",
            heading: "New sign-in detected",
            message:
              "Your TalPlace account was signed in from a device that has not been recognized before. If this was not you, change your password immediately.",
            deviceName,
            attemptedAt: new Date().toISOString(),
          });
        }

        return res.status(200).json({
          success: true,
          message: "Login successful.",
          user: req.session.user,
        });
      });
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to log in right now. Please try again.",
    });
  }
});



// =====================================================
// CURRENT USER
// GET /api/auth/me
// =====================================================

router.get("/me", async (req, res) => {
  try {
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Not logged in.",
      });
    }

    const result = await pool.query(
      `SELECT
         u."id",
         u."name",
         u."email",
         u."phone",
         u."image",
         u."role",
         ap."id" AS "agentProfileId",
         COALESCE(ap."isVerified", FALSE) AS "isAgentVerified"
       FROM public."User" u
       LEFT JOIN public."AgentProfile" ap
         ON ap."userId" = u."id"
       WHERE u."id" = $1
       LIMIT 1`,
      [userId]
    );

    if (!result.rowCount) {
      return res.status(401).json({
        success: false,
        message: "Account not found.",
      });
    }

    const row = result.rows[0];

    const user = {
      id: row.id,
      name: row.name || "",
      email: row.email || "",
      phone: row.phone || "",
      image: row.image || "",
      profileImage: row.image || "",
      role: row.role,
      agentProfileId: row.agentProfileId || null,
      isAgentVerified: row.role === "AGENT"
        ? Boolean(row.isAgentVerified)
        : false,
    };

    req.session.user = {
      ...req.session.user,
      ...user,
    };

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Check authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check authentication.",
    });
  }
});



// =====================================================
// UPDATE PROFILE
// PUT /api/auth/profile
// =====================================================

router.put("/profile", async (req, res) => {
  try {
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in to update your profile.",
      });
    }

    const {
      fullName,
      name,
      email,
      phone,
      accountType,
    } = req.body || {};

    // Build an update using only fields the user submitted.
    const updates = [];
    const values = [];

    const addUpdate = (column, value) => {
      values.push(value);
      updates.push(`"${column}" = $${values.length}`);
    };

    // Full name: accept either fullName or name.
    const submittedName = Object.hasOwn(req.body, "fullName")
      ? fullName
      : name;

    if (
      Object.hasOwn(req.body, "fullName") ||
      Object.hasOwn(req.body, "name")
    ) {
      if (
        typeof submittedName !== "string" ||
        !submittedName.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Full name cannot be empty.",
        });
      }

      if (submittedName.trim().length > 120) {
        return res.status(400).json({
          success: false,
          message: "Full name cannot exceed 120 characters.",
        });
      }

      addUpdate("name", submittedName.trim());
    }

    // Email: optional, but validate it if submitted.
    if (Object.hasOwn(req.body, "email")) {
      if (
        typeof email !== "string" ||
        !email.trim() ||
        !emailRequirements.test(email.trim().toLowerCase())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingEmail = await pool.query(
        `SELECT "id"
                 FROM public."User"
                 WHERE LOWER("email") = $1
                   AND "id" <> $2
                 LIMIT 1`,
        [normalizedEmail, userId]
      );

      if (existingEmail.rowCount > 0) {
        return res.status(409).json({
          success: false,
          message: "This email address is already in use.",
        });
      }

      addUpdate("email", normalizedEmail);
    }

    // Phone: optional. An empty string clears the phone number.
    if (Object.hasOwn(req.body, "phone")) {
      if (typeof phone !== "string") {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid phone number.",
        });
      }

      addUpdate("phone", phone.trim() || null);
    }

    // Account type: map frontend values to existing database roles.
    // Prevent users from changing their account role through profile updates.
    if (Object.hasOwn(req.body, "accountType")) {
      return res.status(403).json({
        success: false,
        message: "Account type cannot be changed from your profile.",
      });
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No profile changes were submitted.",
      });
    }

    // Always update the modification timestamp.
    values.push(userId);

    const result = await pool.query(
      `UPDATE public."User"
             SET ${updates.join(", ")},
                 "updatedAt" = NOW()
             WHERE "id" = $${values.length}
             RETURNING "id", "name", "email", "phone", "image", "role"`,
      values
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    const row = result.rows[0];

    const updatedUser = {
      id: row.id,
      name: row.name || "",
      fullName: row.name || "",
      email: row.email || "",
      phone: row.phone || "",
      image: row.image || "",
      profileImage: row.image || "",
      role: row.role,
      accountType:
        row.role === "AGENT"
          ? "agent"
          : row.role === "LANDLORD"
            ? "landlord"
            : "buyer",
    };

    // Keep the current login session in sync.
    req.session.user = {
      ...req.session.user,
      ...updatedUser,
    };

    req.session.save((error) => {
      if (error) {
        console.error("Profile session update failed:", error);

        return res.status(500).json({
          success: false,
          message: "Profile updated, but the session could not be refreshed. Please reload.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        user: updatedUser,
      });
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This email address is already in use.",
      });
    }

    console.error("Profile update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update your profile. Please try again.",
    });
  }
});



// =====================================================
// LOGOUT
// POST /api/auth/logout
// =====================================================

router.post("/logout", (req, res) => {
  if (!req.session) {
    res.clearCookie("talplace.user.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.clearCookie("talplace_device", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.json({ success: true, message: "Logged out." });
  }

  req.session.destroy((error) => {
    if (error) {
      console.error("Logout error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to log out.",
      });
    }

    res.clearCookie("talplace.user.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.clearCookie("talplace_device", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.json({
      success: true,
      message: "Logged out successfully.",
    });
  });
});

// =====================================================
// GOOGLE OAUTH â€” START
// GET /api/auth/google
// =====================================================

router.get("/google", (req, res) => {
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !process.env.GOOGLE_REDIRECT_URI
  ) {
    return res.status(500).send("Google authentication is not configured.");
  }

  const requestedAccountType =
    typeof req.query.accountType === "string"
      ? req.query.accountType
      : "buyer";

  if (!Object.hasOwn(accountTypeRoles, requestedAccountType)) {
    return res.status(400).send("Invalid account type.");
  }

  const state = crypto.randomBytes(32).toString("hex");

  const requestedRedirect =
    typeof req.query.redirect === "string" ? req.query.redirect : "";

  const googleRedirectPath =
    requestedRedirect.startsWith("/") &&
      !requestedRedirect.startsWith("//") &&
      !requestedRedirect.includes("\\") &&
      !/[\r\n]/.test(requestedRedirect)
      ? requestedRedirect
      : "/";

  req.session.googleOAuthState = state;
  req.session.googleAccountType = requestedAccountType;
  req.session.googleRedirectPath = googleRedirectPath;

  req.session.save((error) => {
    if (error) {
      console.error("Google OAuth session save failed:", error.message);

      return res.status(500).send("Unable to start Google authentication.");
    }

    const authorizationUrl = googleClient.generateAuthUrl({
      response_type: "code",
      redirect_uri: process.env.GOOGLE_REDIRECT_URI,
      scope: ["openid", "email", "profile"],
      state,
      prompt: "select_account",
    });

    return res.redirect(authorizationUrl);
  });
});

// =====================================================
// GOOGLE OAUTH â€” CALLBACK
// GET /api/auth/google/callback
// =====================================================

router.get("/google/callback", async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      delete req.session.googleOAuthState;
      delete req.session.googleAccountType;
      delete req.session.googleRedirectPath;

      return req.session.save((saveError) => {
        if (saveError) {
          console.error("OAuth cancellation cleanup failed:", saveError);
        }

        return res.redirect(
          `${FRONTEND_URL}/login?error=google_cancelled`
        );
      });
    }

    if (
      typeof code !== "string" ||
      typeof state !== "string" ||
      !/^[a-f0-9]{64}$/i.test(state) ||
      !req.session?.googleOAuthState ||
      state !== req.session.googleOAuthState
    ) {
      return res.status(400).send("Invalid Google authentication state.");
    }
    const accountType = req.session.googleAccountType || "buyer";
    const googleRedirectPath = req.session.googleRedirectPath || "/";

    // Consume the one-time OAuth state.
    delete req.session.googleOAuthState;
    delete req.session.googleAccountType;
    delete req.session.googleRedirectPath;

    await new Promise((resolve, reject) => {
      req.session.save((err) => (err ? reject(err) : resolve()));
    });

    const { tokens } = await googleClient.getToken({
      code,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI,
    });

    if (!tokens.id_token) {
      throw new Error("Google did not return an identity token.");
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const profile = ticket.getPayload();

    if (!profile?.email || profile.email_verified !== true) {
      return res.status(401).send("Google email verification failed.");
    }

    const email = profile.email.trim().toLowerCase();
    const name = profile.name?.trim() || email.split("@")[0];

    let result = await pool.query(
      `SELECT "id", "name", "email", "role", "isActive"
       FROM "User"
       WHERE LOWER("email") = $1
       LIMIT 1`,
      [email]
    );

    let user = result.rows[0];

    if (user && !user.isActive) {
      return res.redirect(`${FRONTEND_URL}/login?error=account_inactive`);
    }

    if (!user) {
      const id = crypto.randomUUID();
      const role = accountTypeRoles[accountType];

      if (!role) {
        return res.redirect(
          `${FRONTEND_URL}/login?error=invalid_account_type`
        );
      }

      result = await pool.query(
        `INSERT INTO "User"
          ("id", "name", "email", "phone", "passwordHash", "role",
           "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, NULL, NULL, $4, TRUE, NOW(), NOW())
         RETURNING "id", "name", "email", "role", "isActive"`,
        [id, name, email, role]
      );

      user = result.rows[0];

      try {
        await sendRegistrationSuccessEmail(user.email, user.name);
      } catch (emailError) {
        console.error("Google registration welcome email failed:", emailError.message);
      }
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    await new Promise((resolve, reject) => {
      req.session.save((err) => (err ? reject(err) : resolve()));
    });

    return res.redirect(`${FRONTEND_URL}${googleRedirectPath}`);
  } catch (error) {
    console.error("Google authentication failed:", error.message);

    return res.redirect(`${FRONTEND_URL}/login?error=google_auth_failed`);
  }
});

// =====================================================
// FORGOT PASSWORD
// POST /api/auth/forgot-password
// =====================================================

router.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
  const genericMessage =
    "If an eligible account exists for that email, a password reset link will be sent shortly.";

  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email || !emailRequirements.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "name", "email", "isActive", "passwordHash"
       FROM "User"
       WHERE LOWER("email") = $1
       LIMIT 1`,
      [email]
    );

    const user = result.rows[0];

    if (!user || !user.isActive || !user.passwordHash) {
      return res.json({
        success: true,
        message: genericMessage,
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      `DELETE FROM public.password_reset_tokens
       WHERE "userId" = $1
          OR "expiresAt" < NOW()
          OR "usedAt" IS NOT NULL`,
      [user.id]
    );

    await pool.query(
      `INSERT INTO public.password_reset_tokens
        ("id", "userId", "tokenHash", "expiresAt")
       VALUES ($1, $2, $3, $4)`,
      [crypto.randomUUID(), user.id, tokenHash, expiresAt]
    );

    const resetUrl =
      `${FRONTEND_URL}/login?resetToken=${encodeURIComponent(rawToken)}`;

    await sendPasswordResetEmail(user.email, resetUrl);

    return res.json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send the reset email right now. Please try again.",
    });
  }
});

// =====================================================
// RESET PASSWORD
// POST /api/auth/reset-password
// =====================================================

router.post("/reset-password", resetPasswordLimiter, async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { token, password, confirmPassword } = req.body;

    if (
      typeof token !== "string" ||
      !token ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all fields.",
      });
    }

    if (!passwordRequirements.test(password)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain at least 10 characters, including an uppercase letter, a number, and a special character, with no spaces.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Your passwords do not match.",
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const lockedToken = await client.query(
      `SELECT "id", "userId"
       FROM public.password_reset_tokens
       WHERE "tokenHash" = $1
         AND "usedAt" IS NULL
         AND "expiresAt" > NOW()
       FOR UPDATE`,
      [tokenHash]
    );

    const resetRecord = lockedToken.rows[0];

    if (!resetRecord) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message:
          "This reset link is invalid or has expired. Please request a new one.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const updatedUser = await client.query(
      `DELETE FROM public."UserTrustedDevice"
   WHERE "userId" = $1`,
      [resetRecord.userId]
    );

    if (!updatedUser.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "The account for this reset link could not be found.",
      });
    }

    await client.query(
      `UPDATE public.password_reset_tokens
       SET "usedAt" = NOW()
       WHERE "userId" = $1
         AND "usedAt" IS NULL`,
      [resetRecord.userId]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message: "Your password has been reset successfully. You can now sign in.",
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Password reset rollback failed:", rollbackError.message);
      }
    }

    console.error("Reset password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reset your password right now. Please try again.",
    });
  } finally {
    if (client) client.release();
  }
});

module.exports = router;


