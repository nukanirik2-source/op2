# 🚀 SchoolMind · Deploy Guide

Полный гайд по разворачиванию платформы:
1. **Cloudflare Worker** (AI-прокси с OpenRouter ключом)
2. **GitHub Pages** (фронтенд)

---

## ⚡ TL;DR (5 минут)

```bash
# 1. Worker
cd worker
npm install
npx wrangler login                          # авторизация в Cloudflare
npx wrangler secret put OPENROUTER_KEY      # вставить sk-or-v1-...
npx wrangler deploy                         # → получишь URL

# 2. Фронт
# Замени YOUR-ACCOUNT в assets/ai.js на Cloudflare account name
# Запушь всё в GitHub → Settings → Pages → main / root
```

---

## 1️⃣ Cloudflare Worker (AI-прокси)

### Зачем нужен
API-ключ OpenRouter **нельзя** оставлять в HTML-файлах:
- любой откроет DevTools → увидит ключ
- боты сканируют GitHub за минуты
- кто-то сольёт твой OpenRouter аккаунт

Worker — это безопасный прокси. Ключ хранится **в секретах Cloudflare**, браузер видит только URL прокси.

### Структура
```
worker/
├── src/
│   └── index.js        ← код прокси (CORS + rate-limit + проверка origin)
├── wrangler.toml       ← конфиг
├── package.json
└── .gitignore
```

### Шаги

**1. Установка Wrangler CLI**
```bash
cd worker
npm install
```

**2. Логин в Cloudflare** (один раз)
```bash
npx wrangler login
```
Откроется браузер → авторизуйся через свой Cloudflare аккаунт. Если аккаунта нет — создай на https://dash.cloudflare.com (бесплатно).

**3. Получи OpenRouter API ключ**
- Заходи на https://openrouter.ai
- Sign Up → Settings → Keys → Create Key
- Скопируй `sk-or-v1-xxxxxxxxxxxx`
- Положи на счёт минимум **$5** (хватит надолго)

**4. Загрузи ключ как секрет** (НЕ в код, не в git!)
```bash
npx wrangler secret put OPENROUTER_KEY
```
Wrangler спросит значение — вставь свой ключ → Enter.

**5. Deploy**
```bash
npx wrangler deploy
```

Получишь вывод:
```
Deployed schoolmind-ai-proxy
  https://schoolmind-ai-proxy.YOUR-ACCOUNT.workers.dev
```

**Запиши этот URL!** — он понадобится в шаге 2.

**6. (Опционально) Обнови список разрешённых origin'ов**
В файле `worker/src/index.js` найди константу `ALLOWED_ORIGINS` и добавь свой домен (если есть кроме `github.io`):
```js
const ALLOWED_ORIGINS = [
  'https://schoolmind.kz',     // твой домен (если есть)
  'http://localhost:8000',     // локалка
  // github.io разрешён через паттерн ниже автоматически
];
```
Затем снова `npx wrangler deploy`.

### Проверка
```bash
curl -X POST https://schoolmind-ai-proxy.YOUR-ACCOUNT.workers.dev \
  -H "Origin: https://test.github.io" \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"привет"}]}'
```
Должен вернуться JSON с ответом Claude.

---

## 2️⃣ Фронтенд (GitHub Pages)

### Шаги

**1. Подставь URL Worker'а в `assets/ai.js`**

