# 🏗️ Архитектура SchoolMind

## Обзор

SchoolMind построен как **серия самодостаточных HTML-приложений**, объединённых через лендинг-роутер (`index.html`) с iframe-загрузкой.

**Принципы:**
- 🚫 **Никаких сборок** — открыл файл и работает
- 🚫 **Никаких внешних API** — всё работает офлайн (демо)
- 🚫 **Никаких npm-пакетов** — pure HTML/CSS/JS
- ✅ **Прогрессивное улучшение** — работает даже на старых браузерах
- ✅ **Mobile-first** — все интерфейсы оптимизированы под телефон

---

## 📂 Файловая структура

```
schoolmind-platform/
│
├── index.html                    [60 KB]  Главный роутер
│
├── student.html                  [2.7 МБ] Полный SPA ученика (PC)
│   ├── 80+ вкладок
│   ├── Sidebar + nav-panel + content
│   ├── Brain Diary, ЕНТ, видео, игры
│   └── Test ban modal injected
│
├── student-mobile.html           [105 KB] Мобайл ученика
│   ├── 5 main tabs + 11 sub-tabs
│   ├── Реальные working features
│   └── Test ban modal injected
│
├── teacher.html                  [330 KB] Полный SPA учителя (PC)
│   ├── 50+ вкладок
│   ├── Журнал, аналитика, ИИ-генератор
│   └── Test ban modal injected
│
├── teacher-mobile.html           [109 KB] Мобайл учителя
│   ├── 5 main tabs + 8 sub-tabs
│   ├── Working: testgen/essay/parents/reports
│   └── Test ban modal injected
│
├── admin/
│   ├── cybershield.html          [123 KB] CyberShield + admin badge
│   └── strategy.html             [100 KB] Strategy + admin badge
│
├── docs/
│   ├── ROLES.md                  Роли пользователей
│   ├── ADMIN.md                  Доступ админа
│   └── ARCHITECTURE.md           Этот файл
│
└── README.md                     Главная документация
```

---

## 🎨 Дизайн-система

### CSS-переменные (общие)

```css
:root {
  --bg: #030508;              /* Студент */
  --bg: #050810;              /* Учитель */
  --bg: #0a1018;              /* Админ */
  
  --r-sm: 14px;
  --r: 18px;
  --r-lg: 22px;
  
  --ease: cubic-bezier(.22, 1, .36, 1);
  --ease-bounce: cubic-bezier(.34, 1.56, .64, 1);
}
```

### Палитры по ролям

```js
const PALETTES = {
  student: { primary: '#6366f1', accent: '#a855f7', glow: 'rgba(99,102,241,.4)' },
  teacher: { primary: '#f59e0b', accent: '#ef4444', glow: 'rgba(245,158,11,.4)' },
  admin:   { primary: '#10b981', accent: '#22d3ee', glow: 'rgba(16,185,129,.4)' }
};
```

### Шрифты

| Назначение | Шрифт | Применение |
|-----------|-------|------------|
| Заголовки | **Outfit** 800-900 | h1, h2, .card-title |
| Body text | **Sora** 400-700 | Основной текст |
| Рукописные | **Caveat** 500-700 | Акценты, подписи |
| Числа/код | **JetBrains Mono** 600 | Метрики, теги |
| Учитель notes | **Indie Flower** | Заметки учителя |

---

## 🧩 Архитектурные паттерны

### 1. SPA + iframe routing

`index.html` содержит:
- Лендинг (hero/features/FAQ/CTA)
- 8 экранов (`s1`-`s8`) для логина и выбора ролей
- Скрытый iframe `#appFrame` для загрузки sub-приложений

```js
function go(role) {
  // Прячет лендинг, показывает iframe
  // src зависит от роли:
  src = {
    'student-pc':       'student.html',
    'student-mobile':   'student-mobile.html',
    'teacher-pc':       'teacher.html',
    'teacher-mobile':   'teacher-mobile.html',
    'admin-cybershield': 'admin/cybershield.html',
    'admin-strategy':   'admin/strategy.html'
  }[role];
}
```

### 2. Tab navigation внутри SPA

Каждое приложение использует один паттерн:

```js
const MAIN_TABS = ['home', 'mentor', ...];
let navStack = [];

function switchTab(id) {
  if (MAIN_TABS.includes(id)) navStack = [];
  // Hide all .tab, show .tab[data-tab="id"]
}

function openSub(id) {
  navStack.push(currentTab);
  switchTab(id);
}

function goBack() {
  const prev = navStack.pop();
  switchTab(prev);
}
```

### 3. Persistent state

