# 🧠 SchoolMind — AI-операционная система для школ Казахстана

> **Платформа #1 для подготовки к ЕНТ · 50 000+ учеников · 1 200+ учителей**

SchoolMind — комплексное решение для школьного образования: ученик, учитель, родитель, администратор и AI-агенты работают в одной среде.

---

## 🚀 Быстрый старт

**Способ 1 (проще всего):** дважды кликните `index.html` — сайт откроется в
браузере. Всё работает локально, сервер не нужен (все ссылки относительные).

**Способ 2 (локальный сервер):** дважды кликните **`Запустить-SchoolMind.bat`**
(Windows). Откроется `http://localhost:8123/`. Скрипт сам находит свою папку —
работает на любом компьютере, ничего настраивать не надо.

```
start index.html       # Windows — просто открыть файл
open index.html        # macOS / Linux
```

> 📦 **Перенос на другой компьютер — только через GitHub, не через Google Drive!**
> Drive ломает имена файлов и упирается в лимит длины пути Windows — отсюда был
> «белый экран». Как опубликовать на GitHub с нуля — см. **[HOW-TO-PUBLISH.md](HOW-TO-PUBLISH.md)**.

---

## 📁 Новая структура проекта

```
schoolmind-platform/
│
├── index.html                          ← главный лендинг (был index-v9.html)
├── README.md
├── LICENSE
├── SchoolMind-Pitch-Deck.pptx
│
├── assets/css/sm-platform.css          • Единая тема Student / Teacher OS
├── student/                            ← Student OS
│   ├── index.html                      • Хаб (главная)
│   ├── linear.html                     • Workspace (Linear)
│   ├── app.html                        • Кабинет (дашборд)
│   └── mobile.html                     • Mobile
│
├── teacher/                            ← Teacher OS
│   ├── index.html                      • Хаб (главная)
│   ├── linear.html                     • Workspace (Linear)
│   ├── app.html                        • Кабинет (дашборд)
│   └── mobile.html                     • Mobile
│
├── admin/                              ← админ + модерация + стратегия + безопасность
│   ├── roles.html                      • Главная админки: матрица ролей,
│   │                                     навигация по разделам (Control)
│   ├── css/admin-theme.css             • Единая тема для всех страниц admin/
│   ├── strategy.html                   • Финансовая стратегия v4 + 3D путь:
│   │                                     9 вкладок (Journey 3D, Cash Flow,
│   │                                     SaaS Metrics, Costs, Revenue,
│   │                                     Scenarios, Funding, Risks). Three.js
│   ├── cybershield.html                • CyberShield AI-Driven Defense:
│   │                                     симулятор атак (DDoS/XSS/SQLi/JWT/…),
│   │                                     AI Guard поведения, микросервисы,
│   │                                     карта защиты, лаборатория кода
│   ├── team.html                       • Команда модерации
│   └── legacy/
│       └── admin.html                  • Старая версия админки (исторически)
│
├── pages/                              ← дополнительные страницы
│   ├── pitch.html                      • Pitch deck
│   ├── experience.html                 • Опыт ученика (полный day-in-the-life)
│   └── 3d.html                         • 3D-демо
│
├── assets/                             ← общие ресурсы
│   ├── css/
│   │   ├── admin.css                   • Стили старой админки (legacy)
│   │   └── admin-alt.css               • Альтернативная тема админки
│   └── js/
│       ├── admin.js                    • Логика старой админки
│       └── ai.js                       • Общая AI-логика
│
├── docs/                               ← документация
│   ├── ADMIN.md
│   ├── AI_INTEGRATION.md
│   ├── ARCHITECTURE.md
│   ├── DEPLOY.md
│   └── ROLES.md
│
└── worker/                             ← Cloudflare Worker (backend)
    ├── package.json
    ├── wrangler.toml
    └── src/index.js
```

---

## 🎯 Platform OS (v3)

Единый инженерный дизайн (чёрный фон, `assets/css/sm-platform.css`) для всех контуров.

