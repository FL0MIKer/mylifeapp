import { state, notify, DEFAULT_MODELS } from '../state/store.js';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

// Cooldown map: `${keyIdx}::${model}` -> timestamp until which we skip this pair
const cooldowns = new Map();
const invalidModels = new Set();
const ttsCooldowns = new Map();
const invalidTtsModels = new Set();
let preferredTtsModel = null;
let discoveredTtsModels = null;

function pairKey(keyIdx, model) {
  return `${keyIdx}::${model}`;
}

export function clearCooldowns() {
  cooldowns.clear();
  invalidModels.clear();
  ttsCooldowns.clear();
  invalidTtsModels.clear();
  preferredTtsModel = null;
  discoveredTtsModels = null;
}

export function extractJSON(rawText) {
  const cleaned = String(rawText || '').trim();
  // Strip markdown code blocks if present
  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1].trim() : cleaned;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    const aStart = candidate.indexOf('[');
    const aEnd = candidate.lastIndexOf(']');
    if (aStart >= 0 && aEnd > aStart) {
      return JSON.parse(candidate.slice(aStart, aEnd + 1));
    }
    throw new Error('ИИ вернул нестандартный формат ответа');
  }
}

async function geminiFetch({ path, method = 'POST', apiKey, body = null, signal }) {
  const proxy = (state.meta.proxyUrl || '').trim();

  if (proxy) {
    // CORS-simple POST (text/plain) avoids preflight and follows Apps Script 302 redirect cleanly
    const res = await fetch(proxy, {
      method: 'POST',
      cache: 'no-store',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ path, method: method.toLowerCase(), apiKey, body }),
      signal
    });
    const wrapper = await res.json().catch(() => null);
    if (!res.ok || !wrapper || typeof wrapper.status !== 'number') {
      return { ok: false, status: res.status || 502, data: { error: { message: 'Ошибка ответа прокси' } } };
    }
    let parsed = null;
    try {
      parsed = JSON.parse(wrapper.body || 'null');
    } catch {
      parsed = null;
    }
    return {
      ok: wrapper.status >= 200 && wrapper.status < 300,
      status: wrapper.status,
      data: parsed
    };
  }

  const url = `${API_BASE}/${path}?key=${encodeURIComponent(apiKey)}`;
  const opts = { method, cache: 'no-store', signal };
  if (method.toUpperCase() === 'POST') {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(body || {});
  }
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

