/**
 * SchoolMind AI Proxy · Cloudflare Worker
 * ─────────────────────────────────────────
 * Прячет OpenRouter API-ключ от браузера и проксирует запросы
 * к OpenRouter (Claude 3.5 Sonnet).
 *
 * Перед deploy:
 *   npx wrangler secret put OPENROUTER_KEY
 * Затем:
 *   npx wrangler deploy
 *
 * ─────────────────────────────────────────
 * SECURITY NOTES (аудит 2026-06):
 *  • model теперь ограничен белым списком ALLOWED_MODELS — нельзя
 *    подставить произвольную (дорогую) модель на ваш ключ.
 *  • Тело запроса ограничено по размеру (MAX_BODY_BYTES) и валидируется:
 *    role из белого списка, content — строка с лимитом длины.
 *  • Детали upstream-ошибок больше не отдаются клиенту (логируются).
 *  • Origin-проверка останавливает только браузерный abuse с чужих
 *    сайтов; это НЕ аутентификация (Origin легко подделать вне браузера).
 *    Реальная защита ключа — то, что он живёт на сервере. Для строгой
 *    защиты добавьте Cloudflare Turnstile или общий токен (см. README).
 *  • Rate-limit — in-memory на 1 isolate, сбрасывается при рестарте и
 *    не общий между isolate'ами. Для production используйте KV/Durable
 *    Objects (см. docs/DEPLOY.md).
 */

// ═══ конфиг ═══
const ALLOWED_ORIGINS = [
  'https://schoolmind.kz',
  'http://localhost:8000',
  'http://localhost:3000',
  'http://localhost:8123',
  'http://127.0.0.1:8000',
  'http://127.0.0.1:8123',
];

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/[a-z0-9-]+\.github\.io$/i,        // любой github.io субдомен
  /^https:\/\/[a-z0-9-]+\.pages\.dev$/i,        // Cloudflare Pages preview
];

// Белый список моделей — клиент НЕ может вызвать другую модель.
const ALLOWED_MODELS = [
  'anthropic/claude-3.5-sonnet',
  'anthropic/claude-3-haiku',
  'openai/gpt-4o-mini',
];
const DEFAULT_MODEL = 'anthropic/claude-3.5-sonnet';

const ALLOWED_ROLES = ['system', 'user', 'assistant'];

// Лимиты (защита от abuse и неконтролируемых расходов).
const MAX_BODY_BYTES = 64 * 1024;     // 64 KB на весь запрос
const MAX_MESSAGES = 20;              // последних сообщений
const MAX_MSG_CHARS = 8000;           // на одно сообщение
const MAX_TOTAL_CHARS = 24000;        // суммарно по всем сообщениям
const MAX_TOKENS_CAP = 2000;

// Rate limit (in-memory, на 1 isolate).
const RATE_LIMIT_WINDOW_MS = 60_000;  // 1 минута
const RATE_LIMIT_MAX = 30;            // 30 запросов/мин с одного IP
const rateMap = new Map();
const RATE_MAP_MAX_KEYS = 10_000;     // защита от роста памяти

function isOriginAllowed(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  return ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin));
}

function corsHeaders(origin) {
  // Эхо-ответ только для разрешённых origin; иначе — null (без CORS).
  const allowed = isOriginAllowed(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
}

function checkRateLimit(ip) {
  const now = Date.now();
  // Периодическая чистка, чтобы Map не рос бесконечно.
  if (rateMap.size > RATE_MAP_MAX_KEYS) {
    for (const [k, v] of rateMap) { if (now > v.reset) rateMap.delete(k); }
  }
  const entry = rateMap.get(ip) || { count: 0, reset: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + RATE_LIMIT_WINDOW_MS;
  }
  entry.count += 1;
  rateMap.set(ip, entry);
  return entry.count <= RATE_LIMIT_MAX;
}

function jsonResponse(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
  });
}

/** Валидирует и нормализует messages[]. Возвращает {ok, messages|error}. */
function sanitizeMessages(input) {
  if (!Array.isArray(input)) return { ok: false, error: 'messages[] is required' };
  const cleaned = [];
  let total = 0;
  for (const m of input.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') continue;
    const role = ALLOWED_ROLES.includes(m.role) ? m.role : 'user';
    if (typeof m.content !== 'string') continue;       // отбрасываем не-строки
    let content = m.content.slice(0, MAX_MSG_CHARS);
    if (!content.trim()) continue;
    total += content.length;
    if (total > MAX_TOTAL_CHARS) break;
    cleaned.push({ role, content });
  }
  if (cleaned.length === 0) return { ok: false, error: 'messages[] is empty or invalid' };
  return { ok: true, messages: cleaned };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';

    // ─── CORS preflight ───
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    // ─── только POST ───
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, origin);
    }

    // ─── проверка origin ───
    if (!isOriginAllowed(origin)) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, origin);
    }

    // ─── rate limit ───
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!checkRateLimit(ip)) {
      return jsonResponse({ error: 'Too many requests. Try again later.' }, 429, origin);
    }

    // ─── проверка ключа ───
    if (!env.OPENROUTER_KEY) {
      return jsonResponse({ error: 'Server misconfigured' }, 500, origin);
    }

    // ─── лимит размера тела (по заголовку, до парсинга) ───
    const declaredLen = Number(request.headers.get('Content-Length') || 0);
    if (declaredLen && declaredLen > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Payload too large' }, 413, origin);
    }

    // ─── чтение тела (с жёстким лимитом размера) ───
    let raw;
    try {
      raw = await request.text();
    } catch {
      return jsonResponse({ error: 'Invalid request body' }, 400, origin);
    }
    if (raw.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Payload too large' }, 413, origin);
    }

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return jsonResponse({ error: 'Invalid JSON' }, 400, origin);
    }
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Invalid JSON' }, 400, origin);
    }

    // ─── валидация сообщений ───
    const result = sanitizeMessages(body.messages);
    if (!result.ok) {
      return jsonResponse({ error: result.error }, 400, origin);
    }

    // ─── безопасные дефолты + жёсткие лимиты ───
    const model = ALLOWED_MODELS.includes(body.model) ? body.model : DEFAULT_MODEL;
    const safePayload = {
      model,
      messages: result.messages,
      max_tokens: Math.min(Math.max(1, Number(body.max_tokens) || 700), MAX_TOKENS_CAP),
      temperature: typeof body.temperature === 'number'
        ? Math.max(0, Math.min(1, body.temperature))
        : 0.7,
      stream: false,
    };

    // ─── проксирование на OpenRouter ───
    try {
      const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.OPENROUTER_KEY}`,
          'HTTP-Referer': 'https://schoolmind.kz',
          'X-Title': 'SchoolMind',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(safePayload),
      });

      const text = await upstream.text();
      return new Response(text, {
        status: upstream.status,
        headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
      });
    } catch (err) {
      // Не раскрываем детали наружу — только в лог Worker'а.
      console.error('Upstream error:', err && (err.stack || err.message || err));
      return jsonResponse({ error: 'Upstream error' }, 502, origin);
    }
  },
};
