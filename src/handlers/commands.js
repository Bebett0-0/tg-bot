const { MarkUp } = require("telegraf");
const { getBookings } = require("../services/supabase");

module.exports = (bot) => {
  bot.command("start", (ctx) => {
    ctx.reply("Добро пожаловать! Чем могу помочь?", {
      reply_markup: {
        inline_keyboard: [
          [{ text: "📅 Записаться", callback_data: "booking" }],
          [{ text: "💰 Цены", callback_data: "price" }],
          [{ text: "📞 Связаться", callback_data: "contact" }],
          [{ text: "❓ Помощь", callback_data: "help" }],
        ],
      },
    });
  });

  bot.command("help", (ctx) => {
    ctx.reply(
      "Доступные команды:\n/start — начать\n/help — помощь\n\nИли просто напишите ваш вопрос",
    );
  });

  bot.command("bookings", async (ctx) => {
    console.log(
      "команда заявки получена, ID:",
      ctx.from.id.toString(),
      "OWNER_ID:",
      process.env.OWNER_ID,
    );

    if (ctx.from.id.toString() !== process.env.OWNER_ID) {
      ctx.reply("У вас нет доступа к этой команде");
      return;
    }

    const bookings = await getBookings();

    if (!bookings?.length) {
      ctx.reply("Заявок пока нет");
      return;
    }

    const text = bookings
      .map(
        (b, i) =>
          `${i + 1}. ${b.name} — ${b.phone} (@${b.username})\n📅 ${new Date(b.created_at).toLocaleString("ru")}`,
      )
      .join("\n\n");

    ctx.reply(`📋 Все заявки:\n\n${text}`);
  });
};