async function rawGenerate({ apiKey, model, systemInstruction, contents, jsonMode = false, temperature = 0.7, tier = 'deep' }) {
  const path = `models/${encodeURIComponent(model)}:generateContent`;
  const genCfg = {
    temperature,
    ...(jsonMode ? { responseMimeType: 'application/json' } : {})
  };
  // Disable thinking tokens on gemini-3-flash-preview for instant ~2s chat replies (flash-lite rejects thinkingConfig)
  if (tier === 'fast' && /gemini-3-flash/i.test(model)) {
    genCfg.thinkingConfig = { thinkingBudget: 0 };
  }
  const body = {
    contents,
    generationConfig: genCfg
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const hasMedia = Array.isArray(contents) && contents.some((c) => (c.parts || []).some((p) => p?.inlineData));
  const timeoutMs = hasMedia ? 22000 : (tier === 'fast' ? 12000 : 28000);
  let result;
  // Auto-retry once on transient network/mobile socket drop before failing
  for (let netTry = 0; netTry < 2; netTry++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      result = await geminiFetch({ path, method: 'POST', apiKey, body, signal: ctrl.signal });
      clearTimeout(timer);
      break;
    } catch (e) {
      clearTimeout(timer);
      if (e && e.name === 'AbortError') {
        const tErr = new Error('Сервер Gemini не ответил вовремя (таймаут). Попробуй ещё раз.');
        tErr.code = 'TIMEOUT';
        throw tErr;
      }
      if (netTry === 0) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      const netErr = new Error('Нет связи с сервером Gemini. Проверь интернет.');
      netErr.code = 'NETWORK';
      throw netErr;
    }
  }

  const { ok, status, data } = result;
  if (!ok) {
    const msg = data?.error?.message || `HTTP ${status}`;
    const err = new Error(msg);
    err.status = status;
    err.rawMessage = msg;
    throw err;
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
  if (!text) {
    const emptyErr = new Error('Пустой ответ от модели');
    emptyErr.status = 500;
    throw emptyErr;
  }
  return text;
}

function orderModelsForTier(models, tier) {
  if (tier !== 'fast') return models;
  // Fast tier (~2–3.5s replies): gemini-4-helium FIRST (fast + smart 4th-gen),
  // then flash-lite & gemini-3-flash-preview, avoiding slow hydrogen stalls unless needed.
  const rank = (m) => {
    const s = m.toLowerCase();
    if (s.includes('helium')) return 0;
    if (s.includes('3.5-flash-lite') || s.includes('flash-lite')) return 1;
    if (s.includes('3-flash')) return 2;
    if (s.includes('flash') && !s.includes('3.8')) return 3;
    if (s.includes('3.8-flash')) return 4;
    return 5; // hydrogen / pro
  };
  return [...models].sort((a, b) => rank(a) - rank(b));
}

/**
 * Основной вызов Gemini с каскадом моделей и ротацией 3 ключей.
 * tier = 'fast' -> сначала быстрые Flash-модели (чаты, диалоги, быстрые вопросы: 1–3 сек)
 * tier = 'deep' -> сначала models[0] (gemini-4-hydrogen: итоги, диагностика, сборка юнитов)
 */
export async function callGemini({ systemInstruction, contents, jsonMode = false, temperature = 0.7, tier = 'deep' }) {
  // Deduplicate identical keys while preserving original slot indices for runtime status dots
  const seenKeys = new Set();
  const activeKeys = (state.meta.apiKeys || [])
    .map((k, idx) => ({ key: (k || '').trim(), idx }))
    .filter((x) => {
      if (!x.key || seenKeys.has(x.key)) return false;
      seenKeys.add(x.key);
      return true;
    });

  if (activeKeys.length === 0) {
    throw new Error('Добавь хотя бы один Gemini API ключ в Настройках');
  }

  const baseModels = (state.meta.models && state.meta.models.length ? state.meta.models : DEFAULT_MODELS)
    .map((m) => m.trim())
    .filter(Boolean);
  const models = orderModelsForTier(baseModels, tier);

  const now = Date.now();
  let lastError = null;
  let attempts = 0;

  // Two passes: pass 0 respects cooldowns, pass 1 retries cooled-down pairs if everything was skipped
  for (let pass = 0; pass < 2; pass++) {
    for (const model of models) {
      if (invalidModels.has(model)) continue;

      for (const { key, idx } of activeKeys) {
        const pk = pairKey(idx, model);
        const until = cooldowns.get(pk) || 0;
        if (pass === 0 && until > now) continue;

        attempts++;
        try {
          const text = await rawGenerate({
            apiKey: key,
            model,
            systemInstruction,
            contents,
            jsonMode,
            temperature,
            tier
          });

          // Mark success
          cooldowns.delete(pk);
          state.runtimeAI.activeKeyIdx = idx;
          state.runtimeAI.activeModel = model;
          state.runtimeAI.keyStates[idx] = 'ok';

          return {
            text,
            json: jsonMode ? extractJSON(text) : null,
            model,
            keyIdx: idx
          };
        } catch (err) {
          lastError = err;

          if (err.code === 'NETWORK') {
            throw err;
          }
          if (err.code === 'TIMEOUT') {
            // Cool down stalled pair for 3 min so subsequent messages immediately hit the fast ~2s model
            cooldowns.set(pk, Date.now() + 3 * 60 * 1000);
            continue;
          }

          const lowMsg = (err.rawMessage || err.message || '').toLowerCase();

          // Geo-block check (Free tier API is blocked in Russia AND EU/EEA/UK — needs US/SG/JP/CA)
          if ((err.status === 400 || err.status === 403) && (lowMsg.includes('location') || lowMsg.includes('region') || lowMsg.includes('country'))) {
            throw new Error('Google AI API не работает в этой стране VPN (в т.ч. в ЕС). Выбери США, Канаду, Японию или Сингапур.');
          }

          // Free tier disabled on this specific project/key -> mark error and try NEXT key!
          if (err.status === 403 && lowMsg.includes('free tier')) {
            state.runtimeAI.keyStates[idx] = 'error';
            err.message = `На Ключе ${idx + 1} отключён бесплатный лимит API (или VPN в ЕС — нужен США/Япония/Сингапур).`;
            if (state.view === 'settings') notify();
            continue;
          }

          // Rate limit / Quota exhausted -> rotate to next key on SAME model first!
          if (err.status === 429 || lowMsg.includes('quota') || lowMsg.includes('rate limit') || lowMsg.includes('resource_exhausted')) {
            const waitMs = lowMsg.includes('day') || lowMsg.includes('daily') ? 15 * 60 * 1000 : 65 * 1000;
            cooldowns.set(pk, Date.now() + waitMs);
            state.runtimeAI.keyStates[idx] = 'limit';
            if (state.view === 'settings') notify();
            continue;
          }

          // Model not found / not supported on free tier -> skip model across all keys
          if (err.status === 404 || (err.status === 400 && (lowMsg.includes('not found') || lowMsg.includes('not supported')))) {
            invalidModels.add(model);
            break;
          }

          // Invalid API key -> mark key error and try next key
          if (err.status === 400 && lowMsg.includes('api key')) {
            state.runtimeAI.keyStates[idx] = 'error';
            if (state.view === 'settings') notify();
            continue;
          }
          if (err.status === 401 || err.status === 403) {
            state.runtimeAI.keyStates[idx] = 'error';
            if (state.view === 'settings') notify();
            continue;
          }

          // Transient 5xx -> try next key / model
          continue;
        }
      }
    }

    if (attempts > 0) break;
  }

  if (lastError) {
    const low = (lastError.rawMessage || lastError.message || '').toLowerCase();
    if (lastError.status === 429 || low.includes('quota') || low.includes('resource_exhausted')) {
      throw new Error('Лимит исчерпан на всех ключах и моделях. Попробуй позже или добавь ключ.');
    }
    throw new Error(lastError.message || 'Ошибка обращения к Gemini API');
  }
  throw new Error('Не удалось связаться с Gemini API');
}

const DEFAULT_TTS_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-2.5-flash-preview-tts'
];

