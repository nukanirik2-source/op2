# SchoolMind — контекст проекта

> Краткий бриф для продолжения в следующих сессиях. Читать целиком перед началом работы.

---

## 💡 Что это и зачем

**SchoolMind** — AI-операционная система для школ Казахстана. Учитель, ученик, родитель, директор и AI-агенты работают в одной среде. Подготовка к ЕНТ, разбор эссе, аналитика классов, модерация чатов, кибербезопасность.

**Идея**: не просто электронный дневник, а полноценная инженерная среда (как Linear для разработчиков, но для школы). С двумя слоями:
- **Простой кабинет** — для младших классов и родителей.
- **Linear-Workspace** — для старшеклассников и опытных пользователей (горячие клавиши, фильтры, split-view).

**Визуальный стиль**: Linear v9 redesign — тёмная тема `#08090a`, индиго→фиолет→розовый градиент (`#7170ff → #a874ce → #fc7eb6`), Inter + JetBrains Mono.

---

## 📐 Архитектура (текущее состояние)

```
schoolmind-platform/
├── index.html                  ← главный лендинг (был index-v9)
├── CONTEXT.md                  ← этот файл
├── README.md
│
├── student/                    ← кабинет ученика (4 режима)
│   ├── index.html              • Hub — точка входа, карточки режимов
│   ├── app.html                • Простой дашборд (карточки + AI)
│   ├── linear.html             • Linear-Workspace (полная среда)
│   └── mobile.html             • PWA / телефон
│
├── teacher/                    ← кабинет учителя (тот же паттерн)
│   ├── index.html              • Hub
│   ├── app.html                • Простой дашборд
│   ├── linear.html             • Linear-Workspace
│   └── mobile.html
│
├── admin/                      ← админ + модерация + директор
│   ├── index.html              • Login + Junior/Middle/Helper/Full Mod,
│   │                             11 вкладок: дашборд, нарушения,
│   │                             эскалация, чаты, команда, аудит,
│   │                             AI Guard, CyberShield, тикеты, FAQ, роли
│   ├── strategy.html           • Финансовая стратегия + 3D-путь Three.js
│   │                             (Cash Flow, SaaS Metrics, Scenarios,
│   │                             Funding, Risks) — 9 вкладок
│   ├── cybershield.html        • AI-Driven Defense симулятор атак
│   │                             (DDoS/XSS/SQLi/JWT/SSRF/AI Inject)
│   │                             + AI Guard + микросервисы + лаборатория
│   ├── roles.html              • Подробная матрица ролей
│   ├── team.html               • Команда модерации
│   └── legacy/admin.html       • Старая версия (исторически)
│
├── pages/
│   ├── pitch.html              • Pitch deck
│   ├── experience.html         • Day-in-the-life ученика
│   └── 3d.html                 • 3D-демо
│
├── assets/
│   ├── css/
│   │   ├── sm-platform.css     • Общий стиль Hub-страниц (новое)
│   │   ├── admin.css           • Legacy
│   │   └── admin-alt.css
│   └── js/
│       ├── admin.js
│       └── ai.js
│
├── docs/                       • ADMIN/AI_INTEGRATION/ARCHITECTURE/DEPLOY/ROLES
└── worker/                     • Cloudflare Worker (backend stub)
```

---

## 🎨 Дизайн-токены (CSS-переменные, единые везде)

```css
--bg: #08090a; --bg-2: #101116; --bg-3: #16181d;
--line: rgba(255,255,255,.06);
--text: #f7f8f8; --text-3: rgba(247,248,248,.62);
--accent: #5e6ad2;       /* indigo */
--accent-bright: #7170ff;
--plum: #a874ce;
--pink: #fc7eb6;
--mint: #56d4a8;
--gold: #e9b341;
--rose: #f76268;
--blue: #4ea7fc;
--grad: linear-gradient(135deg, #7170ff 0%, #5e6ad2 32%, #a874ce 60%, #fc7eb6 100%);
--ease: cubic-bezier(.22, 1, .36, 1);
```

Шрифты: **Inter** (текст), **JetBrains Mono** (цифры, теги, код).

---

## 🛣️ С чего началось → где сейчас