Используется `localStorage` с префиксом по приложению:

```js
const ST = {
  get(k, def) { /* JSON.parse + try-catch */ },
  set(k, v)   { /* JSON.stringify + try-catch */ }
};

// Студент: 'sm_pomodoro', 'sm_goals', 'sm_rgBest'
// Учитель: 'smt_settings'
```

### 4. Test ban injection

Все 4 user-файла содержат идентичный блок (~9.4 КБ) перед `</body>`:

```html
<button class="tb-fab-ban" onclick="tbShowBanModal()">⛔</button>
<div class="tb-ban-overlay" id="tbBanOverlay">
  <div class="tb-ban-modal">
    <!-- Полная модалка с reason, meta, rules, actions -->
  </div>
</div>
<script>window.tbShowBanModal = ...; window.tbHideBanModal = ...;</script>
```

### 5. Admin badge

CyberShield и Strategy получили fixed-position badge в правом верхнем углу:

```html
<div class="cs-admin-badge">🛡️ ADMIN MODE · CyberShield</div>
<div class="strat-admin-badge">📊 ADMIN MODE · Strategy & Finance</div>
```

С зелёным пульсирующим dot и blur backdrop.

---

## ⚡ Performance

### Размеры файлов

| Файл | Размер | Time to Interactive (3G) |
|------|--------|--------------------------|
| `index.html` | 60 KB | < 0.5s |
| `student-mobile.html` | 105 KB | < 1s |
| `teacher-mobile.html` | 109 KB | < 1s |
| `student.html` | 2.7 МБ | ~3s (полное SPA) |
| `teacher.html` | 330 KB | ~1.5s |

### Оптимизации

- `<link rel="preconnect">` для Google Fonts
- `font-display: swap` для отсутствия FOIT
- CSS-only анимации (без JS-loop)
- `backdrop-filter` с GPU-acceleration
- `touch-action: manipulation` (убирает 300ms tap delay)
- `overscroll-behavior: none` (нет pull-to-refresh)
- `MutationObserver` вместо polling для авто-биндинга

---

## 🔐 Безопасность

### Текущее состояние (демо)
- Hardcoded admin password в JS
- localStorage для всех данных
- Нет HTTPS-проверок
- Нет CSP-заголовков

### Production roadmap
- ✅ Backend на Node.js / Python
- ✅ PostgreSQL для пользователей
- ✅ Redis для сессий
- ✅ JWT-токены с refresh
- ✅ bcrypt для паролей
- ✅ 2FA через TOTP
- ✅ Rate limiting
- ✅ CSP + HSTS заголовки
- ✅ CloudFlare WAF
- ✅ Логи в ELK stack

---

## 🚀 Деплой

### GitHub Pages
```bash
git push origin main
# Settings → Pages → Source: main / root
```

### Vercel / Netlify
```bash
npx vercel
# или drag-n-drop в Netlify
```

### Свой сервер
```nginx
server {
  listen 443 ssl http2;
  server_name schoolmind.kz;
  root /var/www/schoolmind-platform;
  
  location / {
    try_files $uri $uri/ /index.html;
  }
  
  # CSP для production:
  add_header Content-Security-Policy "default-src 'self'; ...";
}
```

---

## 🧪 Тестирование

Откройте `index.html` и проверьте:

**Лендинг:**
- ✅ 3 роли отображаются
- ✅ Анимация Aurora плавная
- ✅ FAQ работает
- ✅ Скролл-навигация работает

**Ученик/Учитель:**
- ✅ Все вкладки переключаются
- ✅ Кнопка `⛔` показывает модалку бана
- ✅ Tab transitions с blur-fade
- ✅ Toast'ы появляются и пропадают

**Админ:**
- ✅ Без пароля доступ закрыт
- ✅ С `admin/schoolmind2026` — открывается выбор системы
- ✅ Неверный пароль → shake + блокировка на 5с
- ✅ Enter в поле пароля → попытка входа

---

## 📦 Зависимости

**Внешние (CDN):**
- Google Fonts (Outfit, Sora, Caveat, Indie Flower, JetBrains Mono)

**Внутренние:**
- Никаких. Pure HTML/CSS/JS.

---

## 🐛 Известные ограничения

- ⚠️ `student.html` весит 2.7 МБ — не оптимизирован для слабого интернета (планируется code-splitting)
- ⚠️ Нет реального backend — все данные fake
- ⚠️ Нет i18n — UI только на русском (планируется переключатель язык)
- ⚠️ Mobile haptics работают только в Chrome Android и Safari iOS 13+
- ⚠️ `backdrop-filter` не работает в Firefox < 103
