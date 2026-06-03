# 🚀 Как опубликовать SchoolMind на GitHub (с нуля)

Проект уже подготовлен: создан локальный git-репозиторий и сделаны коммиты.
Осталось завести аккаунт и «выложить» (push) репозиторий. Ниже — два пути.
**Путь A (через приложение GitHub Desktop) — самый простой, без командной строки.**

> 💡 **Важное про Google Drive.** Именно из-за Google Drive раньше был «белый
> экран»: при скачивании он переименовывал файлы (`index.html` → `index (1).html`)
> и упирался в лимит длины пути Windows, поэтому ссылки внутри сайта ломались.
> **GitHub это решает навсегда** — `git clone` восстанавливает проект точь-в-точь
> на любом компьютере. После публикации переноси код только через GitHub, не через Drive.

---

## Шаг 1. Создать аккаунт GitHub (2 минуты)

1. Открой <https://github.com/signup>
2. Введи **email**, придумай **пароль** и **имя пользователя** (например `aibek-schoolmind`).
3. Подтверди email (придёт письмо с кодом).

Аккаунт бесплатный, приватные репозитории — тоже бесплатно.

---

## Путь A — GitHub Desktop (рекомендую, мышкой) 🖱️

### Шаг 2A. Установить GitHub Desktop
1. Скачай с <https://desktop.github.com/> и установи.
2. Запусти, нажми **Sign in to GitHub.com** и войди в свой аккаунт.
   (Авторизация пройдёт сама — **пароль вводишь только ты, в окне GitHub**.)

### Шаг 3A. Добавить наш проект
1. Меню **File → Add local repository…**
2. Укажи папку:
   `C:\Users\SenetUser\Downloads\schoolmind-platform`
3. GitHub Desktop увидит готовый репозиторий и все коммиты.

### Шаг 4A. Опубликовать
1. Нажми кнопку **Publish repository** (вверху справа).
2. Имя оставь `schoolmind-platform`, при желании сними галочку
   **Keep this code private**, если хочешь сделать проект открытым.
3. Нажми **Publish repository**. Готово! 🎉

Ссылка на проект появится в твоём профиле:
`https://github.com/ТВОЙ-ЛОГИН/schoolmind-platform`

---

## Путь B — командная строка (если любишь терминал) ⌨️

1. На сайте создай **пустой** репозиторий: <https://github.com/new>
   - Name: `schoolmind-platform`
   - **Не** добавляй README/`.gitignore`/лицензию (они у нас уже есть).
   - Нажми **Create repository**.
2. Открой PowerShell в папке проекта и выполни (подставь свой логин):

```powershell
cd "C:\Users\SenetUser\Downloads\schoolmind-platform"
git remote add origin https://github.com/ТВОЙ-ЛОГИН/schoolmind-platform.git
git push -u origin main
```

3. При первом `push` Git попросит войти в GitHub — откроется окно браузера,
   **логин и пароль вводишь сам**. После этого код загрузится.

> Если попросит логин/пароль прямо в терминале — вместо пароля нужен
> **Personal Access Token** (Settings → Developer settings → Tokens). Поэтому
> для новичка **Путь A проще**.

---

## Шаг 5. Включить бесплатный хостинг (GitHub Pages) — по желанию

Чтобы сайт открывался по ссылке в интернете:

1. В репозитории на GitHub: **Settings → Pages**.
2. **Source: Deploy from a branch**, ветка **main**, папка **/(root)**, **Save**.
3. Через минуту сайт будет доступен по адресу
   `https://ТВОЙ-ЛОГИН.github.io/schoolmind-platform/`

   (AI-прокси `worker/` уже разрешает домены `*.github.io` — см. `worker/src/index.js`.)

---

## Что дальше менять и снова публиковать

После любых правок (Путь A): в GitHub Desktop пишешь короткое описание внизу
слева → **Commit to main** → **Push origin**. Всё.

Командная строка:
```powershell
git add -A
git commit -m "что изменил"
git push
```

---

### ⚠️ Перед публикацией проверь (безопасность)
- Не клади API-ключи в код. `OPENROUTER_KEY` ставится командой
  `npx wrangler secret put OPENROUTER_KEY`, а не в файлах. Подробности — `SECURITY.md`.
- Файлы `.env*` уже игнорируются (`.gitignore`).
