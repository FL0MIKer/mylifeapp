import { state } from '../state/store.js';
import { synthesizeSpeech } from './gemini.js';

export const TTS_VOICES = [
  { id: 'Puck', label: 'Puck', desc: 'Живой · муж.' },
  { id: 'Kore', label: 'Kore', desc: 'Чёткий · жен.' },
  { id: 'Charon', label: 'Charon', desc: 'Спокойный · муж.' },
  { id: 'Aoede', label: 'Aoede', desc: 'Мягкий · жен.' }
];

const MAX_CACHE_SIZE = 80;
const audioCache = new Map();

let audioCtx = null;
let currentSource = null;
let currentEl = null;
let currentJobId = 0;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctor();
  }
  return audioCtx;
}

/**
 * Вызывается синхронно внутри обработчика клика, чтобы мобильный браузер
 * разрешил воспроизведение звука после асинхронного fetch.
 */
function unlockAudioContext() {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

function clearSpeakingEl() {
  if (currentEl) {
    currentEl.classList.remove('is-speaking');
    currentEl = null;
  }
}

export function stopSpeaking() {
  currentJobId += 1;
  clearSpeakingEl();
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
    } catch {
      // already stopped
    }
    currentSource = null;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore speechSynthesis restrictions
  }
}

function base64ToUint8Array(base64) {
  const bin = atob(base64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function decodeToAudioBuffer(ctx, base64, mimeType) {
  const bytes = base64ToUint8Array(base64);
  if (/pcm|l16/i.test(mimeType || '')) {
    const rateMatch = String(mimeType).match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const sampleCount = Math.floor(bytes.byteLength / 2);
    const audioBuf = ctx.createBuffer(1, sampleCount, sampleRate);
    const channel = audioBuf.getChannelData(0);
    const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = view.getInt16(i * 2, true) / 32768;
    }
    return audioBuf;
  }
  return ctx.decodeAudioData(bytes.buffer.slice(0));
}

function playAudioBuffer(ctx, buffer, jobId) {
  if (!ctx || !buffer || jobId !== currentJobId) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  currentSource = src;
  src.onended = () => {
    if (currentSource === src) currentSource = null;
    if (jobId === currentJobId) clearSpeakingEl();
  };
  src.start(0);
}

function scoreWebVoice(v) {
  const name = (v.name || '').toLowerCase();
  const lang = (v.lang || '').toLowerCase();
  let score = 0;
  if (/^en[-_]us/.test(lang)) score += 30;
  else if (/^en[-_]gb/.test(lang)) score += 22;
  else if (/^en/.test(lang)) score += 10;
  else return -100;

  if (name.includes('natural') || name.includes('online')) score += 45;
  if (name.includes('google us english')) score += 40;
  if (name.includes('google')) score += 25;
  if (/(samantha|jenny|aria|guy|andrew|ava|emma|allison|alex|daniel)/.test(name)) score += 20;
  if (!v.localService) score += 10;
  if (name.includes('espeak') || name.includes('festival')) score -= 40;
  return score;
}

function speakWebSpeechFallback(clean, jobId, errorMsg = null) {
  if (jobId !== currentJobId) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    clearSpeakingEl();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'en-US';
    u.rate = 0.94;
    const voices = (window.speechSynthesis.getVoices?.() || []).filter((v) => /^en/i.test(v.lang));
    voices.sort((a, b) => scoreWebVoice(b) - scoreWebVoice(a));
    const pick = voices[0] || null;
    if (pick) u.voice = pick;
    u.onend = () => {
      if (jobId === currentJobId) clearSpeakingEl();
    };
    u.onerror = () => {
      if (jobId === currentJobId) clearSpeakingEl();
    };
    window.__lastTtsInfo = {
      source: 'webspeech',
      voice: pick?.name || 'default',
      error: errorMsg,
      text: clean
    };
    window.speechSynthesis.speak(u);
  } catch {
    if (jobId === currentJobId) clearSpeakingEl();
  }
}

export async function speakEnglish(text, { el = null, voice = null } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return;

  // Toggle stop if user taps the currently playing speaker icon again
  if (el && currentEl === el && (currentSource || currentEl.classList.contains('is-speaking'))) {
    stopSpeaking();
    return;
  }

  stopSpeaking();
  const jobId = currentJobId;
  if (el) {
    currentEl = el;
    el.classList.add('is-speaking');
  }

  const ctx = unlockAudioContext();
  const voiceName = voice || state.meta.ttsVoice || 'Puck';
  const cacheKey = `${voiceName}::${clean.toLowerCase()}`;

  if (ctx && audioCache.has(cacheKey)) {
    const cachedBuf = audioCache.get(cacheKey);
    // Refresh LRU order
    audioCache.delete(cacheKey);
    audioCache.set(cacheKey, cachedBuf);
    window.__lastTtsInfo = {
      source: 'cache',
      model: 'cache',
      voice: voiceName,
      duration: cachedBuf.duration,
      text: clean
    };
    playAudioBuffer(ctx, cachedBuf, jobId);
    return;
  }

  const hasKey = (state.meta.apiKeys || []).some((k) => (k || '').trim().length > 0);
  if (!ctx || !hasKey) {
    speakWebSpeechFallback(clean, jobId, hasKey ? 'NO_AUDIO_CTX' : 'NO_API_KEY');
    return;
  }

  try {
    const res = await synthesizeSpeech({ text: clean, voiceName });
    if (jobId !== currentJobId) return;
    const buf = await decodeToAudioBuffer(ctx, res.data, res.mimeType);
    if (jobId !== currentJobId) return;

    if (audioCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey !== undefined) audioCache.delete(oldestKey);
    }
    audioCache.set(cacheKey, buf);

    window.__lastTtsInfo = {
      source: 'gemini',
      model: res.model,
      voice: voiceName,
      duration: buf.duration,
      text: clean
    };
    playAudioBuffer(ctx, buf, jobId);
  } catch (err) {
    if (jobId !== currentJobId) return;
    speakWebSpeechFallback(clean, jobId, err?.message || 'TTS_FAILED');
  }
}
