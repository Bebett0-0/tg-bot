const Groq = require("groq-sdk");
const OpenAI = require("openai");

const useProvider = process.env.AI_PROVIDER || "groq"; // 'groq' or 'openai'

let groqClient;
let openaiClient;

if (useProvider === "openai") {
  openaiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
} else {
  groqClient = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });
}

// Функция для чата с историей и кастомным system prompt
const openaiChat = async (history, systemPrompt) => {
  const messages = [];

  // Добавляем system prompt в начало
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }

  // Добавляем историю сообщений
  for (const msg of history) {
    messages.push({ role: msg.role, content: msg.content });
  }

  const model =
    useProvider === "openai" ? "gpt-3.5-turbo" : "llama-3.3-70b-versatile";

  let response;
  if (useProvider === "openai") {
    response = await openaiClient.chat.completions.create({
      model,
      messages,
      max_tokens: 500,
    });
  } else {
    response = await groqClient.chat.completions.create({
      model,
      messages,
    });
  }

  return response.choices[0].message.content;
};

// Legacy function for backward compatibility
const askAI = async (userMessage) => {
  const response = await groqClient.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `Ты вежливый помощник для малого бизнеса. 
        Отвечай коротко и по делу, максимум 3-4 предложения.
        Если не знаешь ответа — скажи что передашь вопрос менеджеру.`,
      },
      {
        role: "user",
        content: userMessage,
      },
    ],
  });
  return response.choices[0].message.content;
};

module.exports = { askAI, openaiChat };
