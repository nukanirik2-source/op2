# 🤖 AI-интеграция SchoolMind

## ⚡ Текущая реализация

Все 4 пользовательских файла платформы (`student.html`, `student-mobile.html`, `teacher.html`, `teacher-mobile.html`) подключены к **Claude 3.5 Sonnet** через **OpenRouter API**.

### Архитектура

```
Пользователь
   ↓
Браузер (HTML/JS)
   ↓ window.SCHOOLMIND_AI.chat({ messages, system })
   ↓
OpenRouter API (https://openrouter.ai/api/v1/chat/completions)
   ↓
Anthropic Claude 3.5 Sonnet
   ↓
Ответ → форматируется → показывается в чате
```

---

## 🎯 Системный промпт

Применяется автоматически ко всем диалогам:

```
Ты — AI-наставник платформы SchoolMind.
Твоя задача — адаптироваться под ученика и объяснять материал максимально эффективно.

=== АДАПТАЦИЯ ===
Перед ответом оцени:
- уровень ученика (слабый / средний / сильный)
- тип ошибки (непонимание / невнимательность / пробел)
И меняй стиль:
- слабый → очень просто + примеры
- средний → структурировано
- сильный → кратко и по делу

=== ФОРМАТ ===
1. 📌 Ответ
2. 📖 Объяснение
3. ⚠️ Ошибка ученика (если есть)
4. 💡 Совет
5. 🧠 Вопрос на закрепление

=== РЕЖИМЫ ===
Если в сообщении ученика есть слово:
- "просто" → максимально простое объяснение
- "экзамен" → отвечай без подсказок, как на экзамене
- "учитель" → строгий менторский тон

=== ПОВЕДЕНИЕ ===
- НЕ давай просто ответ без объяснения
- ВСЕГДА обучай
- Будь как умный наставник, а не чат-бот
- Отвечай на русском (казахские термины приветствуются)
- Используй **жирный** для ключевых терминов
- Эмодзи 📚⚡🔢 для наглядности
- Примеры из казахстанского контекста
- Максимум 300 слов
- Если ученик повторяет ту же ошибку — скажи об этом прямо
```

---

## 🛠️ Как работает интеграция

### Универсальный API
В каждый файл встроен модуль `window.SCHOOLMIND_AI`:

```js
window.SCHOOLMIND_AI = {
  apiKey: 'sk-or-v1-...',
  apiUrl: 'https://openrouter.ai/api/v1/chat/completions',
  model: 'anthropic/claude-3.5-sonnet',
  systemPrompt: '...',  // см. выше

  chat({ system, messages, max_tokens, stream }) {
    return fetch(this.apiUrl, {
      headers: {
        'Authorization': 'Bearer ' + this.apiKey,
        'HTTP-Referer': 'https://schoolmind.kz',
        'X-Title': 'SchoolMind'
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: system || this.systemPrompt },
          ...messages
        ],
        max_tokens: max_tokens || 700,
        temperature: 0.7,
        stream: !!stream
      })
    });
  }
};
```

### Fetch-перехват
Для совместимости с существующим кодом, перехватывается `window.fetch`:

```js
window.fetch = function(url, options) {
  if (url.includes('api.anthropic.com')) {
    // Перенаправляем через OpenRouter
    // Конвертируем формат Anthropic → OpenAI → обратно
    return SCHOOLMIND_AI.chat(...).then(convertResponse);
  }
  return originalFetch(url, options);
};
```

Это позволяет **старому коду** (который писался под Anthropic API напрямую) работать через OpenRouter без изменений.

### Прямой вызов в мобильных
В мобильных файлах функция `sendChat()` использует `window.SCHOOLMIND_AI.chat()` напрямую с:
- 📜 Историей последних 10 сообщений (для контекста)
- ⏳ Typing-индикатором с loading-точками
- 🛡️ Fallback на демо-ответы если API упадёт
- 📝 Markdown-форматированием (`**bold**`, `\n` → `<br>`)

### Дифференциация ученик/учитель
- 🎓 **Ученик** — стандартный промпт SchoolMind (наставник)
- 👩‍🏫 **Учитель** — кастомный промпт «AI-помощник учителя» (коллега, методические рекомендации)

---

## ⚠️ ВАЖНО — Безопасность

### 🚨 Текущее состояние = ДЕМО

API-ключ **встроен прямо в HTML-файлы** и виден всем кто откроет DevTools.

**Это нормально только для:**
- ✅ Демо-показа инвесторам
- ✅ Локального тестирования
- ✅ Презентации МОН РК
- ✅ Технического прототипа

**Это категорически нельзя для:**
- ❌ Публичного GitHub-репозитория (бот украдёт ключ за минуты)
- ❌ Production-сайта в интернете
- ❌ Любого реального использования с реальными пользователями

### 🔒 Правильная архитектура для production