async function discoverTtsModels(apiKey) {
  try {
    const res = await geminiFetch({ path: 'models', method: 'GET', apiKey });
    if (!res.ok) return [];
    const found = (res.data?.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => (m.name || '').replace(/^models\//, ''))
      .filter((name) => /tts/i.test(name));
    discoveredTtsModels = found;
    return found;
  } catch {
    return [];
  }
}

/**
 * Озвучка текста через нейросетевой Gemini TTS (естественная речь через прокси/ключи пользователя).
 */
export async function synthesizeSpeech({ text, voiceName = 'Puck' } = {}) {
  const clean = String(text || '').trim();
  if (!clean) throw new Error('EMPTY_TEXT');

  const seenKeys = new Set();
  const activeKeys = (state.meta.apiKeys || [])
    .map((k, idx) => ({ key: (k || '').trim(), idx }))
    .filter((x) => {
      if (!x.key || seenKeys.has(x.key)) return false;
      seenKeys.add(x.key);
      return true;
    });

  if (activeKeys.length === 0) {
    throw new Error('NO_API_KEY');
  }

  const baseTts = discoveredTtsModels?.length
    ? [...new Set([...DEFAULT_TTS_MODELS, ...discoveredTtsModels])]
    : [...DEFAULT_TTS_MODELS];
  const orderedModels = preferredTtsModel && !invalidTtsModels.has(preferredTtsModel)
    ? [preferredTtsModel, ...baseTts.filter((m) => m !== preferredTtsModel)]
    : baseTts;

  const body = {
    contents: [
      {
        parts: [
          {
            text: clean
          }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voiceName || 'Puck'
          }
        }
      }
    }
  };

  let lastError = null;

  const tryModelsList = async (modelsToTry) => {
    const now = Date.now();
    let attempts = 0;

    for (let pass = 0; pass < 2; pass++) {
      for (const model of modelsToTry) {
        if (invalidTtsModels.has(model)) continue;

        for (const { key, idx } of activeKeys) {
          const pk = pairKey(idx, model);
          const until = ttsCooldowns.get(pk) || 0;
          if (pass === 0 && until > now) continue;

          attempts++;
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 15000);
          try {
            const res = await geminiFetch({
              path: `models/${encodeURIComponent(model)}:generateContent`,
              method: 'POST',
              apiKey: key,
              body,
              signal: ctrl.signal
            });
            clearTimeout(timer);

            if (!res.ok) {
              const msg = res.data?.error?.message || `HTTP ${res.status}`;
              const err = new Error(msg);
              err.status = res.status;
              err.rawMessage = msg;
              throw err;
            }

            const parts = res.data?.candidates?.[0]?.content?.parts || [];
            const audioPart = parts.find((p) => p?.inlineData?.data);
            if (!audioPart) {
              throw new Error('Аудио-поток не получен');
            }

            ttsCooldowns.delete(pk);
            preferredTtsModel = model;
            return {
              data: audioPart.inlineData.data,
              mimeType: audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000',
              model
            };
          } catch (err) {
            clearTimeout(timer);
            lastError = err;
            const status = err?.status || 0;
            const lowMsg = (err?.rawMessage || err?.message || '').toLowerCase();

            if (status === 404 || (status === 400 && (lowMsg.includes('not found') || lowMsg.includes('not supported') || lowMsg.includes('modality')))) {
              invalidTtsModels.add(model);
              break;
            }
            if (status === 429 || lowMsg.includes('quota') || lowMsg.includes('rate limit') || lowMsg.includes('resource_exhausted')) {
              ttsCooldowns.set(pk, Date.now() + 65000);
              continue;
            }
            if (status === 401 || status === 403) {
              ttsCooldowns.set(pk, Date.now() + 120000);
              continue;
            }
            if (status === 400 && lowMsg.includes('api key')) {
              ttsCooldowns.set(pk, Date.now() + 120000);
              continue;
            }
            ttsCooldowns.set(pk, Date.now() + 15000);
          }
        }
      }
      if (attempts > 0) break;
    }
    return null;
  };

  const firstHit = await tryModelsList(orderedModels);
  if (firstHit) return firstHit;

  if (discoveredTtsModels === null) {
    const found = await discoverTtsModels(activeKeys[0].key);
    const freshModels = found.filter((m) => !orderedModels.includes(m) && !invalidTtsModels.has(m));
    if (freshModels.length > 0) {
      const secondHit = await tryModelsList(freshModels);
      if (secondHit) return secondHit;
    }
  }

  throw lastError || new Error('TTS_FAILED');
}

