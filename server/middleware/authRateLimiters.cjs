const { rateLimit } = require("express-rate-limit");

function createAuthLimiter({
  windowMs,
  limit,
  message,
  skipSuccessfulRequests = false,
}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (req, res) => {
      return res.status(429).json({
        success: false,
        message,
      });
    },
  });
}

const normalLoginLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Please try again in 15 minutes.",
});

const adminLoginLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  message: "Too many administrator login attempts. Please try again in 15 minutes.",
});

const registrationLimiter = createAuthLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: "Too many registration attempts. Please try again in an hour.",
});

const forgotPasswordLimiter = createAuthLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  message: "Too many password-reset requests. Please try again in an hour.",
});

const resetPasswordLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: "Too many password-reset attempts. Please try again in 15 minutes.",
});

module.exports = {
  normalLoginLimiter,
  adminLoginLimiter,
  registrationLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
};
