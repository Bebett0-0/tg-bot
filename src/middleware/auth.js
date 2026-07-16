const jwt = require("jsonwebtoken");
const Business = require("../models/Business");
const Bot = require("../models/Bot");

// Middleware для проверки JWT токена (для API)
const authenticateBusinessJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: "Missing authorization header" });
    }

    const token = authHeader.replace("Bearer ", "");
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your-secret-key",
    );

    const business = await Business.findById(decoded.businessId);
    if (!business) {
      return res.status(401).json({ error: "Business not found" });
    }

    req.business = business;
    req.businessId = business.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

// Middleware для проверки API ключа (для Telegram webhook)
const authenticateByApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers["x-api-key"];
    if (!apiKey) {
      return res.status(401).json({ error: "Missing API key" });
    }

    const business = await Business.findByApiKey(apiKey);
    if (!business) {
      return res.status(401).json({ error: "Invalid API key" });
    }

    req.business = business;
    req.businessId = business.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Authentication failed" });
  }
};

// Middleware для определения текущего бота (для обработки сообщений)
const determineTenant = async (req, res, next) => {
  try {
    const telegramToken = req.params.telegramToken || req.query.telegramToken;
    if (!telegramToken) {
      return res.status(400).json({ error: "Missing telegram token" });
    }

    const bot = await Bot.findByTelegramToken(telegramToken);
    if (!bot) {
      return res.status(404).json({ error: "Bot not found" });
    }

    const business = await Business.findById(bot.business_id);
    if (!business) {
      return res.status(404).json({ error: "Business not found" });
    }

    req.bot = bot;
    req.botId = bot.id;
    req.business = business;
    req.businessId = business.id;

    next();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Middleware для проверки что бизнес может получить доступ к боту
const verifyBotOwnership = async (req, res, next) => {
  try {
    if (!req.businessId || !req.params.botId) {
      return res.status(400).json({ error: "Missing required parameters" });
    }

    const bot = await Bot.findById(req.params.botId);
    if (!bot) {
      return res.status(404).json({ error: "Bot not found" });
    }

    if (bot.business_id !== req.businessId) {
      return res.status(403).json({ error: "Access denied" });
    }

    req.bot = bot;
    req.botId = bot.id;
    next();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = {
  authenticateBusinessJWT,
  authenticateByApiKey,
  determineTenant,
  verifyBotOwnership,
};