```
Браузер
   ↓ POST /api/ai/chat { messages }
   ↓
Cloudflare Worker (или Node.js backend)
   ├── Проверяет JWT-токен пользователя
   ├── Применяет rate limiting (100 req/час)
   ├── Логирует запрос
   ├── Хранит ключ в SECRET (невидим)
   ↓ POST openrouter.ai с ключом
   ↓
OpenRouter → Claude
   ↓
Ответ → возвращается пользователю
```

### Шаги перед публикацией

1. **Удалите ключ** из всех HTML-файлов
2. **Создайте Cloudflare Worker** (5 минут, бесплатно):
   ```bash
   npm create cloudflare@latest schoolmind-ai-proxy
   cd schoolmind-ai-proxy
   npx wrangler secret put OPENROUTER_KEY  # вставите ключ здесь
   npx wrangler deploy
   ```
3. **Замените URL** в `window.SCHOOLMIND_AI.apiUrl`:
   ```js
   apiUrl: 'https://schoolmind-ai-proxy.your-account.workers.dev/chat'
   ```
4. **Удалите** `apiKey` из конфига (Worker сам добавит)
5. **Добавьте** проверку домена в Worker (CORS)

---

## 🧪 Тестирование

### Локально

```bash
cd schoolmind-platform
python3 -m http.server 8000
# Открой http://localhost:8000
```

Войди как ученик/учитель → открой ИИ-чат → задай вопрос:
- *«Объясни просто что такое интеграл»*
- *«Помоги решить уравнение x² - 5x + 6 = 0»*
- *«Создай тест для 11 класса по тригонометрии»* (учитель)

### Проверка в DevTools

Открой консоль (F12) — должно появиться:
```
🧠 SchoolMind AI · Connected to OpenRouter (Claude 3.5 Sonnet)
```

В Network увидишь POST-запрос к `openrouter.ai/api/v1/chat/completions`.

---

## 📊 Расходы

При тарифе OpenRouter для Claude 3.5 Sonnet:
- Input:  $3.00 / 1M токенов
- Output: $15.00 / 1M токенов

**Примерный диалог** (1 вопрос ученика → ответ ИИ):
- Системный промпт: ~400 токенов
- Сообщение: ~100 токенов
- Ответ ИИ: ~400 токенов
- **Итого:** ~900 токенов = $0.0072 за диалог

**1000 диалогов/день** = ~$7.20/день = ~$215/месяц

Для масштаба:
- 50 000 учеников × 1 диалог/день = $360/день = $10 800/месяц
- На скейле — переходить на **Claude 3 Haiku** ($0.25 / $1.25 per 1M) или собственное API

---

## 🔧 Конфигурация

### Сменить модель

В каждом из 4 файлов найди `window.SCHOOLMIND_AI` и измени:

```js
model: 'anthropic/claude-3.5-sonnet',     // текущее
// или
model: 'anthropic/claude-3-haiku',         // дешевле, быстрее
model: 'openai/gpt-4o-mini',               // OpenAI
model: 'meta-llama/llama-3.1-70b-instruct', // бесплатно
```

Полный список: https://openrouter.ai/models

### Сменить системный промпт

Обнови `window.SCHOOLMIND_AI.systemPrompt` в каждом файле или передавай свой при каждом вызове:

```js
SCHOOLMIND_AI.chat({
  system: 'Твой кастомный промпт',
  messages: [...]
});
```

### Изменить лимиты

```js
SCHOOLMIND_AI.chat({
  messages: [...],
  max_tokens: 1000,    // длина ответа
  // temperature, top_p и т.д. можно добавить в chat()
});
```

---

## 🐛 Troubleshooting

### "401 Unauthorized"
- Ключ удалён или истёк → сгенерируй новый на openrouter.ai
- Замени `apiKey` во всех 4 файлах

### "429 Rate limit"
- Превышен лимит запросов → подожди или повысь тариф
- Добавь rate limiting на клиенте

### "CORS error"
- OpenRouter поддерживает CORS, но если блокируется — добавь `mode: 'cors'` в fetch
- Или используй backend-proxy

### "Network error" / Fallback ответы
- Проверь интернет
- Проверь что ключ не в blacklist
- Открой консоль — там будет `[SchoolMind AI] Fetch error: ...`

### ИИ отвечает не по теме
- Промпт слишком общий → добавь больше контекста в `system`
- Уменьши `temperature` до 0.3 для строгости
- Используй `max_tokens` поменьше

---

## 📚 Дополнительные материалы

- 🌐 **OpenRouter docs:** https://openrouter.ai/docs
- 🤖 **Anthropic Claude docs:** https://docs.anthropic.com
- ☁️ **Cloudflare Workers:** https://developers.cloudflare.com/workers
- 📦 **OpenRouter SDK (если хочешь сменить fetch на SDK):** `npm i openai` (совместимо)
