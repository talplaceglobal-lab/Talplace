const pool = require("../db/pool.cjs");

const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN"];

async function requireAdmin(req, res, next) {
  try {
    const sessionUser = req.session?.user;

    if (!sessionUser?.id) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to access the admin area.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "name", "email", "role", "isActive"
       FROM public."User"
       WHERE "id" = $1
       LIMIT 1`,
      [sessionUser.id]
    );

    const user = result.rows[0];

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Your administrator session is invalid.",
      });
    }

    if (!ADMIN_ROLES.includes(String(user.role).toUpperCase())) {
      return res.status(403).json({
        success: false,
        message: "Administrator access is required.",
      });
    }

    req.adminUser = user;

    return next();
  } catch (error) {
    console.error("Admin authorization error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify administrator access.",
    });
  }
}

module.exports = requireAdmin;