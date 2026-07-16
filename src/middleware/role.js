const BotSettings = require("../models/BotSettings");
const ChatSession = require("../models/ChatSession");

/**
 * Role-based middleware for Telegraf
 * Sets ctx.state.role to 'admin' or 'client'
 * Sets ctx.state.session for chat session data
 */
const roleMiddleware = async (ctx, next) => {
  try {
    // Skip if no from (e.g., channel posts)
    if (!ctx.from) {
      ctx.state.role = "unknown";
      return next();
    }

    // Get bot settings by token
    const botSettings = await BotSettings.findByToken(ctx.telegramToken);

    if (!botSettings) {
      ctx.state.role = "unknown";
      return next();
    }

    // Set organization context
    ctx.organizationId = botSettings.organization_id;
    ctx.botSettings = botSettings;

    // Determine role - use OWNER_ID as fallback for admin_tg_id
    const adminId = botSettings.admin_tg_id || process.env.OWNER_ID;
    const isAdmin = adminId && ctx.from.id.toString() === adminId.toString();
    ctx.state.role = isAdmin ? "admin" : "client";

    // Get or create chat session
    if (ctx.organizationId) {
      ctx.state.session = await ChatSession.getOrCreate(
        ctx.organizationId,
        ctx.from.id,
      );
    }

    return next();
  } catch (error) {
    console.error("Role middleware error:", error);
    ctx.state.role = "unknown";
    return next();
  }
};

module.exports = roleMiddleware;
