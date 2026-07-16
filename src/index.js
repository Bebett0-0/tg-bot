require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { Telegraf } = require("telegraf");
const authRoutes = require("./routes/auth");
const botsRoutes = require("./routes/bots");
const configRoutes = require("./routes/config");
const BotSettings = require("./models/BotSettings");
const ChatSession = require("./models/ChatSession");
const Appointment = require("./models/Appointment");
const { openaiChat } = require("./services/openai");
const roleMiddleware = require("./middleware/role");

// ==================== EXPRESS API ====================
const app = express();
const path = require("path");

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        fontSrc: ["'self'"],
      },
    },
  }),
);
app.use(express.json());
app.use(cors());

// Serve static files (dashboard)
app.use(express.static(path.join(__dirname, "../dashboard")));
app.use(express.static(path.join(__dirname, "..")));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/bots", botsRoutes);
app.use("/api/bots/:botId", configRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});

// ==================== TELEGRAM BOTS ====================
const activeBots = new Map();

// Функция для запуска одного бота
async function launchBot(telegramToken) {
  if (activeBots.has(telegramToken)) {
    return activeBots.get(telegramToken);
  }

  const bot = new Telegraf(telegramToken);

  // Role-based middleware
  bot.use(async (ctx, next) => {
    ctx.telegramToken = telegramToken;
    await roleMiddleware(ctx, next);
  });

  // Команды
  bot.start((ctx) => {
    ctx.reply(
      "Welcome! I'm your AI assistant. Send me any message and I'll reply.",
    );
  });

  bot.help((ctx) => {
    if (ctx.state.role === "admin") {
      ctx.reply(
        "Admin commands:\n" +
          "/prompt <text> - Set AI system prompt\n" +
          "/bookings - View all bookings\n" +
          "/orders - View all orders\n" +
          "/handle <client_id> - Take over chat with client",
      );
    } else {
      ctx.reply(
        "Available commands:\n" +
          "/order <message> - Send order to admin\n" +
          "Or just send any message for AI assistance!",
      );
    }
  });

  // Admin: Set system prompt
  bot.command("prompt", async (ctx) => {
    if (ctx.state.role !== "admin") {
      ctx.reply("Only admin can use this command.");
      return;
    }

    const args = ctx.message.text.split(" ").slice(1).join(" ");
    if (!args) {
      ctx.reply("Usage: /prompt <your new system prompt>");
      return;
    }

    if (ctx.botSettings?.id) {
      await BotSettings.updateSystemPrompt(ctx.botSettings.id, args);
    }
    ctx.reply("System prompt updated!");
  });

  // Admin: View bookings
  bot.command("bookings", async (ctx) => {
    if (ctx.state.role !== "admin") {
      ctx.reply("Only admin can use this command.");
      return;
    }

    if (!ctx.organizationId) {
      ctx.reply("No organization found.");
      return;
    }

    const bookings = await Appointment.findByOrganization(ctx.organizationId);
    if (bookings.length === 0) {
      ctx.reply("No bookings found.");
      return;
    }

    let message = "*Bookings:*\n\n";
    for (const booking of bookings) {
      const date = new Date(booking.appointment_timestamp).toLocaleString();
      message += `• ${date} - ${booking.client_name} (${booking.status})\n`;
    }
    ctx.replyWithMarkdown(message);
  });

  // Admin: View orders (escalated chats)
  bot.command("orders", async (ctx) => {
    if (ctx.state.role !== "admin") {
      ctx.reply("Only admin can use this command.");
      return;
    }

    if (!ctx.organizationId) {
      ctx.reply("No organization found.");
      return;
    }

    const sessions = await ChatSession.findByStatus(
      ctx.organizationId,
      "needs_human",
    );
    if (sessions.length === 0) {
      ctx.reply("No pending orders.");
      return;
    }

    let message = "*Pending Orders:*\n\n";
    for (const session of sessions) {
      message += `• Client ID: ${session.client_tg_id}\n`;
    }
    ctx.replyWithMarkdown(message);
  });

  // Admin: Handle chat
  bot.command("handle", async (ctx) => {
    if (ctx.state.role !== "admin") {
      ctx.reply("Only admin can use this command.");
      return;
    }

    const args = ctx.message.text.split(" ");
    if (args.length < 2) {
      ctx.reply("Usage: /handle <client_tg_id>");
      return;
    }

    const clientId = args[1];
    if (ctx.state.session) {
      await ChatSession.setStatus(
        ctx.organizationId,
        parseInt(clientId),
        "human_handling",
      );
      ctx.reply(`Now handling chat with client ${clientId}`);
    }
  });

  // Client: Order command
  bot.command("order", async (ctx) => {
    if (ctx.state.role === "admin") {
      ctx.reply("Use /bookings to view orders.");
      return;
    }

    const args = ctx.message.text.split(" ").slice(1).join(" ");
    if (!args) {
      ctx.reply("Usage: /order <your order message>");
      return;
    }

    // Save to appointments
    if (ctx.organizationId) {
      await Appointment.create(
        ctx.organizationId,
        ctx.from.id,
        ctx.from.username || `user_${ctx.from.id}`,
        "",
        new Date().toISOString(),
      );
    }

    // Forward to admin - use OWNER_ID as fallback
    const adminId = ctx.botSettings?.admin_tg_id || process.env.OWNER_ID;
    if (adminId) {
      try {
        await ctx.telegram.sendMessage(
          adminId,
          `New order from @${ctx.from.username || ctx.from.id}:\n${args}`,
        );
        ctx.reply("Order sent to admin!");
      } catch (error) {
        console.error("Failed to send order:", error);
        ctx.reply("Failed to send order. Please try again.");
      }
    } else {
      ctx.reply("Admin not configured.");
    }
  });

  // Обработка сообщений
  bot.on("message", async (ctx) => {
    try {
      const userId = ctx.from.id;
      const messageText = ctx.message.text;

      // If no bot settings found
      if (!ctx.botSettings) {
        ctx.reply("Bot not configured. Please contact admin.");
        return;
      }

      // If admin - skip AI
      if (ctx.state.role === "admin") {
        return;
      }

      // Check session status
      const session = ctx.state.session;
      if (
        session?.status === "needs_human" ||
        session?.status === "human_handling"
      ) {
        // Forward to admin - use OWNER_ID as fallback
        const adminId = ctx.botSettings.admin_tg_id || process.env.OWNER_ID;
        if (adminId) {
          await ctx.telegram.sendMessage(
            adminId,
            `Message from @${ctx.from.username || ctx.from.id}:\n${messageText}`,
          );
        }
        return;
      }

      // AI handling
      const systemPrompt =
        ctx.botSettings.system_prompt || "You are a helpful assistant.";

      ctx.sendChatAction("typing");

      const reply = await openaiChat(
        [{ role: "user", content: messageText }],
        systemPrompt,
      );

      ctx.reply(reply);
    } catch (error) {
      console.error("Error processing message:", error);
      ctx.reply("Sorry, something went wrong. Please try again.");
    }
  });

  try {
    await bot.launch();
    activeBots.set(telegramToken, bot);
    console.log(`Bot launched: ${telegramToken.slice(0, 20)}...`);
  } catch (error) {
    console.error(
      `Failed to launch bot ${telegramToken.slice(0, 20)}... : ${error.message}`,
    );
  }

  return bot;
}

// Загружаем активные боты при старте
async function initializeBots() {
  try {
    const activeBotsList = await BotSettings.findActive();

    for (const bot of activeBotsList || []) {
      await launchBot(bot.tg_bot_token);
    }

    console.log(`Initialized ${activeBotsList?.length || 0} bots`);
  } catch (error) {
    console.error("Error initializing bots:", error);
  }
}

initializeBots();

// Также запускаем бота из .env BOT_TOKEN, если он задан
const envBotToken = process.env.BOT_TOKEN;
if (envBotToken && !activeBots.has(envBotToken)) {
  launchBot(envBotToken);
}

// Глобальный обработчик необработанных rejections
process.on("unhandledRejection", (error) => {
  if (error.message && error.message.includes("api.telegram.org")) {
    console.warn(
      "Telegram API недоступен (возможно блокировка). Боты не будут работать.",
    );
  } else {
    console.error("Unhandled rejection:", error.message);
  }
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("Shutting down...");
  activeBots.forEach((bot) => bot.stop());
  process.exit(0);
});