| Роль    | Хаб (главная)          | Workspace (Linear)     | Кабинет        | Mobile              |
|---------|------------------------|------------------------|----------------|---------------------|
| Ученик  | `student/index.html`   | `student/linear.html`  | `student/app.html` | `student/mobile.html` |
| Учитель | `teacher/index.html`   | `teacher/linear.html`  | `teacher/app.html` | `teacher/mobile.html` |
| Админ   | `admin/roles.html`     | —                      | `admin/team.html`  | —                   |

**Хаб** — компактная точка входа: статистика, pipeline, ссылки на режимы.  
**Workspace** — полная Linear-среда с ⌘K и AI Co-Pilot.

---

## 🔐 Админ-панель (Control)

Откройте `admin/roles.html` — главная страница админки с матрицей ролей и ссылками на разделы:

| Раздел        | Файл                    |
|---------------|-------------------------|
| Роли и права  | `admin/roles.html`      |
| Команда       | `admin/team.html`       |
| CyberShield   | `admin/cybershield.html`|
| Стратегия     | `admin/strategy.html`   |

Роли: **Junior** (L1), **Middle** (L2A), **Helper** (L2B), **Full Moderator** (L3) — описаны на главной странице админки.

---

## ⚙️ Работающие функции

Все ключевые вкладки и кнопки кликабельны и реально работают (vanilla JS, без сборки):

### Ученик
- Сегодня · Задания · Расписание · Журнал · AI-наставник · Класс-чат · ЕНТ-прогноз · Достижения
- Переключение между задачами (открытые / готовые)
- Live-чат с одноклассниками и Co-Pilot (`@SchoolMind`)
- Диалог с AI-наставником + быстрые команды
- Кольцевой прогресс ЕНТ с анимацией
- Поиск (Enter) по заданиям

### Учитель
- Сегодня · Классы · Расписание · Задания · Журнал · Аналитика · Co-Pilot · Класс-чат
- Переключение между классами (11Б / 11А / 10А / 10В)
- Модальное окно создания нового задания
- Диалог с AI Co-Pilot для генерации планов / отчётов
- Bar-chart успеваемости с анимацией
- Журнал с цветными оценками

### Админ + Модерация
- Login c выбором роли и проверкой пароля
- Permissions: вкладки скрыты для ролей без доступа
- Модалки для warn / mute / ban / эскалации / тикета
- Все действия пишутся в аудит-лог
- AI Guard со слайдерами порогов
- CyberShield-дашборд событий
- 4 карточки ролей с can/cannot/⚡

---

## 🎨 Дизайн-система (v9 · Linear redesign)

- **Тёмная тема**: `#08090a` основа, accent indigo `#5e6ad2` → violet → pink
- **Сетка `--bg/text/line`**, единая для всех страниц
- **Inter** для текста, **JetBrains Mono** для цифр/тегов
- **Радиусы** 5 / 7 / 9 / 12 / 16 / 20 px
- **Easing** `cubic-bezier(.22, 1, .36, 1)` (Linear-style)
- **Градиент**: `linear-gradient(135deg, #7170ff, #5e6ad2, #a874ce, #fc7eb6)`

---

## 📚 Документация

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — системный дизайн
- [docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md) — как подключать AI
- [docs/ADMIN.md](docs/ADMIN.md) — гайд по админке
- [docs/ROLES.md](docs/ROLES.md) — роли и permissions
- [docs/DEPLOY.md](docs/DEPLOY.md) — деплой на Cloudflare
- [SECURITY.md](SECURITY.md) — модель безопасности и результаты аудита
- [HOW-TO-PUBLISH.md](HOW-TO-PUBLISH.md) — публикация на GitHub с нуля

## 🧩 Дополнительные модули (vanilla JS, без сборки)

- `assets/js/sm-fx.js` — слой визуальных эффектов: анимированный «aurora»-фон,
  scroll-reveal (`.sm-reveal`), 3D-tilt (`.sm-tilt`). Учитывает
  `prefers-reduced-motion`. Подключается одной строкой на любой странице.
- `assets/js/sm-moderation.js` — рабочая консоль модерации в `admin/team.html`:
  действия с проверкой прав по роли, живой audit-log с сохранением, экспорт CSV,
  фильтры.

---

© 2026 SchoolMind · Made in Алматы 🇰🇿
