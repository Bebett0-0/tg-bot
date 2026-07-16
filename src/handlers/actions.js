const { askAI } = require("../services/openai");

module.exports = (bot) => {
  bot.hears("Привет", (ctx) => {
    ctx.reply(`Привет ${ctx.from.first_name}! Как я могу вам помочь?`);
  });

  bot.hears("Цена", (ctx) => {
    ctx.reply(
      "Наши цены:\n- Базовый: 5$/mnt\n- Про: 10$/mnt\n- Премиум: 20$/mnt",
    );
  });

  bot.action("price", (ctx) => {
    ctx.reply(
      "Наши тарифы:\n- Базовый: 1500 руб/мес\n- Стандарт: 3000 руб/мес\n- Про: 6000 руб/мес",
    );
  });

  bot.action("contact", (ctx) => {
    ctx.reply("Напишите нам: @your_username\nили на почту: email@example.com");
  });

  bot.action("help", (ctx) => {
    ctx.reply("Просто напишите ваш вопрос и я отвечу!");
  });

  bot.on("message", async (ctx) => {
    const userMessage = ctx.message.text;
    await ctx.sendChatAction("typing");
    const reply = await askAI(userMessage);
    ctx.reply(reply);
  });
};
