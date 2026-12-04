const jwt = require("jsonwebtoken");
const db = require("../config/database");

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ message: "Authentication required. Please log in." });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const [[user]] = await db.query(
      "SELECT id, full_name, email, role, partner_id, is_active FROM users WHERE id = ?",
      [decoded.id]
    );

    if (!user || !user.is_active) {
      return res.status(401).json({ message: "Account is inactive or not found." });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied for role '${req.user.role}'.`
      });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole, JWT_SECRET };