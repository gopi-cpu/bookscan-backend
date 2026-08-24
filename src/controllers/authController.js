const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

function toPublicUser(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    age: row.age || undefined,
    gender: row.gender || undefined,
    isAdmin: row.is_admin === true
  };
}

function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30d"
  });
}

async function register(req, res) {
  try {
    const { name, phone, password, age, gender } = req.body || {};
    if (!name?.trim() || !phone?.trim() || !password || password.length < 6) {
      return res.status(400).json({
        error: "Enter your name, phone number, and a password of at least 6 characters."
      });
    }

    const existing = await pool.query("SELECT id FROM users WHERE phone = $1", [phone.trim()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this phone number already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, phone, password_hash, age, gender)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name.trim(), phone.trim(), passwordHash, age || null, gender || null]
    );

    const user = rows[0];
    res.status(201).json({ token: signToken(user.id), user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create your account. Try again." });
  }
}

async function login(req, res) {
  try {
    const { phone, password } = req.body || {};
    if (!phone?.trim() || !password) {
      return res.status(400).json({ error: "Enter your phone number and password." });
    }

    const { rows } = await pool.query("SELECT * FROM users WHERE phone = $1", [phone.trim()]);
    if (rows.length === 0) {
      return res.status(401).json({ error: "No account found with that phone number." });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Incorrect password." });
    }

    res.json({ token: signToken(user.id), user: toPublicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not log you in. Try again." });
  }
}

async function me(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [req.userId]);
    if (rows.length === 0) return res.status(404).json({ error: "User not found." });
    res.json(toPublicUser(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load your profile." });
  }
}

module.exports = { register, login, me, toPublicUser, signToken };
