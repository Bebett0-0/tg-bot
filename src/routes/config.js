const express = require("express");
const BotAction = require("../models/BotAction");
const Integration = require("../models/Integration");
const {
  authenticateBusinessJWT,
  verifyBotOwnership,
} = require("../middleware/auth");

const router = express.Router({ mergeParams: true });

// ==================== ACTIONS ====================

// GET /api/bots/:botId/actions - получить все действия
router.get(
  "/actions",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const actions = await BotAction.getByBot(req.botId);
      res.json(actions);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// POST /api/bots/:botId/actions - создать действие
router.post(
  "/actions",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const { name, description, type, handlerCode } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Action name is required" });
      }

      // Проверяем уникальность имени
      const existing = await BotAction.findByName(req.botId, name);
      if (existing) {
        return res
          .status(409)
          .json({ error: "Action with this name already exists" });
      }

      const action = await BotAction.create(
        req.botId,
        name,
        description,
        type || "command",
        handlerCode,
      );

      res.status(201).json({
        message: "Action created successfully",
        action,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// PUT /api/bots/:botId/actions/:actionId - обновить действие
router.put(
  "/actions/:actionId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const { name, description, type, handlerCode, enabled } = req.body;

      const action = await BotAction.findById(req.params.actionId);
      if (!action || action.bot_id !== req.botId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const updates = {};
      if (name) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (type) updates.type = type;
      if (handlerCode) updates.handler_code = handlerCode;
      if (enabled !== undefined) updates.enabled = enabled;

      const updatedAction = await BotAction.update(
        req.params.actionId,
        updates,
      );
      res.json({
        message: "Action updated successfully",
        action: updatedAction,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// DELETE /api/bots/:botId/actions/:actionId
router.delete(
  "/actions/:actionId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const action = await BotAction.findById(req.params.actionId);
      if (!action || action.bot_id !== req.botId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await BotAction.delete(req.params.actionId);
      res.json({ message: "Action deleted successfully" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// ==================== INTEGRATIONS ====================

// GET /api/bots/:botId/integrations - получить все интеграции
router.get(
  "/integrations",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const integrations = await Integration.getByBot(req.botId);
      res.json(integrations);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// POST /api/bots/:botId/integrations - создать интеграцию
router.post(
  "/integrations",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const { serviceName, apiKey, apiUrl, config } = req.body;

      if (!serviceName || !apiKey) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const integration = await Integration.create(
        req.botId,
        serviceName,
        apiKey,
        apiUrl,
        config || {},
      );

      res.status(201).json({
        message: "Integration created successfully",
        integration,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// PUT /api/bots/:botId/integrations/:integrationId
router.put(
  "/integrations/:integrationId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const integration = await Integration.findById(req.params.integrationId);
      if (!integration || integration.bot_id !== req.botId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const { serviceName, apiKey, apiUrl, config } = req.body;
      const updates = {};
      if (serviceName) updates.service_name = serviceName;
      if (apiKey) updates.api_key = apiKey;
      if (apiUrl) updates.api_url = apiUrl;
      if (config) updates.config = config;

      const updatedIntegration = await Integration.update(
        req.params.integrationId,
        updates,
      );
      res.json({
        message: "Integration updated successfully",
        integration: updatedIntegration,
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

// DELETE /api/bots/:botId/integrations/:integrationId
router.delete(
  "/integrations/:integrationId",
  authenticateBusinessJWT,
  verifyBotOwnership,
  async (req, res) => {
    try {
      const integration = await Integration.findById(req.params.integrationId);
      if (!integration || integration.bot_id !== req.botId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await Integration.delete(req.params.integrationId);
      res.json({ message: "Integration deleted successfully" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

module.exports = router;