export async function testApiKey(apiKey, { checkGenerate = true } = {}) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Ключ пустой');
  let res;
  try {
    res = await geminiFetch({ path: 'models', method: 'GET', apiKey: key });
  } catch {
    throw new Error('Нет сети');
  }
  const { ok, status, data } = res;
  if (!ok) {
    const msg = data?.error?.message || `HTTP ${status}`;
    const low = msg.toLowerCase();
    if (low.includes('location') || low.includes('region') || low.includes('country')) {
      throw new Error('Эта страна VPN не подходит для API — включи прокси в Настройках или VPN США');
    }
    if (low.includes('free tier')) {
      throw new Error('На этом аккаунте отключён Free Tier (нужен другой аккаунт/проект)');
    }
    if (low.includes('api key')) throw new Error('Неверный ключ');
    throw new Error(msg);
  }
  const models = (data?.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => (m.name || '').replace(/^models\//, ''))
    .filter((name) => name.startsWith('gemini-'));

  // Verify real generateContent access so 403 "free tier not available" keys are caught immediately
  if (checkGenerate) {
    const probeModel = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen', 'gemini-3.8-flash'].find((m) => models.includes(m))
      || models[0]
      || 'gemini-3.5-flash-lite';
    const genRes = await geminiFetch({
      path: `models/${encodeURIComponent(probeModel)}:generateContent`,
      method: 'POST',
      apiKey: key,
      body: {
        contents: [{ role: 'user', parts: [{ text: 'OK' }] }],
        generationConfig: { maxOutputTokens: 16, temperature: 0 }
      }
    }).catch(() => null);

    if (genRes && !genRes.ok && genRes.status !== 429 && genRes.status !== 503) {
      const gMsg = genRes.data?.error?.message || `HTTP ${genRes.status}`;
      const gLow = gMsg.toLowerCase();
      if (gLow.includes('free tier')) {
        throw new Error('На этом проекте отключён Free Tier (403) — нужен другой Google-аккаунт');
      }
      if (gLow.includes('location') || gLow.includes('region') || gLow.includes('country')) {
        throw new Error('Ошибка локации API — проверь прокси в Настройках');
      }
      throw new Error(gMsg);
    }
  }

  return { ok: true, models };
}
