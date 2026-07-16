const express = require("express");
const jwt = require("jsonwebtoken");
const Business = require("../models/Business");
const {
  isValidEmail,
  isValidPassword,
  isValidName,
} = require("../utils/validators");

const router = express.Router();

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { email, name, password, passwordConfirm } = req.body;

    // Валидация входных данных
    if (!email || !name || !password || !passwordConfirm) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    if (!isValidName(name)) {
      return res
        .status(400)
        .json({ error: "Invalid name format (2-255 chars, no HTML)" });
    }

    if (!isValidPassword(password)) {
      return res
        .status(400)
        .json({ error: "Password must be 6-128 characters" });
    }

    if (password !== passwordConfirm) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    // Проверяем что такой email не существует
    try {
      const existingBusiness = await Business.findByEmail(email);
      if (existingBusiness) {
        return res.status(409).json({ error: "Email already registered" });
      }
    } catch (dbError) {
      console.error("Database error:", dbError.message);
      return res.status(503).json({
        error: "Database not initialized. Run migrations first.",
      });
    }

    // Создаём бизнес
    const business = await Business.create(email, name, password);

    // Удаляем чувствительные данные из ответа
    const { password_hash, api_key, ...safeBusinessData } = business;

    // Генерируем JWT токен
    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET === "your-secret-key"
    ) {
      console.warn("⚠️ WARNING: JWT_SECRET not properly configured");
    }

    const token = jwt.sign(
      { businessId: business.id, email: business.email },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "30d" },
    );

    res.status(201).json({
      message: "Business registered successfully",
      token,
      business: safeBusinessData,
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Missing email or password" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({ error: "Invalid password format" });
    }

    let business;
    try {
      business = await Business.findByEmail(email);
    } catch (dbError) {
      console.error("Database error:", dbError.message);
      return res.status(503).json({
        error: "Database not initialized. Run migrations first.",
      });
    }

    if (!business) {
      // Защита от brute-force: одинаковая ошибка для всех неудачных попыток
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isPasswordValid = await Business.verifyPassword(
      password,
      business.password_hash,
    );
    if (!isPasswordValid) {
      // Защита от brute-force: одинаковая ошибка
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Удаляем чувствительные данные
    const { password_hash, api_key, ...safeBusinessData } = business;

    const token = jwt.sign(
      { businessId: business.id, email: business.email },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "30d" },
    );

    res.json({
      message: "Login successful",
      token,
      business: safeBusinessData,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// GET /api/auth/me - получить текущего пользователя
router.get(
  "/me",
  require("../middleware/auth").authenticateBusinessJWT,
  async (req, res) => {
    try {
      const { password_hash, api_key, ...safeBusinessData } = req.business;
      res.json(safeBusinessData);
    } catch (error) {
      console.error("Get current user error:", error);
      res.status(500).json({ error: "Failed to get user info" });
    }
  },
);

module.exports = router;
