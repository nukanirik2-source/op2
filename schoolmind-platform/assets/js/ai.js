/* ════════════════════════════════════════════════════════════
   SchoolMind AI · client module
   ────────────────────────────────────────────────────────────
   Подключает все HTML-файлы платформы к Claude 3.5 Sonnet
   через свой Cloudflare Worker (ключ OpenRouter спрятан на бэке).

   Использование:
     await window.SCHOOLMIND_AI.chat({
       messages: [{ role: 'user', content: 'Объясни интеграл' }],
       system: '...опционально кастомный промпт...',
       max_tokens: 700
     });

   Возвращает: { choices: [{ message: { content } }], ... }
   или { error: '...' } при ошибке.
   ════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ⚠️ ЗАМЕНИ этот URL на свой после деплоя Worker'а
  // (npx wrangler deploy → выдаст https://schoolmind-ai-proxy.<account>.workers.dev)
  const PROXY_URL = 'https://schoolmind-ai-proxy.YOUR-ACCOUNT.workers.dev';

  const STUDENT_PROMPT = `Ты — AI-наставник платформы SchoolMind.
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
- Если ученик повторяет ту же ошибку — скажи об этом прямо`;

  const TEACHER_PROMPT = `Ты — AI-помощник учителя на платформе SchoolMind.
Ты не наставник для ученика, а коллега для педагога.

=== РОЛЬ ===
- Помогаешь учителю в подготовке уроков, тестов, разборов
- Анализируешь ошибки класса и предлагаешь стратегию
- Генерируешь учебные материалы (задачи, тесты, объяснения)
- Пишешь сообщения родителям/администрации

=== СТИЛЬ ===
- Профессиональный, без снисхождения
- Кратко и по делу — у учителя нет времени читать длинные тексты
- Структурированные ответы (списки, заголовки)
- Казахстанский контекст (МОН РК, ЕНТ, программы)

=== ФОРМАТ ===
- Без эмодзи в основном тексте (можно в заголовках)
- **Жирным** — ключевые термины и выводы
- Списки — для шагов и пунктов плана

=== ВАЖНО ===
- Если просят "тест" — генерируй задачи с вариантами ответов и решением
- Если просят "план урока" — даёшь структуру: цель → этапы → активности → проверка
- Если анализируешь класс — указывай **конкретных учеников** и **конкретные пробелы**
- Максимум 400 слов
- Можешь предлагать инструменты SchoolMind (mock-тесты, отчёты родителям, авто-планы)`;

  window.SCHOOLMIND_AI = {
    apiUrl: PROXY_URL,
    model: 'anthropic/claude-3.5-sonnet',
    studentPrompt: STUDENT_PROMPT,
    teacherPrompt: TEACHER_PROMPT,

    // Авто-определение роли по URL
    get systemPrompt() {
      const path = (location.pathname || '').toLowerCase();
      if (path.includes('teacher')) return this.teacherPrompt;
      return this.studentPrompt;
    },

    /**
     * Отправить запрос в AI.
     * @param {Object} opts
     * @param {Array<{role:string,content:string}>} opts.messages
     * @param {string} [opts.system]
     * @param {number} [opts.max_tokens]
     * @param {number} [opts.temperature]
     * @returns {Promise<Object>} ответ OpenRouter (формат OpenAI)
     */
    async chat(opts = {}) {
      const messages = opts.messages || [];
      const system = opts.system || this.systemPrompt;
      const max_tokens = opts.max_tokens || 700;
      const temperature = typeof opts.temperature === 'number' ? opts.temperature : 0.7;

      try {
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: this.model,
            messages: [{ role: 'system', content: system }, ...messages],
            max_tokens,
            temperature,
          }),
        });

        if (!response.ok) {
          const text = await response.text();
          console.error('[SchoolMind AI] API error', response.status, text);
          return {
            error: `API error ${response.status}`,
            detail: text,
            _fallback: this._fallbackResponse(messages),
          };
        }

        return await response.json();
      } catch (err) {
        console.error('[SchoolMind AI] Network error:', err);
        return {
          error: String(err?.message || err),
          _fallback: this._fallbackResponse(messages),
        };
      }
    },

    /** Извлечь текст ответа (удобный шорткат). */
    text(response) {
      if (!response) return '';
      if (response.error && response._fallback) return response._fallback;
      return response?.choices?.[0]?.message?.content || '';
    },

    /** Fallback при недоступности API (демо-ответы). */
    _fallbackResponse(messages) {
      const last = messages[messages.length - 1]?.content?.toLowerCase() || '';
      if (last.includes('интеграл'))
        return '📌 **Интеграл** — это операция, обратная производной.\n\n📖 Если производная говорит «как быстро меняется», то интеграл — «сколько накопилось».\n\n💡 Простой пример: скорость → пройденный путь.\n\n🧠 Найди ∫2x dx';
      if (last.includes('уравнен'))
        return '📌 Решаем по теореме Виета или дискриминанту.\n\n📖 Для x² + bx + c = 0:\n• Сумма корней = -b\n• Произведение = c\n\n💡 Подставь свои числа.';
      if (last.includes('тест') || last.includes('план'))
        return '⚠ Прокси временно недоступен. Попробуй ещё раз через минуту — или используй кнопки быстрых действий справа.';
      return 'Связь с AI временно прервана. Открой консоль (F12) для подробностей. Резервный режим активен.';
    },
  };

  // Сообщение об инициализации
  if (PROXY_URL.includes('YOUR-ACCOUNT')) {
    console.warn(
      '⚠️ [SchoolMind AI] PROXY_URL не настроен!\n' +
      'Открой assets/ai.js и замени YOUR-ACCOUNT на свой Cloudflare account.\n' +
      'Подробности: docs/DEPLOY.md'
    );
  } else {
    console.log('🧠 SchoolMind AI · Connected via Cloudflare Worker proxy');
  }
})();
