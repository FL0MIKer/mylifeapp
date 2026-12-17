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

// Valid 44-byte silent WAV URI used synchronously inside tap gesture to unlock mobile <audio>
const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

let audioEl = null;
let audioUnlocked = false;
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

function getAudioElement() {
  if (typeof Audio === 'undefined') return null;
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.playsInline = true;
    audioEl.preload = 'auto';
  }
  return audioEl;
}

/**
 * Синхронно разблокирует мобильный <audio> и Web Audio внутри тапа пользователя,
 * чтобы воспроизведение работало даже после асинхронного fetch.
 */
export function unlockPlayback() {
  try {
    const el = getAudioElement();
    if (el && !audioUnlocked) {
      el.muted = true;
      el.src = SILENT_WAV_DATA_URI;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audioUnlocked = true;
          el.pause();
          el.muted = false;
        }).catch(() => {
          el.muted = false;
        });
      } else {
        audioUnlocked = true;
        el.muted = false;
      }
    }
  } catch {
    // ignore HTMLAudio unlock issues
  }
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // ignore AudioContext issues
  }
}

function setTtsStatus(next) {
  state.runtimeAI.ttsStatus = next;
  if (typeof document === 'undefined') return;
  const row = document.getElementById('ttsStatusLine');
  if (!row) return;
  const dot = row.querySelector('.dot');
  const txt = row.querySelector('span:last-child');
  if (dot) {
    dot.className = `dot ${next.state === 'ok' ? 'dot-ok' : next.state === 'fallback' ? 'dot-warn' : 'dot-off'}`;
  }
  if (txt) {
    txt.textContent = next.state === 'ok'
      ? `Gemini · ${next.model}`
      : next.state === 'fallback'
        ? `Голос устройства${next.detail ? ` · ${next.detail}` : ''}`
        : 'Gemini Neural TTS';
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
  if (audioEl) {
    try {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.pause();
      audioEl.currentTime = 0;
    } catch {
      // already stopped
    }
  }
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

function writeAscii(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function pcmToWavBytes(pcmBytes, sampleRate = 24000, numChannels = 1) {
  const dataLen = pcmBytes.byteLength;
  const wav = new Uint8Array(44 + dataLen);
  const view = new DataView(wav.buffer);
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM subchunk size
  view.setUint16(20, 1, true); // linear PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataLen, true);
  wav.set(pcmBytes, 44);
  return wav;
}

function buildAudioAsset(base64, mimeType, model) {
  const bytes = base64ToUint8Array(base64);
  if (/pcm|l16/i.test(mimeType || '')) {
    const rateMatch = String(mimeType).match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const duration = (bytes.byteLength / 2) / sampleRate;
    const wavBytes = pcmToWavBytes(bytes, sampleRate, 1);
    const blob = new Blob([wavBytes], { type: 'audio/wav' });
    return { url: URL.createObjectURL(blob), bytes, mimeType, duration, model };
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return { url: URL.createObjectURL(blob), bytes, mimeType, duration: 0, model };
}

async function decodeBytesToAudioBuffer(ctx, bytes, mimeType) {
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

async function playAsset(asset, jobId) {
  if (jobId !== currentJobId) return false;
  const el = getAudioElement();
  if (el) {
    try {
      el.onended = () => {
        if (jobId === currentJobId) clearSpeakingEl();
      };
      el.onerror = () => {
        if (jobId === currentJobId) clearSpeakingEl();
      };
      el.muted = false;
      el.src = asset.url;
      await el.play();
      if (jobId !== currentJobId) {
        el.pause();
        return false;
      }
      return true;
    } catch {
      el.onended = null;
      el.onerror = null;
    }
  }

  // Fallback to Web Audio API with awaited resume()
  const ctx = getAudioContext();
  if (!ctx || jobId !== currentJobId) return false;
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  const buffer = await decodeBytesToAudioBuffer(ctx, asset.bytes, asset.mimeType);
  if (jobId !== currentJobId) return false;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  currentSource = src;
  src.onended = () => {
    if (currentSource === src) currentSource = null;
    if (jobId === currentJobId) clearSpeakingEl();
  };
  src.start(0);
  return true;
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
  setTtsStatus({ state: 'fallback', model: '', detail: String(errorMsg || '').slice(0, 64) });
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
  const isPlaying = Boolean(currentSource || (audioEl && !audioEl.paused && !audioEl.ended));
  if (el && currentEl === el && (isPlaying || currentEl.classList.contains('is-speaking'))) {
    stopSpeaking();
    return;
  }

  stopSpeaking();
  const jobId = currentJobId;
  if (el) {
    currentEl = el;
    el.classList.add('is-speaking');
  }

  unlockPlayback();
  const voiceName = voice || state.meta.ttsVoice || 'Puck';
  const cacheKey = `${voiceName}::${clean.toLowerCase()}`;

  if (audioCache.has(cacheKey)) {
    const cached = audioCache.get(cacheKey);
    audioCache.delete(cacheKey);
    audioCache.set(cacheKey, cached);
    try {
      const ok = await playAsset(cached, jobId);
      if (ok) {
        setTtsStatus({ state: 'ok', model: cached.model || 'cache', detail: '' });
        window.__lastTtsInfo = {
          source: 'cache',
          model: cached.model || 'cache',
          voice: voiceName,
          duration: cached.duration,
          text: clean
        };
      }
      return;
    } catch (err) {
      if (jobId !== currentJobId) return;
      speakWebSpeechFallback(clean, jobId, err?.message || 'PLAY_FAILED');
      return;
    }
  }

  const hasKey = (state.meta.apiKeys || []).some((k) => (k || '').trim().length > 0);
  if (!hasKey) {
    speakWebSpeechFallback(clean, jobId, 'Нет API ключа');
    return;
  }

  try {
    const res = await synthesizeSpeech({ text: clean, voiceName });
    if (jobId !== currentJobId) return;
    const asset = buildAudioAsset(res.data, res.mimeType, res.model);
    if (audioCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey !== undefined) {
        const old = audioCache.get(oldestKey);
        audioCache.delete(oldestKey);
        if (old?.url) URL.revokeObjectURL(old.url);
      }
    }
    audioCache.set(cacheKey, asset);

    const played = await playAsset(asset, jobId);
    if (played) {
      setTtsStatus({ state: 'ok', model: res.model, detail: '' });
      window.__lastTtsInfo = {
        source: 'gemini',
        model: res.model,
        voice: voiceName,
        duration: asset.duration,
        text: clean
      };
    }
  } catch (err) {
    if (jobId !== currentJobId) return;
    speakWebSpeechFallback(clean, jobId, err?.message || 'TTS_FAILED');
  }
}
