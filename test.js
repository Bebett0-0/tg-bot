require("dotenv").config();
const Groq = require("groq-sdk");

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.models.list().then((r) => {
  r.data.forEach((m) => console.log(m.id));
});

const { askAI } = require("./src/services/openai");

askAI("привет, кто ты?")
  .then((r) => console.log(r))
  .catch((e) => console.error(e));
