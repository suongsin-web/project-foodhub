const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/database");
const { requireAuth, JWT_SECRET } = require("../middleware/auth");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const [[user]] = await db.query(
      "SELECT id, full_name, email, password_hash, role, partner_id, is_active FROM users WHERE email = ? LIMIT 1",
      [String(email).trim().toLowerCase()]
    );

    if (!user || !user.is_active) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        partner_id: user.partner_id
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const { full_name, email, password } = req.body;
    if (!full_name || !email || !password || String(password).length < 6) {
      return res.status(400).json({ message: "Name, valid email, and password (min 6 chars) are required." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const [[existing]] = await db.query("SELECT id FROM users WHERE email = ?", [cleanEmail]);
    if (existing) {
      return res.status(409).json({ message: "Email is already registered." });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const [result] = await db.query(
      "INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'customer', TRUE)",
      [String(full_name).trim(), cleanEmail, passwordHash]
    );

    const token = jwt.sign(
      { id: result.insertId, role: "customer" },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
    );

    res.status(201).json({
      token,
      user: {
        id: result.insertId,
        full_name: String(full_name).trim(),
        email: cleanEmail,
        role: "customer"
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;