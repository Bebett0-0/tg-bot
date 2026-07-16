const express = require("express");
const Bot = require("../models/Bot");
const BotAction = require("../models/BotAction");
const Integration = require("../models/Integration");
const Conversation = require("../models/Conversation");
const {
  authenticateBusinessJWT,
  verifyBotOwnership,
} = require("../middleware/auth");
const {
  isValidBotName,
  isValidTelegramToken,
  sanitize,
} = require("../utils/validators");

const router = express.Router();

// GET /api/bots - получить все боты бизнеса
router.get("/", authenticateBusinessJWT, async (req, res) => {
  try {
    const bots = await Bot.findByBusinessId(req.businessId);
    res.json(bots);
  } catch (error) {
    console.error("Get bots error:", error);
    res.status(500).json({ error: "Failed to fetch bots" });
  }
});

// POST /api/bots - создать нового бота
router.post("/", authenticateBusinessJWT, async (req, res) => {
  try {
    const { telegramToken, botName, description } = req.body;

    // Валидация входных данных
    if (!telegramToken || !botName) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (!isValidBotName(botName)) {
      return res
        .status(400)
        .json({ error: "Invalid bot name (2-255 chars, no HTML)" });
    }

    if (!isValidTelegramToken(telegramToken)) {
      return res.status(400).json({ error: "Invalid Telegram token format" });
    }

    // Проверяем что такой токен не используется другим ботом
    try {
      const existingBot = await Bot.findByTelegramToken(telegramToken);
      if (existingBot) {
        return res
          .status(409)
          .json({ error: "This telegram token is already in use" });
      }
    } catch (dbError) {
      console.error("Database error:", dbError.message);
      return res.status(503).json({ error: "Database error. Try again." });
    }

    const sanitizedDescription = sanitize(description || "");

    const bot = await Bot.create(
      req.businessId,
      telegramToken,
      botName,
      sanitizedDescription,
    );

    res.status(201).json({
      message: "Bot created successfully",
      bot,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/bots/:botId - получить конфиг бота
router.get(
  "/:botId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const config = await Bot.getFullConfig(req.botId);
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// PUT /api/bots/:botId - обновить бота
router.put(
  "/:botId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const { botName, description, systemPrompt, status } = req.body;

      const updates = {};
      if (botName) updates.bot_name = botName;
      if (description !== undefined) updates.description = description;
      if (systemPrompt) updates.system_prompt = systemPrompt;
      if (status) updates.status = status;

      const updatedBot = await Bot.update(req.botId, updates);
      res.json({
        message: "Bot updated successfully",
        bot: updatedBot,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// DELETE /api/bots/:botId - удалить бота
router.delete(
  "/:botId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      await Bot.delete(req.botId);
      res.json({ message: "Bot deleted successfully" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// GET /api/bots/:botId/conversations - получить истории чатов
router.get(
  "/:botId/conversations",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const conversations = await Conversation.getConversationsByBot(req.botId);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// GET /api/bots/:botId/conversations/:conversationId/messages
router.get(
  "/:botId/conversations/:conversationId/messages",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const conversation = await Conversation.findById(
        req.params.conversationId,
      );
      if (!conversation || conversation.bot_id !== req.botId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const messages = await Conversation.getMessages(
        req.params.conversationId,
      );
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// POST /api/bots/:botId/status - изменить статус бота
router.post(
  "/:botId/status",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!status || !["active", "inactive"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }

      const updatedBot = await Bot.updateStatus(req.botId, status);
      res.json({
        message: "Bot status updated",
        bot: updatedBot,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

module.exports = router;
