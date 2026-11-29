const pool = require("../db/pool.cjs");

async function requireUserAuth(req, res, next) {
  try {
    const sessionUser = req.session?.user;

    if (!sessionUser?.id) {
      return res.status(401).json({
        success: false,
        message: "Please sign in before creating a listing.",
      });
    }

    const result = await pool.query(
      `SELECT "id", "name", "email", "role", "isActive"
       FROM "User"
       WHERE "id" = $1
       LIMIT 1`,
      [sessionUser.id]
    );

    const user = result.rows[0];

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Your account is inactive or your session is invalid.",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("User authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your account.",
    });
  }
}

module.exports = requireUserAuth;