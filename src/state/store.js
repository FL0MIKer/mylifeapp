import { idbGet, idbSet, idbDelete, idbGetAllEntries } from './db.js';
import { DEFAULT_SCHEDULE, SCHEDULE_GROUP } from '../data/defaultSchedule.js';
import { CURATED_UNITS } from '../data/curatedUnits.js';
import { UNIT_VOCAB } from '../data/unitVocab.js';
import {
  pushRouteState,
  popHistorySilently,
  getHistoryLevel,
  ensureHomeGuard
} from './history.js';

export const DEFAULT_MODELS = [
  'gemini-4-helium',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-4-hydrogen'
];

export const DEFAULT_PROXY_URL = 'https://script.google.com/macros/s/AKfycbwt5-APcaqMc0CSqpvA3vVeOt6wok0NU73wm3agQAek64hzXso31M_lSmYQr-KuBTVrlA/exec';
export const APP_VERSION = 'v49';

export function normalizeLevelCode(val, fallback = 'A2−') {
  const s = String(val || '').trim();
  if (!s) return fallback;
  const m = s.match(/\b([ABC][12])\s*([+\-−])?/i);
  if (m) {
    const base = m[1].toUpperCase();
    const sign = m[2] === '-' ? '−' : (m[2] || '');
    return `${base}${sign}`;
  }
  return fallback;
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMondayTimestamp(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.getTime();
}

const DEFAULT_META = {
  apiKeys: ['', '', ''],
  proxyUrl: DEFAULT_PROXY_URL,
  models: [...DEFAULT_MODELS],
  activeUnitId: 15,
  // Якорь текущей недели: понедельник, на который была задана верхняя (odd) или нижняя (even) неделя
  weekAnchorMonday: getMondayTimestamp(new Date()),
  weekAnchorType: 'upper', // 'upper' (верхняя) | 'lower' (нижняя)
  diagnosticDone: false,
  lessonStepsVersion: 3,
  modelsVersion: 2,
  ttsVoice: 'Puck',
  learnerProfile: {
    grammarLevel: 'A2−',
    vocabLevel: 'B1−',
    overallLevel: 'A2',
    strengths: ['Хороший словарный запас'],
    recurringErrors: [],
    savedPhrases: [],
    notes: 'Студент МИСИС (18 лет, БЭН-26-6-2). Серьёзный подход без геймификации.',
    updatedAt: null
  }
};

const listeners = new Set();
const toastListeners = new Set();

export const state = {
  ready: false,
  // Navigation
  view: 'day', // 'day' | 'study' | 'lesson' | 'diagnostic' | 'drill' | 'cards' | 'progress' | 'settings'
  returnViews: {
    settings: 'day',
    lesson: 'study',
    diagnostic: 'study'
  },
  studyTab: 'course', // 'course' | 'vocab'
  courseSearch: '',
  activeLessonId: 15,
  // UI transient
  calExpanded: true,
  calMonthOffset: 0,
  calAnimDir: null, // 'prev' | 'next' | 'toggle' | null
  lastGymAnimDate: null,
  scheduleModalOpen: false,
  scheduleModalWeek: null, // 'upper' | 'lower'
  scheduleEditItem: null,
  scheduleDayView: null, // null (auto) | 'today' | 'tomorrow'
  scheduleDayDate: null, // YYYY-MM-DD when manual override was chosen
  scheduleDayAnim: false,
  askOpen: false,
  askHistory: [],
  askBusy: false,
  busy: false,
  vocabRefreshingUnit: null,
  vocabStripExpanded: false,
  peekVocabEn: null,
  pendingChatMsg: null, // { key, id, role: 'user', text } shown optimistically while AI replies
  voiceRec: null, // { active: true, sec: 0 } while recording real voice audio
  toast: null,
  expandedFixes: {},
  navTransition: 'none', // 'none' | 'forward' | 'back' | 'tab-left' | 'tab-right'
  stepTransition: 'none', // 'none' | 'next' | 'prev'
  // Diagnostic, Drill & Flashcards sessions
  diagnosticSession: null,
  drillSession: null,
  cardSession: null,
  // Persisted data
  meta: structuredClone(DEFAULT_META),
  unitProgress: {},
  schedule: [],
  activity: {},
  vocab: [],
  // Live AI runtime indicator
  runtimeAI: {
    activeKeyIdx: null,
    activeModel: null,
    keyStates: ['idle', 'idle', 'idle'], // 'idle' | 'ok' | 'limit' | 'error'
    ttsStatus: { state: 'idle', model: '', detail: '' }
  }
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify() {
  for (const fn of listeners) fn(state);
}

export function subscribeToast(fn) {
  toastListeners.add(fn);
  return () => toastListeners.delete(fn);
}

function notifyToast() {
  for (const fn of toastListeners) fn(state.toast);
}

let toastTimer = null;
let toastClearTimer = null;
let toastSeq = 0;
export function showToast(message, kind = 'ok', duration = 2600) {
  toastSeq += 1;
  state.toast = { id: toastSeq, message, kind, closing: false };
  notifyToast();
  clearTimeout(toastTimer);
  clearTimeout(toastClearTimer);
  toastTimer = setTimeout(() => {
    if (!state.toast) return;
    state.toast = { ...state.toast, closing: true };
    notifyToast();
    toastClearTimer = setTimeout(() => {
      state.toast = null;
      notifyToast();
    }, 200);
  }, duration);
}

export async function initStore() {
  const savedMeta = await idbGet('meta', 'main');
  const savedStepsVer = savedMeta ? Number(savedMeta.lessonStepsVersion || 0) : 3;
  const savedModelsVer = savedMeta ? Number(savedMeta.modelsVersion || 0) : 2;
  if (savedMeta) {
    let mergedModels = Array.isArray(savedMeta.models) && savedMeta.models.length
      ? [...savedMeta.models]
      : [...DEFAULT_MODELS];
    let modelsMigrated = false;
    if (savedModelsVer < 2) {
      mergedModels = ['gemini-4-helium', ...mergedModels.filter((m) => m !== 'gemini-4-helium')];
      modelsMigrated = true;
    }
    state.meta = {
      ...structuredClone(DEFAULT_META),
      ...savedMeta,
      modelsVersion: 2,
      apiKeys: [
        savedMeta.apiKeys?.[0] || '',
        savedMeta.apiKeys?.[1] || '',
        savedMeta.apiKeys?.[2] || ''
      ],
      models: mergedModels,
      proxyUrl: typeof savedMeta.proxyUrl === 'string'
        ? savedMeta.proxyUrl
        : DEFAULT_PROXY_URL,
      learnerProfile: {
        ...structuredClone(DEFAULT_META.learnerProfile),
        ...(savedMeta.learnerProfile || {}),
        overallLevel: normalizeLevelCode(savedMeta.learnerProfile?.overallLevel, DEFAULT_META.learnerProfile.overallLevel),
        grammarLevel: normalizeLevelCode(savedMeta.learnerProfile?.grammarLevel, DEFAULT_META.learnerProfile.grammarLevel),
        vocabLevel: normalizeLevelCode(savedMeta.learnerProfile?.vocabLevel, DEFAULT_META.learnerProfile.vocabLevel)
      }
    };
    if (
      modelsMigrated ||
      savedMeta.learnerProfile?.grammarLevel !== state.meta.learnerProfile.grammarLevel ||
      savedMeta.learnerProfile?.vocabLevel !== state.meta.learnerProfile.vocabLevel ||
      savedMeta.learnerProfile?.overallLevel !== state.meta.learnerProfile.overallLevel
    ) {
      await idbSet('meta', 'main', state.meta);
    }
  } else {
    await idbSet('meta', 'main', state.meta);
  }

  state.unitProgress = await idbGetAllEntries('unitProgress');

  if (savedStepsVer < 3) {
    for (const [key, prog] of Object.entries(state.unitProgress || {})) {
      if (!prog || typeof prog !== 'object') continue;
      const oldStep = Number(prog.step || 1);
      const nextStep = Math.max(1, Math.min(3, oldStep > 1 ? oldStep - 1 : 1));
      if (prog.step !== nextStep) {
        state.unitProgress[key] = { ...prog, step: nextStep };
        await idbSet('unitProgress', key, state.unitProgress[key]);
      }
    }
    state.meta.lessonStepsVersion = 3;
    await idbSet('meta', 'main', state.meta);
  }

  const schedMap = await idbGetAllEntries('schedule');
  const schedList = Object.values(schedMap);
  if (schedList.length > 0) {
    state.schedule = schedList;
  } else {
    state.schedule = structuredClone(DEFAULT_SCHEDULE);
    for (const item of state.schedule) {
      await idbSet('schedule', item.id, item);
    }
  }

  state.activity = await idbGetAllEntries('activity');

  const savedDiag = await idbGet('meta', 'diagnosticSession');
  if (savedDiag && typeof savedDiag === 'object') {
    state.diagnosticSession = savedDiag;
  }
  const savedDrill = await idbGet('meta', 'drillSession');
  if (savedDrill && typeof savedDrill === 'object') {
    state.drillSession = savedDrill;
  }
  const savedVocab = await idbGet('meta', 'vocab');
  state.vocab = Array.isArray(savedVocab) ? savedVocab : [];

  state.activeLessonId = state.meta.activeUnitId || 15;
  state.ready = true;
  notify();
}

export async function saveMeta(patch) {
  state.meta = { ...state.meta, ...patch };
  await idbSet('meta', 'main', state.meta);
  notify();
}

export async function saveDiagnosticSession(sess) {
  state.diagnosticSession = sess;
  if (sess) {
    await idbSet('meta', 'diagnosticSession', sess);
  } else {
    await idbDelete('meta', 'diagnosticSession');
  }
  notify();
}

export async function saveDrillSession(sess) {
  state.drillSession = sess;
  if (sess) {
    await idbSet('meta', 'drillSession', sess);
  } else {
    await idbDelete('meta', 'drillSession');
  }
  notify();
}

export async function updateLearnerProfile(patch) {
  const next = {
    ...state.meta.learnerProfile,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  next.overallLevel = normalizeLevelCode(next.overallLevel, state.meta.learnerProfile.overallLevel);
  next.grammarLevel = normalizeLevelCode(next.grammarLevel, state.meta.learnerProfile.grammarLevel);
  next.vocabLevel = normalizeLevelCode(next.vocabLevel, state.meta.learnerProfile.vocabLevel);
  state.meta.learnerProfile = next;
  await idbSet('meta', 'main', state.meta);
  notify();
}

export async function recordError(errObj) {
  if (!errObj || !errObj.errorTag) return;
  const list = [...(state.meta.learnerProfile.recurringErrors || [])];
  const tag = errObj.errorTag.trim();
  const idx = list.findIndex((e) => e.tag.toLowerCase() === tag.toLowerCase());
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      count: (list[idx].count || 1) + 1,
      lastExample: errObj.original || list[idx].lastExample,
      better: errObj.better || list[idx].better,
      explanationRu: errObj.explanationRu || list[idx].explanationRu,
      relatedUnit: errObj.relatedUnit || list[idx].relatedUnit,
      lastSeen: Date.now()
    };
  } else {
    list.unshift({
      tag,
      count: 1,
      lastExample: errObj.original || '',
      better: errObj.better || '',
      explanationRu: errObj.explanationRu || '',
      relatedUnit: errObj.relatedUnit || null,
      lastSeen: Date.now()
    });
  }
  list.sort((a, b) => (b.count || 1) - (a.count || 1) || (b.lastSeen || 0) - (a.lastSeen || 0));
  await updateLearnerProfile({ recurringErrors: list.slice(0, 24) });
}

export async function resolveErrorsByTags(tags = [], { full = false } = {}) {
  const cleanTags = (Array.isArray(tags) ? tags : [tags])
    .map((t) => String(t || '').trim().toLowerCase())
    .filter(Boolean);
  if (!cleanTags.length) return 0;

  const cur = state.meta.learnerProfile.recurringErrors || [];
  let removed = 0;
  let changed = false;
  const next = [];

  for (const item of cur) {
    const itemTag = String(item.tag || '').trim().toLowerCase();
    const matched = cleanTags.some((t) => itemTag === t || itemTag.includes(t) || t.includes(itemTag));
    if (!matched) {
      next.push(item);
      continue;
    }
    changed = true;
    const curCount = item.count || 1;
    if (full || curCount <= 1) {
      removed++;
    } else {
      next.push({ ...item, count: curCount - 1, lastSeen: Date.now() });
    }
  }

  if (changed) {
    await updateLearnerProfile({ recurringErrors: next });
  }
  return removed;
}

export async function markEnglishToday() {
  const key = todayKey();
  const cur = state.activity[key] || { english: false, gym: false };
  if (!cur.english) {
    const next = { ...cur, english: true };
    state.activity[key] = next;
    await idbSet('activity', key, next);
    notify();
  }
}

export async function toggleGymDate(dateStr = todayKey()) {
  const cur = state.activity[dateStr] || { english: false, gym: false };
  const next = { ...cur, gym: !cur.gym };
  state.activity[dateStr] = next;
  state.lastGymAnimDate = dateStr;
  await idbSet('activity', dateStr, next);
  notify();
}

// Schedule helpers
export function getCurrentWeekType(date = new Date()) {
  const nowMon = getMondayTimestamp(date);
  const anchor = state.meta.weekAnchorMonday || nowMon;
  const weeksDiff = Math.round((nowMon - anchor) / (7 * 86400000));
  const isSameParity = Math.abs(weeksDiff) % 2 === 0;
  const base = state.meta.weekAnchorType || 'upper';
  if (isSameParity) return base;
  return base === 'upper' ? 'lower' : 'upper';
}

export async function toggleCurrentWeekType() {
  const cur = getCurrentWeekType();
  const next = cur === 'upper' ? 'lower' : 'upper';
  await saveMeta({
    weekAnchorMonday: getMondayTimestamp(new Date()),
    weekAnchorType: next
  });
}

export function getDaySchedule(dayNum, weekType = getCurrentWeekType()) {
  return state.schedule
    .filter((item) => Number(item.day) === Number(dayNum) && (item.week === 'both' || item.week === weekType))
    .sort((a, b) => a.start.localeCompare(b.start));
}

export async function saveScheduleItem(item) {
  const id = item.id || `pair-${Date.now()}`;
  const clean = {
    id,
    day: Number(item.day),
    week: item.week || 'both',
    start: item.start || '09:00',
    end: item.end || '10:35',
    title: (item.title || '').trim(),
    kind: (item.kind || 'Практика').trim(),
    room: (item.room || '').trim()
  };
  const idx = state.schedule.findIndex((x) => x.id === id);
  if (idx >= 0) state.schedule[idx] = clean;
  else state.schedule.push(clean);
  await idbSet('schedule', id, clean);
  notify();
}

export async function deleteScheduleItem(id) {
  state.schedule = state.schedule.filter((x) => x.id !== id);
  await idbDelete('schedule', id);
  notify();
}

export async function resetDefaultSchedule() {
  for (const x of state.schedule) {
    await idbDelete('schedule', x.id);
  }
  state.schedule = structuredClone(DEFAULT_SCHEDULE);
  for (const x of state.schedule) {
    await idbSet('schedule', x.id, x);
  }
  notify();
}

// Unit Progress helpers
export function getUnitProgress(unitId) {
  const key = String(unitId);
  const existing = state.unitProgress[key];
  if (existing) {
    const clampedStep = Math.max(1, Math.min(3, Number(existing.step || 1)));
    return clampedStep !== existing.step ? { ...existing, step: clampedStep } : existing;
  }
  return {
    unitId: Number(unitId),
    status: 'new', // 'new' | 'in_progress' | 'mastered' | 'review'
    step: 1,
    checkAnswer: '',
    checkFeedback: null,
    warmupIdx: 0,
    warmupHistory: [],
    dialogueMessages: [],
    goalCount: 0,
    chatVocab: [],
    reviewVocabId: null,
    reviewVocabUsed: false,
    summary: null,
    generatedContent: null,
    updatedAt: null
  };
}

export function getUnitContent(unitId) {
  const prog = getUnitProgress(unitId);
  if (prog.generatedContent) return prog.generatedContent;
  if (CURATED_UNITS[unitId]) return CURATED_UNITS[unitId];
  return null;
}

export function normalizeVocabCore(en) {
  return String(en || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[’']/g, "'")
    .replace(/\b(someone|something|somebody|one's|sb|sth)\b/g, ' ')
    .replace(/^(to|be|a|an|the)\s+/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isVocabSimilar(a, b) {
  const na = String(a || '').trim().toLowerCase();
  const nb = String(b || '').trim().toLowerCase();
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ca = normalizeVocabCore(na);
  const cb = normalizeVocabCore(nb);
  if (!ca || !cb) return false;
  if (ca === cb) return true;
  // Catch phrasal variants like "run out of" vs "run out of time" or "in a rush" vs "be in a rush"
  const shorter = ca.length <= cb.length ? ca : cb;
  const longer = ca.length <= cb.length ? cb : ca;
  if (shorter.length >= 4 && (longer.startsWith(`${shorter} `) || longer.endsWith(` ${shorter}`))) {
    return true;
  }
  return false;
}

export function getUnitVocab(unitId) {
  const prog = getUnitProgress(unitId);
  if (Array.isArray(prog?.customVocab) && prog.customVocab.length > 0) {
    return prog.customVocab;
  }
  const content = getUnitContent(unitId);
  if (Array.isArray(content?.vocab) && content.vocab.length > 0) {
    return content.vocab;
  }
  return UNIT_VOCAB[unitId] || [];
}

export function getUnitVocabCollisions(unitId) {
  const uid = Number(unitId);
  const list = getUnitVocab(uid);
  const otherSaved = (state.vocab || []).filter((v) => Number(v.unitId || 0) !== uid);
  if (!otherSaved.length) return [];
  const hits = [];
  list.forEach((item, idx) => {
    if (otherSaved.some((s) => isVocabSimilar(item?.en, s?.en))) {
      hits.push({ idx, item });
    }
  });
  return hits;
}

// Vocabulary & Spaced Repetition Flashcards
const VOCAB_INTERVALS_DAYS = [0, 1, 3, 7, 14, 30];

export function getVocabByEn(en) {
  const clean = String(en || '').trim();
  if (!clean) return null;
  const exact = (state.vocab || []).find((v) => String(v.en || '').trim().toLowerCase() === clean.toLowerCase());
  if (exact) return exact;
  return (state.vocab || []).find((v) => isVocabSimilar(v.en, clean)) || null;
}

export function hasVocabEn(en) {
  return Boolean(getVocabByEn(en));
}

export function getDueVocab(now = Date.now()) {
  return (state.vocab || []).filter((v) => (v.nextReviewAt || 0) <= now);
}

export function pickReviewVocabForUnit(unitId, now = Date.now()) {
  const uid = Number(unitId);
  const due = (state.vocab || []).filter(
    (v) => Number(v.unitId || 0) !== uid && (v.nextReviewAt || 0) <= now
  );
  if (!due.length) return null;
  due.sort((a, b) => {
    const aMastered = (a.box || 0) >= 5 ? 1 : 0;
    const bMastered = (b.box || 0) >= 5 ? 1 : 0;
    if (aMastered !== bMastered) return aMastered - bMastered;
    return (a.nextReviewAt || 0) - (b.nextReviewAt || 0);
  });
  return due[0] || null;
}

export function getActiveChatVocab(unitId) {
  const prog = getUnitProgress(unitId);
  const picked = (prog.chatVocab || []).map((v) => ({
    ...v,
    isReview: false
  }));
  if (prog.reviewVocabId) {
    const rev = (state.vocab || []).find((v) => v.id === prog.reviewVocabId);
    if (rev && !picked.some((p) => isVocabSimilar(p.en, rev.en))) {
      picked.push({
        id: rev.id,
        en: rev.en,
        ru: rev.ru,
        example: rev.example || '',
        isReview: true,
        used: Boolean(prog.reviewVocabUsed)
      });
    }
  }
  return picked;
}

export function pickAiReinforceVocab(unitId, limit = 3) {
  const uid = Number(unitId);
  const candidates = (state.vocab || []).filter((v) => Number(v.unitId || 0) !== uid);
  if (!candidates.length) return [];
  candidates.sort((a, b) => {
    const aMastered = (a.box || 0) >= 5 ? 1 : 0;
    const bMastered = (b.box || 0) >= 5 ? 1 : 0;
    if (aMastered !== bMastered) return aMastered - bMastered;
    return (a.lastReviewedAt || a.createdAt || 0) - (b.lastReviewedAt || b.createdAt || 0);
  });
  return candidates.slice(0, Math.max(1, Number(limit || 3))).map((v) => ({
    id: v.id,
    en: v.en,
    ru: v.ru
  }));
}

export async function addVocabItem({ en, ru, example = '', unitId = null }) {
  const cleanEn = String(en || '').trim();
  const cleanRu = String(ru || '').trim();
  if (!cleanEn) return { added: false };
  const existing = getVocabByEn(cleanEn);
  if (existing) return { added: false, duplicate: true, item: existing };
  const item = {
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    en: cleanEn,
    ru: cleanRu || cleanEn,
    example: String(example || '').trim(),
    userSentence: '',
    unitId: unitId ? Number(unitId) : null,
    box: 0,
    nextReviewAt: 0,
    createdAt: Date.now()
  };
  state.vocab = [item, ...(state.vocab || [])];
  await idbSet('meta', 'vocab', state.vocab);
  notify();
  return { added: true, item };
}

export async function addVocabBatch(items) {
  let addedCount = 0;
  const existing = new Set((state.vocab || []).map((v) => String(v.en || '').trim().toLowerCase()));
  const fresh = [];
  for (const raw of items || []) {
    const cleanEn = String(raw?.en || '').trim();
    const cleanRu = String(raw?.ru || '').trim();
    const norm = cleanEn.toLowerCase();
    if (!cleanEn || existing.has(norm)) continue;
    existing.add(norm);
    fresh.push({
      id: `v-${Date.now()}-${addedCount}-${Math.random().toString(36).slice(2, 5)}`,
      en: cleanEn,
      ru: cleanRu || cleanEn,
      example: String(raw?.example || '').trim(),
      unitId: raw?.unitId ? Number(raw.unitId) : null,
      box: 0,
      nextReviewAt: 0,
      createdAt: Date.now()
    });
    addedCount++;
  }
  if (addedCount > 0) {
    state.vocab = [...fresh, ...(state.vocab || [])];
    await idbSet('meta', 'vocab', state.vocab);
    notify();
  }
  return addedCount;
}

export async function removeVocabItem(id) {
  state.vocab = (state.vocab || []).filter((v) => v.id !== id);
  await idbSet('meta', 'vocab', state.vocab);
  notify();
}

export async function reviewVocabItem(id, remembered) {
  const idx = (state.vocab || []).findIndex((v) => v.id === id);
  if (idx < 0) return;
  const cur = state.vocab[idx];
  const nextBox = remembered ? Math.min(VOCAB_INTERVALS_DAYS.length - 1, (cur.box || 0) + 1) : 0;
  const days = VOCAB_INTERVALS_DAYS[nextBox];
  const nextReviewAt = remembered ? Date.now() + days * 86400000 : Date.now();
  const next = [...state.vocab];
  next[idx] = { ...cur, box: nextBox, nextReviewAt, lastReviewedAt: Date.now() };
  state.vocab = next;
  await idbSet('meta', 'vocab', state.vocab);
}

export async function saveVocabPractice(id, { userSentence = '', forceAdvance = false } = {}) {
  const idx = (state.vocab || []).findIndex((v) => v.id === id);
  if (idx < 0) return null;
  const cur = state.vocab[idx];
  const now = Date.now();
  const shouldAdvance = forceAdvance || (cur.box || 0) === 0 || (cur.nextReviewAt || 0) <= now;
  const nextBox = shouldAdvance
    ? Math.min(VOCAB_INTERVALS_DAYS.length - 1, (cur.box || 0) + 1)
    : (cur.box || 0);
  const days = VOCAB_INTERVALS_DAYS[nextBox] || 1;
  const nextReviewAt = shouldAdvance ? now + days * 86400000 : (cur.nextReviewAt || now);
  const cleanSentence = String(userSentence || '').trim();
  const updated = {
    ...cur,
    userSentence: cleanSentence || cur.userSentence || '',
    box: nextBox,
    nextReviewAt,
    practicedAt: now,
    lastReviewedAt: now
  };
  const next = [...state.vocab];
  next[idx] = updated;
  state.vocab = next;
  await idbSet('meta', 'vocab', state.vocab);
  notify();
  return updated;
}

export async function saveUnitProgress(unitId, patch) {
  const key = String(unitId);
  const cur = getUnitProgress(unitId);
  const next = { ...cur, ...patch, unitId: Number(unitId), updatedAt: Date.now() };
  state.unitProgress[key] = next;
  await idbSet('unitProgress', key, next);
  if (next.status === 'in_progress' && Number(state.meta.activeUnitId) !== Number(unitId)) {
    state.meta = { ...state.meta, activeUnitId: Number(unitId) };
    await idbSet('meta', 'main', state.meta);
  }
  notify();
  return next;
}

export async function resetUnitProgress(unitId) {
  const uid = Number(unitId);
  const key = String(uid);
  delete state.unitProgress[key];
  await idbDelete('unitProgress', key);

  if (Number(state.meta.activeUnitId) === uid) {
    const allProgs = Object.values(state.unitProgress || {});
    const nextInProgress = allProgs
      .filter((p) => p && p.status === 'in_progress')
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
    const nextReview = allProgs
      .filter((p) => p && p.status === 'review')
      .sort((a, b) => Number(a.unitId) - Number(b.unitId))[0];
    let fallbackId = nextInProgress?.unitId || nextReview?.unitId || null;
    if (!fallbackId) {
      for (let id = 1; id <= 115; id++) {
        if (state.unitProgress[String(id)]?.status !== 'mastered') {
          fallbackId = id;
          break;
        }
      }
    }
    state.meta = { ...state.meta, activeUnitId: Number(fallbackId || 1) };
    await idbSet('meta', 'main', state.meta);
  }
  notify();
}

const TAB_ORDER = { day: 0, study: 1, progress: 2 };
const MAIN_TABS = new Set(['day', 'study', 'progress']);

export function navigate(view, opts = {}) {
  const prevView = state.view;
  const prevIsMain = MAIN_TABS.has(prevView);
  const nextIsMain = MAIN_TABS.has(view);

  if (prevIsMain && (view === 'settings' || view === 'lesson' || view === 'diagnostic')) {
    state.returnViews[view] = prevView;
  } else if (view === 'settings' && prevView === 'diagnostic') {
    state.returnViews.settings = 'diagnostic';
  }

  // Compute directional screen transition
  if (opts.transition) {
    state.navTransition = opts.transition;
  } else if (prevView === view) {
    state.navTransition = 'none';
  } else if (prevIsMain && nextIsMain) {
    state.navTransition = TAB_ORDER[view] > TAB_ORDER[prevView] ? 'tab-right' : 'tab-left';
  } else if (prevIsMain && !nextIsMain) {
    state.navTransition = 'forward';
  } else if (!prevIsMain && nextIsMain) {
    state.navTransition = 'back';
  } else {
    state.navTransition = 'forward';
  }

  state.view = view;
  if (opts.studyTab) state.studyTab = opts.studyTab;
  if (opts.unitId) {
    state.activeLessonId = Number(opts.unitId);
    if (opts.setActive !== false) {
      saveMeta({ activeUnitId: Number(opts.unitId) });
    }
  }
  state.askOpen = false;
  state.scheduleModalOpen = false;
  state.scheduleEditItem = null;
  state.vocabStripExpanded = false;
  state.peekVocabEn = null;

  if (!opts.fromPopstate) {
    const routeSnap = {
      view: state.view,
      studyTab: state.studyTab,
      lessonId: state.activeLessonId,
      modal: null
    };

    if (view === 'day') {
      ensureHomeGuard();
      const lvl = getHistoryLevel();
      if (lvl > 1) {
        popHistorySilently(lvl - 1);
      }
    } else if (nextIsMain) {
      if (prevView === 'day') {
        pushRouteState(routeSnap, { replace: false });
      } else if (prevIsMain) {
        pushRouteState(routeSnap, { replace: true });
      } else {
        // Returning from a sub-screen (e.g. "К курсу" / "Готово") to study/progress
        const lvl = getHistoryLevel();
        if (lvl > 2) {
          popHistorySilently(lvl - 2);
        } else {
          pushRouteState(routeSnap, { replace: true });
        }
      }
    } else {
      // Sub-screen ('lesson', 'diagnostic', 'drill', 'cards', 'settings')
      const shouldReplace = Boolean(
        opts.replaceHistory ||
        history.state?.modal ||
        (!prevIsMain && prevView !== view && view !== 'settings')
      );
      pushRouteState(routeSnap, { replace: shouldReplace });
    }
  }

  notify();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export { SCHEDULE_GROUP };
