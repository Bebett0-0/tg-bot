# ✅ Готово к тестированию!

## 🎯 Статус

- ✅ npm dependencies установлены
- ✅ Server запущен на http://localhost:3000
- ✅ API готов к запросам
- ✅ Dashboard доступен

## 🚀 Шаг 1: Откройте Dashboard

Откройте в браузере:

```
http://localhost:3000/dashboard/index.html
```

Вы увидите экран логина/регистрации.

## 📝 Шаг 2: Зарегистрируйтесь

Нажмите кнопку "Register" и заполните:

- **Business Name**: Ваша компания (например, "My Company")
- **Email**: your@email.com
- **Password**: любой пароль (минимум 6 символов)
- **Confirm Password**: повторите пароль

Нажмите "Register" → получите JWT токен ✨

## 🤖 Шаг 3: Создайте первого бота

После входа вы увидите форму "Create New Bot":

```
Bot Name: Test Bot
Telegram Token: ВАШ_TELEGRAM_TOKEN_ОТ_BOTFATHER
Description: Мой первый бот
System Prompt: You are a helpful assistant.
```

**Где взять Telegram Token?**

1. Напишите @BotFather в Telegram
2. /newbot
3. Дайте ему имя
4. Скопируйте токен

Нажмите "Create Bot" ✅

## 💚 Шаг 4: Активируйте бота

1. В карточке бота нажмите кнопку "Activate" (зелёная)
2. Бот изменит статус на "active"
3. Сервер начнёт слушать сообщения в Telegram

## 💬 Шаг 5: Протестируйте в Telegram

1. Откройте своего бота в Telegram
2. Напишите любое сообщение
3. Бот должен ответить! 🤖

Если ответа нет - проверьте:

- ✓ Токен правильный?
- ✓ GROQ_API_KEY установлен в .env?
- ✓ Статус бота "active"?
- ✓ Интернет есть?

## 🔧 Шаг 6: Тестируйте API (опционально)

### Через curl:

```bash
# Логин
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "your@email.com",
    "password": "ваш_пароль"
  }'

# Получите token, затем:

# Список ботов
curl -X GET http://localhost:3000/api/bots \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Через Postman:

1. Импортируйте `API-examples.postman_collection.json`
2. В переменных установите `YOUR_TOKEN`
3. Тестируйте endpoints

## ✨ Что вы можете делать:

- ✅ Регистрировать новые компании
- ✅ Создавать ботов с разными токенами
- ✅ Менять system prompt каждого бота
- ✅ Активировать/деактивировать ботов
- ✅ Редактировать конфиг ботов
- ✅ Удалять ботов
- ✅ Смотреть историю чатов
- ✅ Добавлять интеграции (API)
- ✅ Создавать команды/действия

## 📊 Структура данных

### Что сохраняется в БД:

```
Business (компания)
├── Bot 1 (токен 123)
│   ├── Conversation с user 1
│   │   └── Message 1: "Привет"
│   │   └── Message 2: "Привет! Как дела?"
│   └── Conversation с user 2
└── Bot 2 (токен 456)
    └── Conversation
        └── Messages
```

Каждая компания видит только свои боты!

## 🔗 Полезные ссылки

- [README.md](README.md) - подробная документация
- [QUICKSTART.md](QUICKSTART.md) - быстрый старт
- [ARCHITECTURE.md](ARCHITECTURE.md) - архитектура системы
- [API-examples.postman_collection.json](API-examples.postman_collection.json) - примеры API

## 🎓 Примеры system prompts

```
// Поддержка компании
"You are a customer support bot for XYZ company.
Answer questions about products. Be helpful and professional.
If you don't know, offer to connect with a human.
Keep responses short (max 3-4 sentences)."

// Продажи
"You are a sales bot. Help customers find products.
Provide prices and features. Try to close the sale.
Be friendly and persuasive."

// Информация
"You are a FAQ bot. Answer common questions about
[company/product]. Be informative and clear."
```

## 🆘 Если что-то не работает

1. **Dashboard не открывается**

   ```
   Проверьте что сервер работает:
   http://localhost:3000/health
   Должно вернуться: {"status":"ok"}
   ```

2. **Ошибка авторизации**
   - Проверьте что пароль >= 6 символов
   - Проверьте что email уникальный

3. **Бот не отвечает**
   - Убедитесь что GROQ_API_KEY или OPENAI_API_KEY установлен
   - Проверьте что токен правильный
   - Посмотрите консоль на ошибки

4. **Ошибка БД**
   - Проверьте SUPABASE_URL и SUPABASE_KEY
   - Убедитесь что SQL миграция выполнена
   - Проверьте интернет

## 🎉 Готово!

Система полностью готова. Вы можете:

- Создавать неограниченное количество ботов
- Разные компании - разные боты
- Каждый бот со своим конфигом и историей
- Масштабировать до production

**Наслаждайтесь! 🚀**