1. **Старт**: кучка HTML-файлов в `schoolmind-platform_1/schoolmind-platform/` без структуры. Был `index-v9.html` как «главный» (Linear-style redesign), плюс отдельные `student.html`, `teacher.html`, `admin.html`, `schoolmind_moderation_full.html`, etc.

2. **Реорганизация**: всё разложено по папкам `student/`, `teacher/`, `admin/`, `pages/`, `assets/`. `index-v9.html` стал `index.html`. Сделаны простые версии ученика/учителя (в стиле index-v9), модерация объединена с админкой.

3. **Внедрение strategy + cybershield**: пользователь принёс два больших файла (`schoolmind_strategy_v4.html` и `cybershield_v6_2.html`). Они скопированы в `admin/` и переcкинированы под палитру index-v9 (с cyan/green на indigo/plum/mint).

4. **Hub-паттерн (последнее изменение)**: `student/index.html` и `teacher/index.html` переписаны как «хабы» — точки входа с карточками режимов (Workspace · Кабинет · Mobile · switch role). Используют общий `assets/css/sm-platform.css`. Простой дашборд переименован в `app.html`.

---

## 🔐 Demo-аккаунты (admin/index.html)

| Роль | Логин | Пароль |
|---|---|---|
| Junior Support | `junior` | `junior2024` |
| Middle Support | `middle` | `middle2024` |
| Helper | `helper` | `helper2024` |
| Full Moderator | `admin` | `admin2024` |

Permissions динамические — вкладки скрыты для ролей без доступа.

---

## ⚙️ Что работает (vanilla JS, без сборки)

**Ученик** (`student/app.html`): 8 вкладок — Сегодня · Задания · Расписание · Журнал · AI-наставник · Класс-чат · ЕНТ-прогноз · Достижения. Чекбоксы, фильтры, кольцо ЕНТ, поиск, чат с Co-Pilot.

**Учитель** (`teacher/app.html`): 8 вкладок — Сегодня · Классы · Расписание · Задания · Журнал · Аналитика · Co-Pilot · Класс-чат. Модалка создания заданий, переключение классов, bar-chart.

**Админ** (`admin/index.html`): login → роль → 11 вкладок. Модалки warn/mute/ban/escalate/ticket, аудит-лог, AI Guard sliders.

**Strategy** (`admin/strategy.html`): 9 вкладок включая 3D-сцену Three.js с 14 milestone-точками 2025–2030.

**CyberShield** (`admin/cybershield.html`): canvas-симулятор 8 слоёв, 18 типов атак, AI Guard поведения, lab-анализатор кода с 7 сигнатурами.

---

## 🧭 Куда дальше (идеи на следующие сессии)

- **Сделать `app.html` (ученик и учитель)** — сейчас это место, где должен жить простой дашборд после ре-органзации хабов. Контент есть в истории (то, что раньше было `student/index.html` до hub-переписи).
- **Linear-style numbered eyebrows** (1.1, 1.2, …) на главном лендинге как у Linear `/intake`.
- **Pillar-навигация** внизу главной (как у Linear: Plan / Build / Diffs / Monitor) — для нас: Ученик / Учитель / Админ / Стратегия / CyberShield.
- **Testimonials-секция** на лендинге — школы Казахстана (НИШ · BIL · КТЛ · школа №48).
- **Backend** — `worker/src/index.js` пока stub, нужно подключить реальный AI (Claude API через Cloudflare Worker).
- **i18n** — добавить қазақша (сейчас только русский).

---

## ⚠️ Важные правила

- **Не ломать** реорганизацию `student/index.html` и `teacher/index.html` как хабов — это интенциональное изменение.
- **Не возвращать** старую структуру с плоскими `student.html` / `teacher.html` в корне.
- **Палитра единая** — никаких cyan/green из старых файлов. Только indigo/plum/mint/gold/rose/blue из v9.
- **Шрифты только Inter + JetBrains Mono**. Никаких Unbounded/Syne.
- **Размер кода**: предпочитать редактирование существующих файлов, не создавать новые без явной просьбы.

---

© 2026 SchoolMind · Made in Алматы 🇰🇿
