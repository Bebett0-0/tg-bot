# ⚡ Quick Start Guide

Запуск Bot Builder за **5 минут**.

## 1️⃣ Установка

```bash
# Установить зависимости
npm install
```

## 2️⃣ Настройка Supabase

### Вариант A: Использовать готовую БД (если вы уже регистрировались)

Переходите к шагу 3.

### Вариант B: Создать новую БД

1. Откройте [supabase.com](https://supabase.com) и создайте проект
2. В Dashboard выберите "SQL Editor"
3. Создайте новый query
4. Скопируйте весь текст из `database/migrations/001_init_schema.sql`
5. Выполните query
6. Получите credentials:
   - Клик "Settings" → "Database"
   - Скопируйте `Project URL` и `anon public key`

## 3️⃣ Конфигурация .env

Отредактируйте `.env` файл:

```env
# Telegram (обязательно!)
BOT_TOKEN=YOUR_TELEGRAM_TOKEN_HERE

# AI Services (выберите один)
GROQ_API_KEY=your-groq-key         # https://console.groq.com
OPENAI_API_KEY=your-openai-key     # https://platform.openai.com

# Supabase (из шага 2)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJI...

# API Server
PORT=3000
JWT_SECRET=any-random-string       # Для production - измените!

# Owner (опционально)
OWNER_ID=your-telegram-id
```

## 4️⃣ Запуск

```bash
# Development (с перезагрузкой)
npm run dev

# Production
node src/index.js
```

**Результат:**

```
API server running on port 3000
Initialized 0 bots
```

## 5️⃣ Открыть Dashboard

Откройте в браузере:

```
http://localhost:3000/dashboard/index.html
```

## 📋 Первые шаги

### 1. Регистрация

```
Email: your@email.com
Password: strong-password
```

### 2. Создать бота

```
Bot Name: My First Bot
Telegram Token: 123:ABC... (из @BotFather)
System Prompt: You are a helpful assistant.
```

### 3. Активировать

Нажмите "Activate" кнопку

### 4. Тестировать

Напишите сообщение боту в Telegram 🎉

---

## 🐛 Troubleshooting

### "Cannot find module"

```bash
# Переустановите dependencies
rm -rf node_modules package-lock.json
npm install
```

### "Cannot connect to database"

- Проверьте SUPABASE_URL и SUPABASE_KEY
- Убедитесь что SQL миграция выполнена
- Проверьте интернет соединение

### "Bot не отвечает"

1. Проверьте что статус бота "active"
2. Убедитесь что Telegram token правильный
3. Проверьте что GROQ_API_KEY или OPENAI_API_KEY установлен
4. Посмотрите ошибки в консоли

### CORS ошибка в Dashboard

Это нормально для development. Добавьте `http://localhost:3000` в CORS в `.env`

---

## 📚 Дальше

- Посмотрите [README.md](README.md) для подробной документации
- Импортируйте [API-examples.postman_collection.json](API-examples.postman_collection.json) в Postman
- Посмотрите примеры кода в `src/routes/` и `src/models/`

---

## 🚀 Готовы к production?

1. Установите `JWT_SECRET` на что-то сложное
2. Используйте HTTPS вместо HTTP
3. Настройте environment-specific variables
4. Добавьте логирование
5. Установите rate limiting
6. Настройте backups Supabase
7. Мониторьте API использование

**Happy coding! 🤖**
