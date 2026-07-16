# 🏗️ Архитектура Bot Builder Platform

## Обзор системы

```
┌────────────────────────────────────────────────────────────────┐
│                     БИЗНЕС (Frontend)                          │
│  Dashboard (HTML + Vanilla JS) - управление ботами             │
└──────────────────────────┬─────────────────────────────────────┘
                           │ HTTP/REST
                           ▼
┌────────────────────────────────────────────────────────────────┐
│                    API SERVER (Express.js)                     │
│                                                                 │
│  Routes:                                                        │
│  ├── /api/auth/* - авторизация бизнеса                        │
│  ├── /api/bots/* - управление ботами                          │
│  └── /api/bots/:id/* - конфигурация                           │
│                                                                 │
│  Middleware:                                                    │
│  ├── JWT авторизация - verifyToken                            │
│  ├── Multi-tenant изоляция - verifyBotOwnership              │
│  └── CORS - безопасный доступ с dashboard                     │
└──────┬───────────────────────────┬──────────────────────────────┘
       │                           │
       │ Database Queries          │ Telegram API
       │                           │
       ▼                           ▼
┌────────────────────────────┐   ┌───────────────────────────────┐
│  SUPABASE (PostgreSQL)     │   │  TELEGRAM BOT LISTENER        │
│                            │   │                               │
│  Tables:                   │   │  - Обслуживает N ботов       │
│  ├── businesses            │   │  - Каждый бот = отдельный    │
│  ├── bots                  │   │    Telegraf instance         │
│  ├── conversations         │   │  - Изолирован от других      │
│  ├── messages              │   │  - Использует свой botId      │
│  ├── bot_actions           │   │                               │
│  └── integrations          │   └────────────┬──────────────────┘
│                            │                │ Пользователь → msg
└────────────────────────────┘                │
                                               ▼
                                   ┌──────────────────────────────┐
                                   │  AI SERVICE (Groq/OpenAI)    │
                                   │                              │
                                   │  - Получает сообщение      │
                                   │  - История из БД            │
                                   │  - Возвращает ответ        │
                                   └──────────────────────────────┘
```

## 🔄 Поток данных

### 1. Регистрация бизнеса

```
[Бизнес вводит email/пароль]
              ↓
    POST /api/auth/register
              ↓
    Business.create()
    ├── Хеш пароль (bcryptjs)
    ├── Генерирует API key
    └── Сохраняет в БД
              ↓
    JWT токен отправляется
    (валиден 30 дней)
```

### 2. Создание бота

```
[Бизнес вводит данные бота]
              ↓
    POST /api/bots
    ├── Проверка JWT токена (extractBusinessId)
    ├── Проверка что token не используется
    ├── Bot.create(businessId, telegramToken, ...)
    └── Сохраняет в БД
              ↓
    Бот создан но НЕ активирован
    (status = 'inactive')
```

### 3. Активация бота

```
[Бизнес нажимает "Activate"]
              ↓
    POST /api/bots/:id/status
              ↓
    Bot.updateStatus(id, 'active')
              ↓
    API notifies bot launcher
              ↓
    launchBot(telegramToken)
    ├── new Telegraf(token)
    ├── bot.use(middleware) - добавляет botId
    ├── bot.launch()
    ├── Добавляет в activeBots Map
    └── Слушает сообщения 🎧
```

### 4. Обработка сообщения пользователя

```
[Пользователь пишет сообщение в Telegram]
              │
              ▼ Telegram API
        ┌─────────────────────────┐
        │ bot.on('message', ctx)  │ ← Telegraf webhook
        └─────────┬───────────────┘
                  │
                  ▼
        ┌─────────────────────────────────┐
        │ 1. Определяет botId             │
        │    (из telegramToken)           │
        │ 2. Создаёт/получает conversation│
        │    (botId + userId + chatId)    │
        │ 3. Сохраняет user message       │
        │    → messages table             │
        └─────────────────────────────────┘
                  │
                  ▼ Запрашивает историю
        ┌─────────────────────────────────┐
        │ Conversation.getHistory()       │
        │ [                               │
        │   {role: 'user', content: ...}, │
        │   {role: 'assistant', ...},     │
        │   ...                           │
        │ ]                               │
        └─────────────────────────────────┘
                  │
                  ▼ Отправляет в AI
        ┌─────────────────────────────────┐
        │ openaiChat(history, prompt)     │
        │                                 │
        │ + bot.system_prompt (кастом)    │
        │ + conversation history          │
        │ = AI response                   │
        └─────────────────────────────────┘
                  │
                  ▼ Сохраняет ответ
        ┌─────────────────────────────────┐
        │ Conversation.addMessage(        │
        │   conversationId,               │
        │   'assistant',                  │
        │   response                      │
        │ )                               │
        └─────────────────────────────────┘
                  │
                  ▼ Отправляет обратно
        ctx.reply(response) → Telegram API
                  │
                  ▼
        [Пользователь видит ответ] ✅
```

## 🏢 Multi-Tenant архитектура

