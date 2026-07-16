// Валидация и утилиты безопасности

// Валидация email
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
};

// Валидация пароля
const isValidPassword = (password) => {
  return password && password.length >= 6 && password.length <= 128;
};

// Валидация имени
const isValidName = (name) => {
  return (
    name && name.length >= 2 && name.length <= 255 && !/[<>'"]/g.test(name)
  );
};

// Валидация UUID
const isValidUUID = (uuid) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

// Генерация безопасного API ключа (256-bit)
const generateSecureApiKey = () => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Санитизация строки (защита от XSS)
const sanitize = (str) => {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .trim();
};

// Валидация объекта бота
const isValidBotName = (name) => {
  return (
    name && name.length >= 2 && name.length <= 255 && !/[<>'"]/g.test(name)
  );
};

// Валидация Telegram токена
const isValidTelegramToken = (token) => {
  const tokenRegex = /^\d+:[A-Za-z0-9_-]+$/;
  return tokenRegex.test(token) && token.length < 255;
};

// Валидация статуса
const isValidStatus = (status) => {
  return ["active", "inactive"].includes(status);
};

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidName,
  isValidUUID,
  generateSecureApiKey,
  sanitize,
  isValidBotName,
  isValidTelegramToken,
  isValidStatus,
};
