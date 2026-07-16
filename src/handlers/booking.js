const { askAI } = require("../services/openai");
const { saveBooking } = require("../services/supabase");

const sessions = {};

module.exports = (bot) => {
  bot.action("booking", async (ctx) => {
    const userId = ctx.from.id;
    sessions[userId] = { step: "name" };
    ctx.reply("Отлично! Давайте запишем вас. Как вас зовут?");
  });

  bot.on("message", async (ctx) => {
    const userId = ctx.from.id;
    const text = ctx.message.text;
    if (text?.startsWith("/")) return;
    const session = sessions[userId];

    if (session?.step === "name") {
      sessions[userId].name = text;
      sessions[userId].step = "phone";
      ctx.reply(
        `Приятно познакомиться, ${text}! Теперь укажите ваш номер телефона:`,
      );
      return;
    }

    if (session?.step === "phone") {
      sessions[userId].phone = text;
      sessions[userId].step = null;

      const { name, phone } = sessions[userId];

      const username = ctx.from.username || "без username";

      await saveBooking(name, phone, username);

      ctx.reply(
        "Спасибо! Ваша заявка принята, мы свяжемся с вами в ближайшее время 👍",
      );

      await bot.telegram.sendMessage(
        process.env.OWNER_ID,
        `📩 Новая заявка!\n\n👤 Имя: ${name}\n📞 Телефон: ${phone}\n💬 От: @${ctx.from.username || "без username"}`,
      );
      return;
    }

    await ctx.sendChatAction("typing");
    const reply = await askAI(text);
    ctx.reply(reply);
  });
};