### Изоляция данных

Каждый бизнес видит только свои боты и данные:

```
БИЗНЕС A                          БИЗНЕС B
├── Bot1                          ├── Bot1
│   ├── conversations             │   ├── conversations
│   └── messages                  │   └── messages
└── Bot2                          └── Bot2
    ├── conversations                 ├── conversations
    └── messages                      └── messages

JWT token = businessId
verifyBotOwnership = проверка bot.business_id == req.businessId
```

### Middleware flow

```
Request → JWT Middleware
         ├── Проверить Authorization header
         ├── Декодировать JWT
         ├── Получить businessId
         ├── Загрузить Business из БД
         └── req.business = business
                │
                ▼ verifyBotOwnership
                ├── Получить botId из params
                ├── Загрузить Bot из БД
                ├── Проверить bot.business_id == req.businessId
                └── Если не совпадает → 403 Forbidden
                        │
                        ▼
                      Handler
```

## 📊 Database Schema

### Relationships

```
┌──────────────┐
│ businesses   │ (1)
└──────┬───────┘
       │ 1:N
       │
       ▼
┌──────────────────┐
│ bots             │
└──────┬───────────┘
       │ 1:N        1:N        1:N           1:N
       ├────────────────────────────────────────┐
       │            │            │              │
       ▼            ▼            ▼              ▼
   ┌────────────┐ ┌──────────┐ ┌────────────┐ ┌──────────────┐
   │ bot_actions│ │ integrat.│ │conversat.  │ │  messages    │
   └────────────┘ └──────────┘ └────┬───────┘ └──────────────┘
                                     │
                                     └─ 1:N ─→ messages
```

### Индексы для оптимизации

```sql
idx_bots_business              -- быстро найти боты по business_id
idx_conversations_bot          -- найти conversations по bot_id
idx_conversations_user_chat    -- уникальность user + chat
idx_messages_conversation      -- получить messages в order
idx_integrations_bot           -- найти integrations по bot_id
```

## 🔐 Безопасность

### Уровни защиты

```
1. JWT авторизация
   └── Только авторизованные пользователи могут делать запросы

2. Business Ownership Check
   └── Бизнес может видеть только свои боты

3. Bot Ownership Check
   └── Действия над ботом только его владельцем

4. Supabase RLS (Row Level Security)
   └── На уровне БД изолируют данные

5. HTTPS в production
   └── Шифрование данных в transit
```

### Защита ключей

```
API Key → хранится в businesses.api_key
JWT Secret → в .env (не коммитится)
Integration Keys → зашифрованы в integrations.api_key (TODO)
Telegram Token → хранится в бинарном виде (TODO: шифрование)
```

## 🚀 Масштабируемость

### Текущая архитектура

- **Single Node.js процесс**
- **Multiple Telegraf instances** (один на каждый бот)
- **Shared Supabase database**

### Для production нужно добавить

```
Load Balancer
    ├── API Server 1 ──┐
    ├── API Server 2 ──┼─→ Shared Redis (session cache)
    └── API Server 3 ──┘    │
                             ├─→ Supabase DB (primary)
                             │
                        Message Queue (Bull/BullMQ)
                             │
                        Bot Workers (обработка сообщений)
```

## 📈 Performance Considerations

### Query Optimization

```javascript
// ✅ GOOD - используем index
const conversations = await supabase
  .from("conversations")
  .select("*")
  .eq("bot_id", botId) // index: idx_conversations_bot
  .eq("user_id", userId) // index: idx_conversations_user_chat
  .eq("chat_id", chatId);

// ❌ BAD - no indexes
const messages = await supabase
  .from("messages")
  .select("*")
  .filter("content", "ilike", "%keyword%"); // FULL TABLE SCAN!
```

### Кэширование

```javascript
// TODO: добавить Redis
const cachedBot = await redis.get(`bot:${botId}`);
if (!cachedBot) {
  const bot = await Bot.findById(botId);
  await redis.setex(`bot:${botId}`, 3600, JSON.stringify(bot));
}
```

### Rate Limiting

```javascript
// TODO: добавить rate limiter
const rateLimit = require("express-rate-limit");
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // 100 запросов на IP
});
app.use("/api/", limiter);
```

## 🔄 Расширяемость

### Как добавить новый интегрируемый сервис

1. **Создать модель** `src/models/NewService.js`
2. **Добавить в миграцию** если нужны новые таблицы
3. **Создать маршрут** `src/routes/newservice.js`
4. **Интегрировать в бота** в `src/handlers/message.js`

### Пример: интеграция бронирования

```javascript
// src/handlers/booking.js
async function handleBookingCommand(ctx, bot) {
  const booking = await Integration.findByService(bot.id, "booking");

  if (!booking) {
    ctx.reply("Booking not configured");
    return;
  }

  // Вызываем их API
  const slots = await fetch(booking.api_url + "/slots", {
    headers: { Authorization: booking.api_key },
  });

  ctx.reply("Available slots: ...");
}
```

---

**Документ обновлен: 2026-06-16**