Открой `assets/ai.js`, найди:
```js
const PROXY_URL = 'https://schoolmind-ai-proxy.YOUR-ACCOUNT.workers.dev';
```
Замени `YOUR-ACCOUNT` на свой Cloudflare account name (он будет в URL Worker'а).

**Пример:**
```js
const PROXY_URL = 'https://schoolmind-ai-proxy.askar-edu.workers.dev';
```

**2. Создай GitHub репозиторий**

Пример имени: `schoolmind-platform`. Сделай его **публичным** (для бесплатных GitHub Pages).

**3. Запушь всё**

```bash
cd schoolmind-platform   # корневая папка проекта
git init
git add .
git commit -m "Initial deploy"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/schoolmind-platform.git
git push -u origin main
```

**⚠️ Что НЕ должно попасть в git** (всё в `.gitignore`):
- `worker/node_modules/`
- `worker/.wrangler/`
- любые `.env` файлы

**4. Включи GitHub Pages**

- Открой репозиторий на GitHub
- Settings → Pages
- **Source:** Deploy from a branch
- **Branch:** `main` / `root`
- Save

Через 1–2 минуты сайт будет на:
```
https://YOUR-USERNAME.github.io/schoolmind-platform/
```

**5. Проверка**

Открой `https://YOUR-USERNAME.github.io/schoolmind-platform/student.html`, нажми F12 → Console:
```
🧠 SchoolMind AI · Connected via Cloudflare Worker proxy
```

Задай вопрос в чате — придёт ответ от Claude через прокси.

---

## 🔄 Обновление сайта

После любых изменений:
```bash
git add .
git commit -m "Update"
git push
```
GitHub Pages обновится автоматически за 30–60 секунд.

После изменений в Worker'е:
```bash
cd worker
npx wrangler deploy
```

---

## 💸 Расходы

### Cloudflare Workers (бесплатно для тебя)
- **100 000 запросов/день** бесплатно
- При превышении: $5/месяц за 10М запросов

### OpenRouter (платно)
Claude 3.5 Sonnet:
- Input:  $3 / 1M токенов
- Output: $15 / 1M токенов

**1 диалог ≈ $0.007** (700–1000 токенов)
- 100 диалогов/день ≈ **$21/месяц**
- 1 000 диалогов/день ≈ **$210/месяц**

### Удешевить
В `assets/ai.js` смени модель:
```js
model: 'anthropic/claude-3-haiku',     // в 12 раз дешевле
// или
model: 'meta-llama/llama-3.1-70b-instruct',  // бесплатно через OpenRouter
```

---

## 🛡️ Безопасность

✅ **Что уже сделано:**
- Ключ OpenRouter в секретах Cloudflare (не в коде)
- CORS — разрешены только нужные origin'ы
- Rate-limit 30 req/min с одного IP
- Лимит max_tokens (макс 2000)
- Лимит истории (последние 20 сообщений)

⚠️ **Что добавить позже** (если будет много пользователей):
- JWT-токены (проверка что юзер залогинен)
- KV Storage для persistent rate-limit
- Логирование запросов в Cloudflare Logpush
- Cloudflare Turnstile (anti-bot)

---

## 🐛 Troubleshooting

### `Origin not allowed` (403)
В `worker/src/index.js` добавь свой origin в `ALLOWED_ORIGINS` или `ALLOWED_ORIGIN_PATTERNS`. Затем `npx wrangler deploy`.

### `Server misconfigured: OPENROUTER_KEY missing` (500)
Не выполнил `npx wrangler secret put OPENROUTER_KEY`. Сделай и снова deploy.

### `401 Unauthorized` от OpenRouter
- Ключ неверный или истёк → создай новый и обнови секрет:
  ```bash
  npx wrangler secret put OPENROUTER_KEY
  ```

### `Too many requests` (429)
Превышен rate-limit. Подожди минуту или подними лимит в `index.js`:
```js
const RATE_LIMIT_MAX = 100;  // было 30
```

### В консоли `PROXY_URL не настроен`
Не заменил `YOUR-ACCOUNT` в `assets/ai.js` на реальный.

### CORS ошибка в браузере
Проверь что в `ALLOWED_ORIGIN_PATTERNS` есть твой домен. Для `*.github.io` уже добавлено.

### Сайт работает, AI не отвечает
1. Открой Network в DevTools
2. Найди POST к `workers.dev`
3. Смотри статус и ответ
4. Если 502 — проблема в OpenRouter (баланс/лимиты)
5. Если 403 — origin не разрешён
6. Если timeout — проверь интернет/Cloudflare статус

---

## 📂 Что лежит где

```
schoolmind-platform/
├── index.html              лендинг
├── student.html            ученик · десктоп  ┐
├── student-mobile.html     ученик · мобайл   │ AI подключён
├── teacher.html            учитель · десктоп │
├── teacher-mobile.html     учитель · мобайл  ┘
├── pitch.html              питч-дек
├── experience.html         опыт UX
├── admin/
│   ├── strategy.html       финансы (без AI)
│   └── cybershield.html    безопасность (без AI)
├── assets/
│   ├── .gitkeep
│   └── ai.js               ← клиент AI-модуль
├── docs/
│   ├── AI_INTEGRATION.md
│   ├── ARCHITECTURE.md
│   ├── ADMIN.md
│   └── DEPLOY.md           ← этот файл
└── worker/                 ← Cloudflare Worker (прокси)
    ├── src/index.js
    ├── wrangler.toml
    ├── package.json
    └── .gitignore
```

---

## ✅ Чек-лист перед public-релизом

- [ ] `npx wrangler secret put OPENROUTER_KEY` выполнен
- [ ] `npx wrangler deploy` без ошибок
- [ ] `assets/ai.js` — заменил `YOUR-ACCOUNT` на реальный
- [ ] В консоли видишь "Connected via Cloudflare Worker proxy"
- [ ] AI отвечает на тестовый вопрос на student.html
- [ ] AI отвечает на teacher.html (с teacherPrompt)
- [ ] `worker/node_modules/` НЕ в git
- [ ] Никаких `sk-or-v1-...` нигде в коде (только в Cloudflare secret)
- [ ] GitHub Pages открывается по https://...github.io/...
- [ ] Rate-limit 30/min работает (попробуй 31 запрос быстро)
