import {
  state,
  notify,
  showToast,
  navigate,
  saveMeta,
  updateLearnerProfile,
  recordError,
  resolveErrorsByTags,
  markEnglishToday,
  toggleGymDate,
  toggleCurrentWeekType,
  saveScheduleItem,
  deleteScheduleItem,
  resetDefaultSchedule,
  getUnitProgress,
  getUnitContent,
  getUnitVocab,
  getUnitVocabCollisions,
  saveUnitProgress,
  resetUnitProgress,
  pickReviewVocabForUnit,
  getActiveChatVocab,
  pickAiReinforceVocab,
  isVocabSimilar,
  addVocabItem,
  addVocabBatch,
  removeVocabItem,
  reviewVocabItem,
  saveVocabPractice,
  getDueVocab,
  saveDiagnosticSession,
  saveDrillSession,
  getCurrentWeekType,
  todayKey,
  DEFAULT_MODELS,
  initStore
} from '../state/store.js';
import {
  initHistory,
  pushRouteState,
  popHistorySilently,
  triggerBack
} from '../state/history.js';
import { exportBackupJSON, importBackupJSON, idbSet } from '../state/db.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { IRREGULAR_VERBS } from '../data/irregularVerbs.js';
import { testApiKey, clearCooldowns } from '../services/gemini.js';
import {
  evaluateWarmupAnswer,
  runUnitDialogueTurn,
  summarizeUnitDialogue,
  askQuickQuestion,
  generateUnitOnDemand,
  generateFreshUnitVocab,
  generateVocabPack,
  DIAGNOSTIC_PROMPTS,
  evaluateDiagnosticBatch,
  generateErrorDrillPrompts,
  evaluateDrillAnswer,
  evaluateVocabSentence
} from '../services/prompts.js';
import { buildProgressReport } from '../services/report.js';
import {
  isRecordingSupported,
  isRecordingActive,
  startRecording,
  cancelRecording,
  stopRecording
} from '../services/recorder.js';
import { stopSpeaking, unlockPlayback } from '../services/tts.js';

import { renderDayView } from './dayView.js';
import { renderStudyView } from './studyView.js';
import { renderLessonView } from './lessonView.js';
import { renderDiagnosticView, renderDrillView } from './diagnosticView.js';
import { renderCardsView } from './cardsView.js';
import { renderProgressView } from './progressView.js';
import { renderSettingsView } from './settingsView.js';
import { esc, formatSimpleMd, speakEnglish, formatRecTime } from './utils.js';
import { ICONS } from './icons.js';

let addVocabModalOpen = false;
let practiceVocab = null; // { id, answer, feedback, showExample } when open
let refreshUnitModalOpen = false;
let verbsModalOpen = false;
let verbsSearch = '';
const autoDedupedUnits = new Set();
let chatDrafts = {}; // key -> unsent draft text
let wasAskOpen = false;
let wasScheduleOpen = false;
let wasAddVocabOpen = false;
let wasPracticeVocabOpen = false;
let wasRefreshUnitOpen = false;
let wasVerbsOpen = false;
let wasBusy = false;
let goalJustHit = false;
let lastRenderedView = null;
let lastStudyTab = 'course';
let lastCardMode = 'write';
let lastScheduleWeek = null;
let seenMsgIds = {}; // feedKey -> Set of ids
let seenAskCount = 0;
let pendingCloseTimer = null;
let pendingCloseFlush = null;
let justDraggedUntil = 0;

function autoSizeTextarea(el) {
  if (!el || el.tagName !== 'TEXTAREA') return;
  if (!el.value) {
    el.style.height = '';
    el.style.overflowY = 'hidden';
    return;
  }
  const maxH = el.classList.contains('composer-input') ? 144 : 220;
  el.style.overflowY = 'hidden';
  el.style.height = 'auto';
  if (el.scrollHeight > 0) {
    const borderY = Math.max(0, el.offsetHeight - el.clientHeight);
    const totalH = el.scrollHeight + borderY;
    const h = Math.min(totalH, maxH);
    el.style.height = `${h}px`;
    el.style.overflowY = totalH > maxH ? 'auto' : 'hidden';
  }
}

function flushPendingSheetClose() {
  if (pendingCloseTimer) {
    clearTimeout(pendingCloseTimer);
    pendingCloseTimer = null;
  }
  if (pendingCloseFlush) {
    const fn = pendingCloseFlush;
    pendingCloseFlush = null;
    fn();
  }
}

function closeSheetAnimated(applyCloseFn) {
  flushPendingSheetClose();
  const root = document.getElementById('app');
  const backdrop = root?.querySelector('.sheet-backdrop');
  const sheet = root?.querySelector('.glass-sheet');
  if (!backdrop || !sheet) {
    applyCloseFn();
    return;
  }
  backdrop.classList.remove('no-anim');
  sheet.classList.remove('no-anim');
  backdrop.classList.add('closing');
  sheet.classList.add('closing');

  pendingCloseFlush = applyCloseFn;
  pendingCloseTimer = setTimeout(() => {
    pendingCloseTimer = null;
    const fn = pendingCloseFlush;
    pendingCloseFlush = null;
    if (fn) fn();
  }, 175);
}

function currentRouteSnap(modal = null) {
  return {
    view: state.view,
    studyTab: state.studyTab,
    lessonId: state.activeLessonId,
    modal
  };
}

function dismissActiveModal({ popHistory = true } = {}) {
  const popCount = !popHistory
    ? 0
    : history.state?.modal === 'scheduleEdit'
      ? 2
      : history.state?.modal
        ? 1
        : 0;
  state.askOpen = false;
  state.scheduleModalOpen = false;
  state.scheduleEditItem = null;
  addVocabModalOpen = false;
  practiceVocab = null;
  refreshUnitModalOpen = false;
  verbsModalOpen = false;
  if (popCount > 0) popHistorySilently(popCount);
  notify();
}

export function initAppHistory() {
  initHistory({
    hasOpenModal: () => Boolean(state.askOpen || state.scheduleModalOpen || addVocabModalOpen || practiceVocab || refreshUnitModalOpen || verbsModalOpen),
    isHome: () => state.view === 'day',
    getCurrentSnap: () => currentRouteSnap(null),
    closeModalOnly: () => {
      flushPendingSheetClose();
      if (state.scheduleModalOpen && state.scheduleEditItem) {
        state.scheduleEditItem = null;
        notify();
        return;
      }
      closeSheetAnimated(() => dismissActiveModal({ popHistory: false }));
    },
    onExitArm: () => showToast('Нажмите «Назад» ещё раз для выхода', 'warn', 2100),
    restoreRoute: (target, dir) => {
      flushPendingSheetClose();

      // Stepping back from scheduleEdit to schedule list
      if (state.scheduleModalOpen && state.scheduleEditItem && target.modal === 'schedule') {
        state.scheduleEditItem = null;
        notify();
        return;
      }

      const closingAnyModal =
        (state.askOpen && target.modal !== 'ask') ||
        (state.scheduleModalOpen && target.modal !== 'schedule' && target.modal !== 'scheduleEdit') ||
        (addVocabModalOpen && target.modal !== 'addVocab') ||
        (Boolean(practiceVocab) && target.modal !== 'practiceVocab') ||
        (refreshUnitModalOpen && target.modal !== 'refreshUnit') ||
        (verbsModalOpen && target.modal !== 'verbs');

      const applyState = () => {
        state.askOpen = target.modal === 'ask';
        state.scheduleModalOpen = target.modal === 'schedule' || target.modal === 'scheduleEdit';
        if (target.modal !== 'scheduleEdit') state.scheduleEditItem = null;
        addVocabModalOpen = target.modal === 'addVocab';
        if (target.modal !== 'practiceVocab') practiceVocab = null;
        refreshUnitModalOpen = target.modal === 'refreshUnit';
        verbsModalOpen = target.modal === 'verbs';

        const targetView = target.view === 'freechat' ? 'study' : (target.view || 'day');
        if (target.studyTab) state.studyTab = target.studyTab === 'vocab' ? 'vocab' : 'course';
        if (target.lessonId != null) state.activeLessonId = Number(target.lessonId);

        if (state.view !== targetView) {
          state.navTransition = dir === 'forward' ? 'forward' : 'back';
          state.view = targetView;
          notify();
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          notify();
        }
      };

      if (closingAnyModal && (target.view || 'day') === state.view) {
        closeSheetAnimated(applyState);
      } else {
        applyState();
      }
    }
  });
}

function getAskContext() {
  if (state.view === 'lesson') {
    const meta = getUnitMeta(state.activeLessonId);
    const content = getUnitContent(state.activeLessonId);
    const prog = getUnitProgress(state.activeLessonId);
    const step = Math.max(1, Math.min(3, prog.step || 1));

    if (!content || step === 1) {
      return {
        badge: `Unit ${meta?.id || ''}`,
        info: `Урок Unit ${meta?.id} (${meta?.title} — ${meta?.ru}), Шаг 1 (Правило). Суть: ${content?.essence || ''}. Формула: ${content?.formula || ''}.`,
        shortcuts: [
          { label: 'Ещё 4 примера', q: `Дай 4 простых живых примера уровня A2 по Unit ${meta?.id} (${meta?.title}) с переводом на русский и кратким пояснением как строится фраза.` },
          { label: 'Объясни проще', q: `Объясни правило Unit ${meta?.id} (${meta?.title}) максимально простыми словами и покажи схему +, − и ? на одном глаголе.` },
          { label: 'С чем путают?', q: `В чём главная разница и с чем чаще всего путают правило Unit ${meta?.id} (${meta?.title})?` },
          { label: 'Как сказать слово?', q: 'Как естественно сказать по-английски: ' }
        ]
      };
    }

    if (step === 2) {
      const warmups = content?.warmups || [];
      const idx = Math.min(prog.warmupIdx || 0, Math.max(0, warmups.length - 1));
      const promptRu = warmups[idx] || '';
      const latest = (prog.warmupHistory || [])[idx];
      const latestInfo = latest
        ? `Ответ ученика: "${latest.answer || ''}". Как правильно: "${latest.better || ''}". Комментарий: "${latest.feedbackRu || ''}".`
        : 'Ученик ещё не отправил ответ.';
      return {
        badge: `Unit ${meta?.id || ''} · Прогрев`,
        info: `Урок Unit ${meta?.id} (${meta?.title} — ${meta?.ru}), Шаг 2 (Прогрев ${idx + 1}/${warmups.length}). Формула: ${content?.formula || ''}. Фраза на перевод: "${promptRu}". ${latestInfo}`,
        shortcuts: [
          { label: 'Почему здесь ошибка?', q: 'Разбери целиком мой последний ответ и правку ИИ: объясни каждую поправку от начала до конца фразы, не только последнее слово или предложение.' },
          { label: 'Шпаргалка по правилу', q: `Дай краткую шпаргалку по Unit ${meta?.id} (${meta?.title}) в 3 пунктах с формулой.` },
          { label: 'Другой вариант', q: 'Подскажи 2 естественных варианта, как можно перевести эту фразу по-другому.' },
          { label: 'Как сказать слово?', q: 'Как естественно сказать по-английски: ' }
        ]
      };
    }

    const msgs = prog.dialogueMessages || [];
    const recentMsgs = msgs.slice(-4).map((m) => {
      const fix = m.correction
        ? ` [правка ИИ: "${m.correction.original}" -> "${m.correction.better}" | ${m.correction.explanationRu}]`
        : '';
      return `${m.role === 'user' ? 'Ученик' : 'Собеседник'}: "${m.text}"${fix}`;
    }).join('\n');
    const lastAi = [...msgs].reverse().find((m) => m.role === 'ai');
    const lastFixMsg = [...msgs].reverse().find((m) => m.role === 'user' && m.correction);
    const fixBlock = lastFixMsg
      ? `\nПоследнее сообщение ученика с правкой ПОЛНОСТЬЮ: "${lastFixMsg.text}" -> исправление: "${lastFixMsg.correction.better}" (отмеченный фрагмент: "${lastFixMsg.correction.original}"; причина: ${lastFixMsg.correction.explanationRu})`
      : '';

    return {
      badge: `Unit ${meta?.id || ''}`,
      info: `Урок Unit ${meta?.id} (${meta?.title} — ${meta?.ru}), Шаг 3 (Диалог). Формула: ${content?.formula || ''}.\nПоследняя реплика собеседника ПОЛНОСТЬЮ: "${lastAi?.text || 'нет'}"${fixBlock}\nНедавний контекст диалога:\n${recentMsgs || 'нет'}`,
      shortcuts: [
        { label: 'Перевести фразу', q: 'Переведи ВСЮ последнюю реплику собеседника целиком (все предложения по порядку от начала до конца) и кратко поясни ключевые слова и грамматику.' },
        { label: 'Почему здесь ошибка?', q: 'Разбери целиком моё последнее сообщение и правку ИИ: объясни ВСЕ изменения по порядку от начала до конца фразы, а не только одно последнее предложение.' },
        { label: 'Шпаргалка по правилу', q: `Дай краткую шпаргалку по Unit ${meta?.id} (${meta?.title}) в 3 пунктах.` },
        { label: 'Как ответить лучше?', q: 'Подскажи 2 естественных варианта уровня A2, как ответить на всю последнюю реплику собеседника.' },
        { label: 'Как сказать слово?', q: 'Как естественно сказать по-английски: ' },
        { label: 'Разница слов', q: 'В чём разница в живой речи между ' }
      ]
    };
  }
  if (state.view === 'cards' && state.cardSession?.queue?.length) {
    const curItem = (state.vocab || []).find((v) => v.id === state.cardSession.queue[0]);
    if (curItem) {
      return {
        badge: curItem.en,
        info: `Тренировка карточки словаря: "${curItem.en}" — "${curItem.ru}". Пример: "${curItem.example || ''}"`,
        shortcuts: [
          { label: 'Ещё 3 примера', q: `Дай 3 коротких живых примера с фразой "${curItem.en}" и переводом.` },
          { label: 'Синонимы', q: `Какие есть живые синонимы и оттенки у "${curItem.en}"?` },
          { label: 'Как запомнить?', q: `Как проще запомнить фразу "${curItem.en}" и не перепутать её в речи?` }
        ]
      };
    }
  }
  return {
    badge: 'Быстрый вопрос',
    info: `Общий вопрос по английскому (уровень ученика ${state.meta.learnerProfile.overallLevel})`,
    shortcuts: [
      { label: 'Как сказать фразу?', q: 'Как естественно сказать по-английски: ' },
      { label: 'Разница слов', q: 'В чём разница в живой речи между ' },
      { label: 'Проверь фразу', q: 'Проверь, естественно ли звучит эта фраза: ' },
      { label: 'Выражения по теме', q: 'Дай 5 живых английских фраз на тему: ' }
    ]
  };
}

export function renderDock() {
  const dockRoot = document.getElementById('dock-root');
  if (!dockRoot) return;
  if (!state.ready) {
    dockRoot.innerHTML = '';
    return;
  }

  const isMain = state.view === 'day' || state.view === 'study' || state.view === 'progress';
  const tabIdx = state.view === 'study' ? 1 : state.view === 'progress' ? 2 : 0;

  let wrap = dockRoot.querySelector('.dock-wrap');
  let scrim = dockRoot.querySelector('.dock-scrim');
  if (!wrap) {
    dockRoot.innerHTML = `
      <div class="dock-scrim${isMain ? '' : ' dock-hidden'}" aria-hidden="true">
        <div class="dock-blur-layer dock-blur-1"></div>
        <div class="dock-blur-layer dock-blur-2"></div>
        <div class="dock-blur-layer dock-blur-3"></div>
      </div>
      <nav class="dock-wrap${isMain ? '' : ' dock-hidden'}" aria-label="Навигация">
        <div class="dock-capsule">
          <div class="dock-indicator" style="--tab-idx:${tabIdx};"></div>
          <button class="dock-tab ${state.view === 'day' ? 'active' : ''}" data-action="nav" data-view="day">${ICONS.day}<span>День</span></button>
          <button class="dock-tab ${state.view === 'study' ? 'active' : ''}" data-action="nav" data-view="study">${ICONS.study}<span>Обучение</span></button>
          <button class="dock-tab ${state.view === 'progress' ? 'active' : ''}" data-action="nav" data-view="progress">${ICONS.progress}<span>Прогресс</span></button>
        </div>
        <button class="ask-orb ask-orb-dock" data-action="open-ask" aria-label="Задать вопрос">?</button>
      </nav>
    `;
    return;
  }

  scrim?.classList.toggle('dock-hidden', !isMain);
  wrap.classList.toggle('dock-hidden', !isMain);
  const indicator = wrap.querySelector('.dock-indicator');
  if (indicator && isMain) {
    indicator.style.setProperty('--tab-idx', String(tabIdx));
  }
  wrap.querySelectorAll('.dock-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === state.view);
  });
}

function renderAskSheet(skipAnim = false) {
  if (!state.askOpen) return '';
  const ctx = getAskContext();
  const animCls = skipAnim ? ' no-anim' : '';
  const prevCount = seenAskCount;
  seenAskCount = state.askHistory.length;

  return `
    <div class="sheet-backdrop${animCls}" data-action="close-ask">
      <div class="glass-sheet${animCls}">
        <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
        <div class="row-between" style="margin-bottom:12px;">
          <div class="row gap-2">
            <span class="dot dot-ice"></span>
            <span class="title-sm">Быстрый вопрос</span>
          </div>
          <span class="ice-pill badge">${esc(ctx.badge)}</span>
        </div>

        <div class="row gap-2" style="flex-wrap:wrap; margin-bottom:12px;">
          ${ctx.shortcuts.map((s) => `
            <button class="glass-pill badge" style="padding:5px 11px;" data-action="ask-shortcut" data-q="${esc(s.q)}">${esc(s.label)}</button>
          `).join('')}
        </div>

        <div id="askFeed" class="col gap-2" style="max-height:calc(var(--app-h, 100dvh) * 0.36); overflow-y:auto; margin-bottom:12px;">
          ${state.askHistory.map((m, idx) => {
            const isNew = idx >= prevCount;
            const popCls = isNew ? (m.role === 'ai' ? ' msg-new-ai' : ' msg-new-user') : '';
            return `
              <div class="msg-wrap ${m.role}${popCls}" style="max-width:92%;">
                <div class="bubble ${m.role === 'ai' ? 'bubble-ai' : 'bubble-user'}" style="font-size:13px; padding:9px 12px;">${m.role === 'ai' ? formatSimpleMd(m.text) : esc(m.text)}</div>
              </div>
            `;
          }).join('')}
          ${state.askBusy ? `
            <div class="msg-wrap ai msg-new-ai">
              <div class="bubble bubble-ai"><div class="typing"><span></span><span></span><span></span></div></div>
            </div>
          ` : ''}
        </div>

        <form id="askForm" class="composer-box" style="padding:5px 7px 5px 13px;">
          <textarea
            id="askInput"
            class="composer-input"
            rows="1"
            enterkeyhint="enter"
            name="question"
            data-draft-key="ask-quick"
            placeholder="Вопрос"
            autocomplete="off"
            ${state.askBusy ? 'disabled' : ''}
          ></textarea>
          <button type="submit" class="btn-primary send-btn" ${state.askBusy ? 'disabled' : ''} aria-label="Отправить">${ICONS.send}</button>
        </form>
      </div>
    </div>
  `;
}

function renderAddVocabModal(skipAnim = false) {
  if (!addVocabModalOpen) return '';
  const animCls = skipAnim ? ' no-anim' : '';
  return `
    <div class="sheet-backdrop${animCls}" data-action="close-add-vocab">
      <div class="glass-sheet${animCls}">
        <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
        <div class="title-md" style="margin-bottom:14px;">Добавить изучать</div>
        <form id="addVocabForm" class="col gap-3">
          <input class="field" name="en" placeholder="Слово или фраза на английском" required />
          <input class="field" name="ru" placeholder="Перевод" required />
          <input class="field" name="example" placeholder="Пример (необязательно)" />
          <div class="row gap-2">
            <button type="button" class="btn-secondary" data-action="close-add-vocab">Отмена</button>
            <button type="submit" class="btn-primary" style="flex:1;">Добавить и изучать</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function getVocabUnitRule(item) {
  const uid = item?.unitId || (state.view === 'lesson' ? state.activeLessonId : null);
  if (!uid) return null;
  const meta = getUnitMeta(uid);
  if (!meta) return null;
  const content = getUnitContent(uid);
  return {
    id: meta.id,
    title: meta.title,
    ru: meta.ru || '',
    formula: content?.formula || ''
  };
}

async function ensureFreshUnitVocab(uid) {
  const unitId = Number(uid);
  if (!unitId || autoDedupedUnits.has(unitId) || state.vocabRefreshingUnit === unitId) return;
  const hasKey = (state.meta.apiKeys || []).some((k) => (k || '').trim().length > 0);
  if (!hasKey) return;
  const collisions = getUnitVocabCollisions(unitId);
  if (!collisions.length) return;

  autoDedupedUnits.add(unitId);
  const meta = getUnitMeta(unitId);
  const content = getUnitContent(unitId);
  if (!meta || !content) return;

  state.vocabRefreshingUnit = unitId;
  notify();
  try {
    const current = [...getUnitVocab(unitId)];
    const replacements = await generateFreshUnitVocab(meta, {
      count: collisions.length,
      excludeItems: current,
      formula: content.formula || ''
    });
    if (replacements.length > 0) {
      let repIdx = 0;
      const merged = current.map((item, i) => {
        const isHit = collisions.some((c) => c.idx === i);
        if (isHit && repIdx < replacements.length) {
          return replacements[repIdx++];
        }
        return item;
      });
      await saveUnitProgress(unitId, { customVocab: merged });
    }
  } catch {
    // Silent fallback when offline or rate-limited
  } finally {
    if (state.vocabRefreshingUnit === unitId) {
      state.vocabRefreshingUnit = null;
      notify();
    }
  }
}

const UNIT_GRAMMAR_PATTERNS = {
  1: /\b(i['’]m|he['’]s|she['’]s|it['’]s|we['’]re|they['’]re|you['’]re|am|is|are)\b/i,
  2: /\b(am|is|are)\s+[a-z]+\b.*\?|\b(what|where|who|how|why|when)\s+(am|is|are)\b/i,
  3: /\b(am|is|are|['’]m|['’]s|['’]re)\s+(not\s+)?[a-z]{2,}ing\b/i,
  4: /\b(am|is|are)\s+\w+\s+[a-z]{2,}ing\b/i,
  5: /\b(usually|often|always|never|rarely|every|sometimes|don['’]t|doesn['’]t|like|likes|work|works|go|goes|play|plays|drink|drinks|eat|eats|commute|commutes|avoid|avoids|watch|watches|read|reads|study|studies)\b/i,
  6: /\b(don['’]t|doesn['’]t|do not|does not)\b/i,
  7: /\b(do|does)\s+[a-z]+\b/i,
  9: /\b(have|has|haven['’]t|hasn['’]t|['’]ve|['’]s)\s+got\b|\b(i|you|we|they)\s+have\b|\b(he|she|it)\s+has\b/i,
  10: /\b(was|were|wasn['’]t|weren['’]t)\b/i,
  11: /\b([a-z]{3,}ed|went|got|took|made|came|saw|had|did|ate|drank|slept|bought|found|left|met|said|told|gave|felt|kept|ran|read|sent|spent|thought|woke|wrote|drove|spoke|knew|brought|caught|heard|lost|paid|sat|stood|won|began|broke|chose|fell|flew|forgot|grew|held|meant|put|set|showed|taught|understood|wore)\b/i,
  12: /\b(didn['’]t|did not|did\s+[a-z]+)\b/i,
  13: /\b(was|were|wasn['’]t|weren['’]t)\s+[a-z]{2,}ing\b/i,
  15: /\b(have|has|haven['’]t|hasn['’]t|['’]ve)\s+(just\s+|already\s+|never\s+|ever\s+|not\s+)?([a-z]{3,}ed|been|done|gone|got|gotten|had|made|seen|taken|found|lost|left|met|bought|paid|read|sent|spent|written|broken|chosen|eaten|forgotten|given|known|spoken|woken|worn)\b/i,
  21: /\b(am|is|are|was|were)\s+(not\s+)?([a-z]{3,}ed|made|built|done|written|broken|damaged|known|based|sent|sold|paid|taken|given|used|called)\b/i,
  26: /\b(am|is|are|['’]m|['’]s|['’]re)\s+(not\s+)?going\s+to\b/i,
  29: /\b(might|may)\b/i,
  30: /\b(can|can['’]t|cannot|could|couldn['’]t)\b/i,
  31: /\b(must|mustn['’]t|have to|has to|don['’]t have to|doesn['’]t have to|don['’]t need to|doesn['’]t need to)\b/i,
  38: /\bthere\s*(is|are|was|were|['’]s|isn['’]t|aren['’]t|wasn['’]t|weren['’]t)\b/i,
  99: /\bif\b.*\b(will|['’]ll|won['’]t|can|might)\b|\b(will|['’]ll|won['’]t)\b.*\bif\b/i
};

function matchesUnitGrammarFallback(unitId, text) {
  const clean = String(text || '').trim();
  if (!clean) return false;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length < 3) return false;
  const uid = Number(unitId);
  if (uid === 8) return UNIT_GRAMMAR_PATTERNS[3].test(clean) || UNIT_GRAMMAR_PATTERNS[5].test(clean);
  if (uid === 14) return UNIT_GRAMMAR_PATTERNS[13].test(clean) || UNIT_GRAMMAR_PATTERNS[11].test(clean);
  if (uid >= 16 && uid <= 20) return UNIT_GRAMMAR_PATTERNS[15].test(clean);
  const re = UNIT_GRAMMAR_PATTERNS[uid];
  return re ? re.test(clean) : false;
}

async function ensureReviewVocabForDialogue(uid) {
  const unitId = Number(uid);
  if (!unitId) return;
  const prog = getUnitProgress(unitId);
  if (prog.reviewVocabId && (state.vocab || []).some((v) => v.id === prog.reviewVocabId)) {
    return;
  }
  const rev = pickReviewVocabForUnit(unitId);
  if (rev) {
    await saveUnitProgress(unitId, { reviewVocabId: rev.id, reviewVocabUsed: false });
  }
}

function renderPracticeVocabModal(skipAnim = false) {
  if (!practiceVocab) return '';
  const item = (state.vocab || []).find((v) => v.id === practiceVocab.id);
  if (!item) return '';
  const animCls = skipAnim ? ' no-anim' : '';
  const fb = practiceVocab.feedback || null;
  const passed = Boolean(fb?.passed);
  const draftKey = `vocab-practice-${item.id}`;
  const unitRule = getVocabUnitRule(item);
  return `
    <div class="sheet-backdrop${animCls}" data-action="close-practice-vocab">
      <div class="glass-sheet${animCls}">
        <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
        <div class="col gap-3">
          <div class="row-between">
            <span class="kicker ice">Составь предложение</span>
            ${item.example ? `
              <button type="button" class="muted" style="font-size:11.5px;" data-action="toggle-practice-example">
                ${practiceVocab.showExample ? 'Скрыть пример' : 'Пример'}
              </button>
            ` : ''}
          </div>

          <div class="glass-inset card-pad-sm col gap-2">
            <div class="row-between" style="gap:10px; align-items:flex-start;">
              <div class="vocab-pair-line min-w-0" style="flex:1;">
                <span class="vocab-pair-en">${esc(item.en)}</span>
                <span class="vocab-pair-sep">—</span>
                <span class="vocab-pair-ru">${esc(item.ru)}</span>
              </div>
              <button type="button" class="btn-icon" style="width:30px;height:30px;flex-shrink:0;" data-action="speak-text" data-text="${esc(item.en)}" aria-label="Озвучить">${ICONS.volume}</button>
            </div>
            ${practiceVocab.showExample && item.example ? `
              <div class="dim reveal-up" style="font-size:12px; line-height:1.4; border-top:1px solid rgba(255,255,255,0.06); padding-top:8px;">
                ${esc(item.example)}
              </div>
            ` : ''}
          </div>

          ${unitRule ? `
            <div class="vocab-rule-strip">
              <div class="row gap-2" style="flex-wrap:wrap;">
                <span class="ice" style="font-weight:600;">Правило · Unit ${unitRule.id}</span>
                <span class="muted">${esc(unitRule.title)}</span>
              </div>
              ${unitRule.formula ? `<div class="mono dim" style="font-size:11.5px;">${esc(unitRule.formula)}</div>` : ''}
            </div>
          ` : ''}

          <form id="practiceVocabForm" class="col gap-2">
            <textarea
              id="practiceVocabInput"
              class="field"
              rows="2"
              enterkeyhint="enter"
              name="sentence"
              data-draft-key="${esc(draftKey)}"
              placeholder="${unitRule ? 'Составь предложение по правилу юнита' : 'Составь своё предложение'}"
              ${state.busy || passed ? 'disabled' : ''}
            >${esc(practiceVocab.answer || '')}</textarea>
            ${!passed ? `
              <div class="row gap-2">
                <button type="button" class="btn-secondary" data-action="close-practice-vocab" ${state.busy ? 'disabled' : ''}>Позже</button>
                <button type="submit" class="btn-primary" style="flex:1;" ${state.busy ? 'disabled' : ''}>
                  ${state.busy ? 'Проверяю…' : (fb ? 'Проверить ещё раз' : 'Проверить')}
                </button>
              </div>
            ` : ''}
          </form>

          ${fb ? `
            <div class="glass-inset card-pad-sm col gap-2 reveal-up">
              <div class="row-between" style="gap:8px; align-items:flex-start;">
                <div class="row gap-2 min-w-0" style="align-items:flex-start; flex:1;">
                  <span class="dot ${passed ? 'dot-ok' : 'dot-warn'}" style="margin-top:6px;"></span>
                  <span style="font-size:13.5px; font-weight:500; color:#fff; line-height:1.4;">${esc(fb.better || '')}</span>
                </div>
                ${fb.better ? `<button type="button" class="btn-icon" style="width:28px;height:28px;flex-shrink:0;" data-action="speak-text" data-text="${esc(fb.better)}" aria-label="Озвучить">${ICONS.volume}</button>` : ''}
              </div>
              ${fb.feedbackRu ? `<div class="muted" style="font-size:12.5px; line-height:1.42;">${esc(fb.feedbackRu)}</div>` : ''}
            </div>
          ` : ''}

          ${passed ? `
            <div class="row gap-2 reveal-up">
              <button type="button" class="btn-secondary" data-action="practice-vocab-retry">Ещё раз</button>
              <button type="button" class="btn-primary" style="flex:1;" data-action="close-practice-vocab">Готово</button>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderRefreshUnitModal(skipAnim = false) {
  if (!refreshUnitModalOpen) return '';
  const animCls = skipAnim ? ' no-anim' : '';
  const uid = state.activeLessonId;
  const meta = getUnitMeta(uid);
  const prog = getUnitProgress(uid);
  const isMastered = prog.status === 'mastered';
  const isReview = prog.status === 'review';
  const isInProgress = prog.status === 'in_progress';
  const hasProgress = Boolean(
    prog.status !== 'new' ||
    prog.generatedContent ||
    prog.customVocab ||
    prog.checkFeedback ||
    (prog.warmupHistory && prog.warmupHistory.length) ||
    (prog.dialogueMessages && prog.dialogueMessages.length) ||
    (prog.chatVocab && prog.chatVocab.length)
  );
  let statusBadgeHtml = '';
  if (isMastered) {
    statusBadgeHtml = `<span class="row gap-1 muted" style="font-size:12px;"><span class="dot dot-ok"></span>Усвоен</span>`;
  } else if (isReview) {
    statusBadgeHtml = `<span class="row gap-1 muted" style="font-size:12px;"><span class="dot dot-warn"></span>Повтор</span>`;
  } else if (isInProgress) {
    statusBadgeHtml = `<span class="row gap-1 ice" style="font-size:12px;"><span class="dot dot-ice"></span>Шаг ${Math.max(1, Math.min(3, prog.step || 1))}/3</span>`;
  }
  return `
    <div class="sheet-backdrop${animCls}" data-action="close-refresh-unit">
      <div class="glass-sheet${animCls}">
        <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
        <div class="col gap-3">
          <div class="row-between">
            <div class="title-md">Unit ${meta?.id || ''}</div>
            ${statusBadgeHtml}
          </div>
          <div class="muted" style="font-size:13.5px; line-height:1.45;">
            Можно обновить задания под свежие ошибки, отметить юнит вручную или полностью сбросить его прогресс и статус.
          </div>
          <button type="button" class="btn-primary w-full" data-action="confirm-refresh-unit" ${state.busy ? 'disabled' : ''}>
            ${state.busy ? 'Обновляю…' : 'Обновить задания и диалог'}
          </button>
          <div class="row gap-2">
            <button type="button" class="btn-secondary" data-action="close-refresh-unit">Закрыть</button>
            ${isMastered ? `
              <button type="button" class="btn-secondary" style="flex:1;" data-action="unmark-unit-mastered" ${state.busy ? 'disabled' : ''}>Снять зачёт</button>
            ` : `
              <button type="button" class="btn-secondary" style="flex:1;" data-action="mark-unit-mastered" ${state.busy ? 'disabled' : ''}>Засчитать юнит</button>
            `}
          </div>
          ${hasProgress ? `
            <button type="button" class="btn-secondary w-full" style="color:var(--dot-err);" data-action="reset-unit-full" ${state.busy ? 'disabled' : ''}>Сбросить юнит полностью</button>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderVerbsModal(skipAnim = false) {
  if (!verbsModalOpen) return '';
  const animCls = skipAnim ? ' no-anim' : '';
  const q = verbsSearch.trim().toLowerCase();
  const focusV2 = Number(state.activeLessonId) <= 12;
  const filtered = q
    ? IRREGULAR_VERBS.filter((v) =>
        v.v1.toLowerCase().includes(q) ||
        v.v2.toLowerCase().includes(q) ||
        v.v3.toLowerCase().includes(q) ||
        v.ru.toLowerCase().includes(q)
      )
    : IRREGULAR_VERBS;

  return `
    <div class="sheet-backdrop${animCls}" data-action="close-verbs">
      <div class="glass-sheet${animCls}">
        <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
        <div class="col gap-3">
          <div class="row-between">
            <div class="row gap-2">
              <div class="title-md">Неправильные глаголы</div>
              <span class="muted tabular" style="font-size:11.5px;">${filtered.length}</span>
            </div>
            <button type="button" class="btn-icon" style="width:28px;height:28px;" data-action="close-verbs" aria-label="Закрыть">${ICONS.close}</button>
          </div>

          <input
            id="verbsSearchInput"
            class="field"
            type="search"
            placeholder="Поиск глагола"
            value="${esc(verbsSearch)}"
            data-action="verbs-search"
          />

          <div class="verbs-head">
            <span>V1</span>
            <span class="${focusV2 ? 'ice' : ''}">V2</span>
            <span class="${!focusV2 ? 'ice' : ''}">V3</span>
            <span></span>
          </div>

          <div class="verbs-list">
            ${filtered.length > 0 ? filtered.map((v) => `
              <button type="button" class="glass-inset verb-row" data-action="speak-text" data-text="${esc(`${v.v1}, ${v.v2}, ${v.v3}`)}">
                <div class="verb-forms">
                  <span style="font-weight:500; color:#fff;">${esc(v.v1)}</span>
                  <span class="${focusV2 ? 'ice' : ''}" style="${focusV2 ? 'font-weight:600;' : 'color:var(--text-secondary);'}">${esc(v.v2)}</span>
                  <span class="${!focusV2 ? 'ice' : ''}" style="${!focusV2 ? 'font-weight:600;' : 'color:var(--text-secondary);'}">${esc(v.v3)}</span>
                  <span class="muted row" style="justify-content:flex-end;">${ICONS.volume}</span>
                </div>
                <div class="muted" style="font-size:11.5px;">${esc(v.ru)}</div>
              </button>
            `).join('') : `<div class="muted" style="text-align:center; padding:18px 0; font-size:13px;">Ничего не найдено</div>`}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderToast() {
  const toastRoot = document.getElementById('toast-root');
  if (!toastRoot) return;
  if (!state.toast) {
    toastRoot.innerHTML = '';
    return;
  }
  const existing = toastRoot.querySelector('.toast');
  if (existing && Number(existing.dataset.toastId) === state.toast.id && state.toast.closing) {
    existing.classList.add('closing');
    return;
  }
  const dotCls = state.toast.kind === 'err' ? 'dot-err' : state.toast.kind === 'warn' ? 'dot-warn' : 'dot-ok';
  toastRoot.innerHTML = `
    <div class="glass toast${state.toast.closing ? ' closing' : ''}" data-toast-id="${state.toast.id || 0}">
      <span class="dot ${dotCls}"></span>
      <span>${esc(state.toast.message)}</span>
    </div>
  `;
}

function collectNewMsgIds(feedKey, msgs) {
  const prev = seenMsgIds[feedKey];
  const nextSet = new Set((msgs || []).map((m) => m.id));
  const fresh = new Set();
  if (prev) {
    for (const id of nextSet) {
      if (!prev.has(id)) fresh.add(id);
    }
  }
  seenMsgIds[feedKey] = nextSet;
  return fresh;
}

export function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!state.ready) {
    root.innerHTML = `<main class="screen" style="justify-content:center; align-items:center;"><div class="typing"><span></span><span></span><span></span></div></main>`;
    renderDock();
    return;
  }

  // Save active input drafts keyed strictly by the DOM element's own data-draft-key
  // (never by mutated state indices, so advancing to the next question can never leak prior text)
  root.querySelectorAll('textarea[data-draft-key]').forEach((ta) => {
    chatDrafts[ta.dataset.draftKey] = ta.value;
  });

  // Save chat scroll position before DOM update so toggling fixes never jumps scroll
  const prevChatScroll = document.getElementById('chatScroll');
  const prevChatScrollTop = prevChatScroll ? prevChatScroll.scrollTop : 0;
  const prevChatWasNearBottom = prevChatScroll
    ? (prevChatScroll.scrollHeight - prevChatScroll.scrollTop - prevChatScroll.clientHeight) < 80
    : true;
  const prevVocabRail = root.querySelector('.vocab-rail');
  const prevVocabRailLeft = prevVocabRail ? prevVocabRail.scrollLeft : 0;

  // Preserve search focus if user is actively typing in course or verbs search
  const wasSearchFocused = document.activeElement?.id === 'courseSearchInput';
  const searchSelStart = wasSearchFocused ? document.activeElement.selectionStart : null;
  const wasVerbsSearchFocused = document.activeElement?.id === 'verbsSearchInput';
  const verbsSearchSelStart = wasVerbsSearchFocused ? document.activeElement.selectionStart : null;

  const skipScheduleAnim = wasScheduleOpen && state.scheduleModalOpen;
  const skipAskAnim = wasAskOpen && state.askOpen;
  const skipAddVocabAnim = wasAddVocabOpen && addVocabModalOpen;
  const skipPracticeVocabAnim = wasPracticeVocabOpen && Boolean(practiceVocab);
  const skipRefreshUnitAnim = wasRefreshUnitOpen && refreshUnitModalOpen;
  const skipVerbsAnim = wasVerbsOpen && verbsModalOpen;

  const viewChanged = lastRenderedView !== null && lastRenderedView !== state.view;
  const isFirstRender = lastRenderedView === null;
  const hadStepTransition = state.stepTransition !== 'none';
  const navAnimMap = {
    forward: ' screen-forward',
    back: ' screen-back',
    'tab-right': ' screen-tab-right',
    'tab-left': ' screen-tab-left',
    none: ''
  };
  const screenAnim = viewChanged ? (navAnimMap[state.navTransition] || '') : '';
  const animCards = viewChanged || isFirstRender;
  const headerAnim = viewChanged;
  const stepAnim = state.stepTransition === 'next'
    ? ' step-next'
    : state.stepTransition === 'prev'
      ? ' step-prev'
      : '';

  // Segmented control transitions
  const segMap = { course: 0, vocab: 1 };
  const studyTabChanged = !viewChanged && state.view === 'study' && lastStudyTab !== state.studyTab;
  const prevStudySeg = studyTabChanged ? (segMap[lastStudyTab] ?? 0) : (segMap[state.studyTab] ?? 0);

  const curViewingWeek = state.scheduleModalWeek || getCurrentWeekType();
  const weekChanged = skipScheduleAnim && lastScheduleWeek !== null && lastScheduleWeek !== curViewingWeek;
  const prevWeekSeg = weekChanged ? (lastScheduleWeek === 'lower' ? 1 : 0) : (curViewingWeek === 'lower' ? 1 : 0);

  const curCardMode = state.cardSession?.mode === 'flip' ? 'flip' : 'write';
  const cardModeChanged = !viewChanged && state.view === 'cards' && lastCardMode !== curCardMode;
  const prevCardModeSeg = cardModeChanged ? (lastCardMode === 'flip' ? 1 : 0) : (curCardMode === 'flip' ? 1 : 0);

  // Collect newly appended chat messages (including optimistic pending bubble) so only new bubbles animate
  let newMsgIds = new Set();
  if (state.view === 'lesson') {
    const prog = getUnitProgress(state.activeLessonId);
    const list = [...(prog.dialogueMessages || [])];
    if (state.pendingChatMsg?.key === `unit-${state.activeLessonId}`) list.push(state.pendingChatMsg);
    newMsgIds = collectNewMsgIds(`unit-${state.activeLessonId}`, list);
  }

  const typingFresh = state.busy && !wasBusy;

  const viewOpts = {
    skipScheduleAnim,
    screenAnim,
    animCards,
    headerAnim,
    stepAnim,
    studyTabChanged,
    prevStudySeg,
    weekChanged,
    prevWeekSeg,
    prevCardModeSeg,
    newMsgIds,
    typingFresh,
    goalJustHit,
    composerEnter: viewChanged || hadStepTransition
  };

  let mainHtml = '';
  switch (state.view) {
    case 'day': mainHtml = renderDayView(viewOpts); break;
    case 'study': mainHtml = renderStudyView(viewOpts); break;
    case 'lesson': mainHtml = renderLessonView(viewOpts); break;
    case 'diagnostic': mainHtml = renderDiagnosticView(viewOpts); break;
    case 'drill': mainHtml = renderDrillView(viewOpts); break;
    case 'cards': mainHtml = renderCardsView(viewOpts); break;
    case 'progress': mainHtml = renderProgressView(viewOpts); break;
    case 'settings': mainHtml = renderSettingsView(viewOpts); break;
    default: mainHtml = renderDayView(viewOpts);
  }

  root.innerHTML = `
    ${mainHtml}
    ${renderAskSheet(skipAskAnim)}
    ${renderAddVocabModal(skipAddVocabAnim)}
    ${renderPracticeVocabModal(skipPracticeVocabAnim)}
    ${renderRefreshUnitModal(skipRefreshUnitAnim)}
    ${renderVerbsModal(skipVerbsAnim)}
  `;

  renderDock();

  // Animate any segmented control pill smoothly to its target index on next frame
  const segIndicators = root.querySelectorAll('.seg-indicator[data-seg-to]');
  if (segIndicators.length) {
    requestAnimationFrame(() => {
      segIndicators.forEach((ind) => {
        ind.style.setProperty('--seg-idx', ind.dataset.segTo);
      });
    });
  }

  // Consume one-shot transient animation flags
  lastRenderedView = state.view;
  lastStudyTab = state.studyTab;
  lastCardMode = curCardMode;
  lastScheduleWeek = state.scheduleModalOpen ? curViewingWeek : null;
  state.navTransition = 'none';
  state.stepTransition = 'none';
  state.calAnimDir = null;
  state.lastGymAnimDate = null;
  state.scheduleDayAnim = false;
  goalJustHit = false;
  wasBusy = Boolean(state.busy);

  wasScheduleOpen = Boolean(state.view === 'day' && state.scheduleModalOpen);
  wasAskOpen = Boolean(state.askOpen);
  wasAddVocabOpen = Boolean(addVocabModalOpen);
  wasPracticeVocabOpen = Boolean(practiceVocab);
  wasRefreshUnitOpen = Boolean(refreshUnitModalOpen);
  wasVerbsOpen = Boolean(verbsModalOpen);

  // Restore unsent drafts cleanly for matching data-draft-key elements & auto-size all textareas
  root.querySelectorAll('textarea[data-draft-key]').forEach((ta) => {
    const key = ta.dataset.draftKey;
    if (chatDrafts[key] && !ta.value) {
      ta.value = chatDrafts[key];
    }
  });
  root.querySelectorAll('textarea').forEach(autoSizeTextarea);

  // Restore search focus
  if (wasSearchFocused) {
    const searchEl = document.getElementById('courseSearchInput');
    if (searchEl) {
      searchEl.focus();
      if (searchSelStart !== null) searchEl.setSelectionRange(searchSelStart, searchSelStart);
    }
  }
  if (wasVerbsSearchFocused) {
    const verbsSearchEl = document.getElementById('verbsSearchInput');
    if (verbsSearchEl) {
      verbsSearchEl.focus();
      if (verbsSearchSelStart !== null) verbsSearchEl.setSelectionRange(verbsSearchSelStart, verbsSearchSelStart);
    }
  }

  // Auto-scroll chat container & ask sheet (keep latest AI message visible above keyboard)
  const askFeed = document.getElementById('askFeed');
  if (askFeed) askFeed.scrollTop = askFeed.scrollHeight;

  const vocabRail = root.querySelector('.vocab-rail');
  if (vocabRail && prevVocabRailLeft > 0) {
    vocabRail.scrollLeft = prevVocabRailLeft;
  }

  const chatScroll = document.getElementById('chatScroll');
  if (chatScroll) {
    if (window.scrollY !== 0) window.scrollTo(0, 0);
    const hasNewContent = newMsgIds.size > 0 || typingFresh;
    if (viewChanged || hadStepTransition) {
      chatScroll.scrollTop = chatScroll.scrollHeight;
    } else if (hasNewContent || (prevChatWasNearBottom && state.busy)) {
      // Restore prior scroll position first, then glide smoothly down to the new bubble like Telegram
      chatScroll.scrollTop = prevChatScrollTop;
      requestAnimationFrame(() => {
        chatScroll.scrollTo({ top: chatScroll.scrollHeight, behavior: 'smooth' });
      });
    } else if (prevChatWasNearBottom) {
      chatScroll.scrollTop = chatScroll.scrollHeight;
    } else {
      chatScroll.scrollTop = prevChatScrollTop;
    }
  }
}

// ============================================================
// Event Delegation (Clicks, Inputs, Forms)
// ============================================================
export function bindEvents() {
  const root = document.getElementById('app');
  const dockRoot = document.getElementById('dock-root');

  const handleActionClick = async (e) => {
    if (performance.now() < justDraggedUntil) return;
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    try {
      if (action === 'nav') {
        if (isRecordingActive() || state.voiceRec) {
          cancelRecording();
          state.voiceRec = null;
        }
        navigate(el.dataset.view, { studyTab: el.dataset.studyTab });
        return;
      }

      if (action === 'go-back') {
        if (isRecordingActive() || state.voiceRec) {
          cancelRecording();
          state.voiceRec = null;
        }
        const fallback = el.dataset.fallback || 'day';
        const fallbackStudyTab = el.dataset.studyTab;
        triggerBack(() => navigate(fallback, { studyTab: fallbackStudyTab, transition: 'back' }));
        return;
      }

      if (action === 'open-ask') {
        flushPendingSheetClose();
        state.askOpen = true;
        pushRouteState(currentRouteSnap('ask'));
        notify();
        setTimeout(() => document.getElementById('askInput')?.focus(), 140);
        return;
      }

      if (action === 'close-ask') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        closeSheetAnimated(() => {
          state.askOpen = false;
          if (history.state?.modal === 'ask') popHistorySilently(1);
          notify();
        });
        return;
      }

      if (action === 'ask-shortcut') {
        const q = el.dataset.q || '';
        const input = document.getElementById('askInput');
        if (q.endsWith(' ')) {
          if (input) {
            input.value = q;
            autoSizeTextarea(input);
            input.focus();
            const len = input.value.length;
            input.setSelectionRange?.(len, len);
          }
        } else {
          await handleAskSubmit(q);
        }
        return;
      }

      // Day & Mini-calendar
      if (action === 'schedule-day') {
        if (el.dataset.active === '1') return;
        state.scheduleDayView = el.dataset.day === 'tomorrow' ? 'tomorrow' : 'today';
        state.scheduleDayDate = todayKey();
        state.scheduleDayAnim = true;
        notify();
        return;
      }

      if (action === 'toggle-gym-date') {
        await toggleGymDate(el.dataset.date);
        return;
      }

      if (action === 'toggle-cal-expand') {
        state.calExpanded = !state.calExpanded;
        if (!state.calExpanded) state.calMonthOffset = 0;
        state.calAnimDir = 'toggle';
        notify();
        return;
      }

      if (action === 'cal-prev') {
        state.calMonthOffset -= 1;
        state.calAnimDir = 'prev';
        notify();
        return;
      }

      if (action === 'cal-next') {
        if (state.calMonthOffset < 0) {
          state.calMonthOffset += 1;
          state.calAnimDir = 'next';
        }
        notify();
        return;
      }

      // Schedule Modal & Editor
      if (action === 'open-schedule-modal') {
        flushPendingSheetClose();
        state.scheduleModalOpen = true;
        state.scheduleEditItem = null;
        pushRouteState(currentRouteSnap('schedule'));
        notify();
        return;
      }

      if (action === 'close-schedule-modal') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        const popCount = history.state?.modal === 'scheduleEdit' ? 2 : history.state?.modal === 'schedule' ? 1 : 0;
        closeSheetAnimated(() => {
          state.scheduleModalOpen = false;
          state.scheduleEditItem = null;
          if (popCount > 0) popHistorySilently(popCount);
          notify();
        });
        return;
      }

      if (action === 'view-week') {
        state.scheduleModalWeek = el.dataset.week;
        notify();
        return;
      }

      if (action === 'toggle-current-week') {
        state.scheduleModalWeek = null;
        await toggleCurrentWeekType();
        showToast('Текущая неделя переключена');
        return;
      }

      if (action === 'reset-schedule') {
        await resetDefaultSchedule();
        showToast('Расписание БЭН-26-6-2 восстановлено');
        return;
      }

      if (action === 'add-pair') {
        state.scheduleEditItem = { day: 1, week: 'both', start: '09:00', end: '10:35', title: '', kind: 'Практика', room: '' };
        pushRouteState(currentRouteSnap('scheduleEdit'));
        notify();
        return;
      }

      if (action === 'edit-pair') {
        const found = state.schedule.find((p) => p.id === el.dataset.id);
        if (found) {
          state.scheduleEditItem = { ...found };
          pushRouteState(currentRouteSnap('scheduleEdit'));
          notify();
        }
        return;
      }

      if (action === 'cancel-edit-pair') {
        if (history.state?.modal === 'scheduleEdit') {
          triggerBack(() => {
            state.scheduleEditItem = null;
            notify();
          });
        } else {
          state.scheduleEditItem = null;
          notify();
        }
        return;
      }

      if (action === 'delete-pair') {
        state.scheduleEditItem = null;
        if (history.state?.modal === 'scheduleEdit') popHistorySilently(1);
        await deleteScheduleItem(el.dataset.id);
        showToast('Пара удалена');
        return;
      }

      // Study & Units
      if (action === 'study-tab') {
        state.studyTab = el.dataset.tab;
        pushRouteState(currentRouteSnap(null), { replace: true });
        notify();
        return;
      }

      if (action === 'open-unit') {
        const uid = Number(el.dataset.unit);
        const prog = getUnitProgress(uid);
        const content = getUnitContent(uid);
        state.vocabStripExpanded = false;
        state.peekVocabEn = null;
        const shouldSetActive = prog.status === 'in_progress' || prog.status === 'review';
        navigate('lesson', { unitId: uid, setActive: shouldSetActive });
        if (content && prog.status !== 'new') ensureFreshUnitVocab(uid);
        if (content && Math.max(1, Math.min(3, prog.step || 1)) === 3) ensureReviewVocabForDialogue(uid);
        return;
      }

      if (action === 'lesson-step') {
        if (isRecordingActive() || state.voiceRec) {
          cancelRecording();
          state.voiceRec = null;
        }
        const s = Math.max(1, Math.min(3, Number(el.dataset.step) || 1));
        const uid = state.activeLessonId;
        const prog = getUnitProgress(uid);
        const content = getUnitContent(uid);
        if (!content) return;
        const prevStep = Math.max(1, Math.min(3, prog.step || 1));
        state.vocabStripExpanded = false;
        state.peekVocabEn = null;
        state.stepTransition = s > prevStep ? 'next' : s < prevStep ? 'prev' : 'none';
        const patch = { step: s };
        if (prog.status === 'new') patch.status = 'in_progress';
        if (s === 3 && content && (!prog.dialogueMessages || prog.dialogueMessages.length === 0)) {
          patch.dialogueMessages = [{ id: `open-${Date.now()}`, role: 'ai', text: content.dialogue.openingLine, ts: Date.now() }];
        }
        await saveUnitProgress(uid, patch);
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (s === 1 && prog.status !== 'new') ensureFreshUnitVocab(uid);
        if (s === 3) ensureReviewVocabForDialogue(uid);
        return;
      }

      if (action === 'peek-chat-vocab') {
        const en = String(el.dataset.en || '').trim();
        if (!en) return;
        const opening = state.peekVocabEn !== en;
        state.peekVocabEn = opening ? en : null;
        state.vocabStripExpanded = false;
        if (opening) speakEnglish(en, { el });
        notify();
        return;
      }

      if (action === 'toggle-vocab-strip') {
        state.vocabStripExpanded = !state.vocabStripExpanded;
        state.peekVocabEn = null;
        notify();
        return;
      }

      if (action === 'toggle-chat-vocab') {
        const uid = Number(el.dataset.unit || state.activeLessonId);
        const en = String(el.dataset.en || '').trim();
        const ru = String(el.dataset.ru || '').trim();
        const example = String(el.dataset.example || '').trim();
        if (!uid || !en) return;
        const prog = getUnitProgress(uid);
        const list = [...(prog.chatVocab || [])];
        const existingIdx = list.findIndex((c) => isVocabSimilar(c.en, en));
        if (existingIdx >= 0) {
          if (list[existingIdx].used) return;
          list.splice(existingIdx, 1);
          await saveUnitProgress(uid, { chatVocab: list });
          return;
        }
        if (list.length >= 3) {
          showToast('В чат лучше брать 2–3 слова', 'warn');
          return;
        }
        list.push({ en, ru, example, used: false, sentence: '' });
        await saveUnitProgress(uid, {
          chatVocab: list,
          status: prog.status === 'new' ? 'in_progress' : prog.status
        });
        return;
      }

      if (action === 'refresh-unit-vocab') {
        const uid = Number(el.dataset.unit || state.activeLessonId);
        if (!uid || state.vocabRefreshingUnit === uid || state.busy) return;
        const meta = getUnitMeta(uid);
        const content = getUnitContent(uid);
        if (!meta) return;
        const prog = getUnitProgress(uid);
        state.vocabRefreshingUnit = uid;
        notify();
        try {
          const prev = getUnitVocab(uid);
          const fresh = await generateFreshUnitVocab(meta, {
            count: 3,
            excludeItems: prev,
            formula: content?.formula || ''
          });
          if (fresh.length > 0) {
            autoDedupedUnits.add(uid);
            const keptUsed = (prog.chatVocab || []).filter((c) => c.used);
            await saveUnitProgress(uid, { customVocab: fresh, chatVocab: keptUsed });
            showToast(`Подобрано новых слов: ${fresh.length}`);
          } else {
            showToast('Не удалось подобрать новые слова', 'warn');
          }
        } finally {
          if (state.vocabRefreshingUnit === uid) {
            state.vocabRefreshingUnit = null;
            notify();
          }
        }
        return;
      }

      if (action === 'generate-unit') {
        const uid = Number(el.dataset.unit);
        const meta = getUnitMeta(uid);
        state.busy = true;
        notify();
        try {
          const generated = await generateUnitOnDemand(meta);
          state.stepTransition = 'next';
          await saveUnitProgress(uid, { generatedContent: generated, status: 'in_progress', step: 1 });
          showToast(`Unit ${uid} собран`);
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }

      if (action === 'warmup-next') {
        const uid = state.activeLessonId;
        const prog = getUnitProgress(uid);
        const curIdx = prog.warmupIdx || 0;
        const nextIdx = curIdx + 1;
        chatDrafts[`step3-${uid}-${curIdx}`] = '';
        chatDrafts[`step3-${uid}-${nextIdx}`] = '';
        const ta = document.querySelector('#step3Form textarea[name="answer"]');
        if (ta) ta.value = '';
        state.stepTransition = 'next';
        await saveUnitProgress(uid, { warmupIdx: nextIdx });
        return;
      }

      if (action === 'toggle-fix') {
        const id = el.dataset.id;
        state.expandedFixes[id] = !state.expandedFixes[id];
        notify();
        return;
      }

      if (action === 'explain-fix') {
        const msgId = el.dataset.msgId;
        const prog = getUnitProgress(state.activeLessonId);
        const msg = (prog.dialogueMessages || []).find((m) => String(m.id) === String(msgId));
        if (msg && msg.correction) {
          flushPendingSheetClose();
          state.askOpen = true;
          pushRouteState(currentRouteSnap('ask'));
          const q = `Разбери целиком эту правку по шагам.\nМой ответ: "${msg.text}"\nПравильно: "${msg.correction.better || ''}"${msg.correction.explanationRu ? `\nКраткая заметка: ${msg.correction.explanationRu}` : ''}\nОбъясни каждое изменение простыми словами и дай 2 коротких примера уровня A2.`;
          handleAskSubmit(q);
        }
        return;
      }

      if (action === 'explain-warmup') {
        const uid = state.activeLessonId;
        const prog = getUnitProgress(uid);
        const content = getUnitContent(uid);
        const warmups = content?.warmups || [];
        const idx = Math.min(prog.warmupIdx || 0, Math.max(0, warmups.length - 1));
        const promptRu = warmups[idx] || '';
        const latest = (prog.warmupHistory || [])[idx];
        if (latest) {
          flushPendingSheetClose();
          state.askOpen = true;
          pushRouteState(currentRouteSnap('ask'));
          const q = `Разбери целиком мой ответ на прогреве.\nЗадание: "${promptRu}"\nМой ответ: "${latest.answer || ''}"\nПравильно: "${latest.better || ''}"\nОбъясни каждое изменение простыми словами и дай 2 коротких примера уровня A2.`;
          handleAskSubmit(q);
        }
        return;
      }

      if (action === 'open-verbs') {
        flushPendingSheetClose();
        verbsModalOpen = true;
        pushRouteState(currentRouteSnap('verbs'));
        notify();
        return;
      }

      if (action === 'close-verbs') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        closeSheetAnimated(() => {
          verbsModalOpen = false;
          if (history.state?.modal === 'verbs') popHistorySilently(1);
          notify();
        });
        return;
      }

      if (action === 'finish-unit-dialogue') {
        const uid = state.activeLessonId;
        const meta = getUnitMeta(uid);
        const content = getUnitContent(uid);
        const prog = getUnitProgress(uid);
        const target = content?.dialogue?.targetCount || 3;
        const goalCount = prog.goalCount || 0;
        const goalDone = goalCount >= target;
        const userTurns = (prog.dialogueMessages || []).filter((m) => m.role === 'user').length;
        state.busy = true;
        notify();
        try {
          const res = await summarizeUnitDialogue(meta, prog.dialogueMessages || [], {
            goalLabel: content?.dialogue?.goalLabel || meta?.title,
            goalCount,
            target
          });
          // Allow deep model mastery verdict either when goalDone OR after 5+ substantive turns verified on full transcript
          const verdict = (goalDone || userTurns >= 5) && res.verdict === 'mastered' ? 'mastered' : 'review';
          const syncedGoal = verdict === 'mastered' ? Math.max(goalCount, target) : goalCount;
          state.busy = false;
          await saveUnitProgress(uid, { status: verdict, goalCount: syncedGoal, summary: { ...res, verdict } });
          if (res.resolvedErrorTags?.length) {
            await resolveErrorsByTags(res.resolvedErrorTags, { full: true });
          }
          await updateLearnerProfile({
            grammarLevel: res.grammarLevel || state.meta.learnerProfile.grammarLevel,
            vocabLevel: res.vocabLevel || state.meta.learnerProfile.vocabLevel,
            overallLevel: res.overallLevel || state.meta.learnerProfile.overallLevel
          });
          showToast(verdict === 'mastered' ? `Unit ${uid} усвоен` : 'Нужно ещё немного практики');
        } finally {
          if (state.busy) {
            state.busy = false;
            notify();
          }
        }
        return;
      }

      if (action === 'mark-unit-mastered') {
        const uid = state.activeLessonId;
        const prog = getUnitProgress(uid);
        const nextSummary = prog.summary ? { ...prog.summary, verdict: 'mastered' } : null;
        if (refreshUnitModalOpen) {
          refreshUnitModalOpen = false;
          if (history.state?.modal === 'refreshUnit') popHistorySilently(1);
        }
        await saveUnitProgress(uid, { status: 'mastered', summary: nextSummary });
        showToast(`Unit ${uid} засчитан`);
        return;
      }

      if (action === 'unmark-unit-mastered') {
        const uid = state.activeLessonId;
        const prog = getUnitProgress(uid);
        const nextSummary = prog.summary ? { ...prog.summary, verdict: 'review' } : null;
        const nextStatus = (prog.summary || prog.dialogueMessages?.length || prog.warmupHistory?.length) ? 'review' : 'new';
        if (refreshUnitModalOpen) {
          refreshUnitModalOpen = false;
          if (history.state?.modal === 'refreshUnit') popHistorySilently(1);
        }
        await saveUnitProgress(uid, { status: nextStatus, summary: nextSummary });
        showToast(`Зачёт с Unit ${uid} снят`);
        return;
      }

      if (action === 'reset-unit-full') {
        const uid = Number(el.dataset.unit || state.activeLessonId);
        if (!uid) return;
        if (refreshUnitModalOpen) {
          refreshUnitModalOpen = false;
          if (history.state?.modal === 'refreshUnit') popHistorySilently(1);
        }
        delete chatDrafts[`step1-${uid}`];
        delete chatDrafts[`unit-${uid}`];
        for (const k of Object.keys(chatDrafts)) {
          if (k.startsWith(`step3-${uid}-`)) delete chatDrafts[k];
        }
        delete seenMsgIds[`unit-${uid}`];
        autoDedupedUnits.delete(uid);
        await resetUnitProgress(uid);
        showToast(`Unit ${uid} сброшен`);
        navigate('study', { studyTab: 'course', transition: 'back' });
        return;
      }

      if (action === 'dismiss-error') {
        const tag = el.dataset.tag || '';
        if (tag) {
          await resolveErrorsByTags([tag], { full: true });
          showToast('Пробел закрыт');
        }
        return;
      }

      if (action === 'reset-unit-dialogue') {
        const uid = state.activeLessonId;
        const content = getUnitContent(uid);
        const prog = getUnitProgress(uid);
        const resetChatVocab = (prog.chatVocab || []).map((c) => ({ ...c, used: false, sentence: '' }));
        const rev = pickReviewVocabForUnit(uid);
        await saveUnitProgress(uid, {
          dialogueMessages: [{ id: `open-${Date.now()}`, role: 'ai', text: content.dialogue.openingLine, ts: Date.now() }],
          goalCount: 0,
          chatVocab: resetChatVocab,
          reviewVocabId: rev ? rev.id : null,
          reviewVocabUsed: false,
          summary: null
        });
        return;
      }

      if (action === 'open-refresh-unit') {
        flushPendingSheetClose();
        refreshUnitModalOpen = true;
        pushRouteState(currentRouteSnap('refreshUnit'));
        notify();
        return;
      }

      if (action === 'close-refresh-unit') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        closeSheetAnimated(() => {
          refreshUnitModalOpen = false;
          if (history.state?.modal === 'refreshUnit') popHistorySilently(1);
          notify();
        });
        return;
      }

      if (action === 'confirm-refresh-unit') {
        const uid = state.activeLessonId;
        const meta = getUnitMeta(uid);
        const prevContent = getUnitContent(uid);
        state.busy = true;
        notify();
        try {
          const generated = await generateUnitOnDemand(meta, { refresh: true, previousContent: prevContent });
          refreshUnitModalOpen = false;
          if (history.state?.modal === 'refreshUnit') popHistorySilently(1);
          // Clear stale drafts for this unit
          delete chatDrafts[`step1-${uid}`];
          delete chatDrafts[`unit-${uid}`];
          for (const k of Object.keys(chatDrafts)) {
            if (k.startsWith(`step3-${uid}-`)) delete chatDrafts[k];
          }
          state.busy = false;
          state.stepTransition = 'next';
          await saveUnitProgress(uid, {
            generatedContent: generated,
            customVocab: null,
            chatVocab: [],
            reviewVocabId: null,
            reviewVocabUsed: false,
            status: 'in_progress',
            step: 1,
            checkAnswer: '',
            checkFeedback: null,
            warmupIdx: 0,
            warmupHistory: [],
            dialogueMessages: [],
            goalCount: 0,
            summary: null
          });
          showToast(`Unit ${uid} обновлён под новые ошибки`);
        } finally {
          if (state.busy) {
            state.busy = false;
            notify();
          }
        }
        return;
      }

      // Speech & Vocabulary / Flashcards
      if (action === 'start-voice') {
        if (state.busy) return;
        if (!isRecordingSupported()) {
          showToast('Запись голоса не поддерживается в этом браузере', 'warn');
          return;
        }
        stopSpeaking();
        await startRecording({
          onTick: (sec) => {
            if (state.voiceRec) state.voiceRec.sec = sec;
            const timerEl = document.getElementById('voiceRecTimer');
            if (timerEl) timerEl.textContent = formatRecTime(sec);
          },
          onMaxDuration: async () => {
            if (!state.voiceRec?.active) return;
            try {
              const audio = await stopRecording();
              state.voiceRec = null;
              if (audio.base64) {
                await submitUnitDialogueTurn({ audioInput: audio });
              } else {
                notify();
              }
            } catch (err) {
              state.voiceRec = null;
              notify();
              showToast(err.message || 'Ошибка записи', 'err');
            }
          }
        });
        state.voiceRec = { active: true, sec: 0 };
        notify();
        return;
      }

      if (action === 'cancel-voice') {
        cancelRecording();
        state.voiceRec = null;
        notify();
        return;
      }

      if (action === 'send-voice') {
        if (state.busy) return;
        unlockPlayback();
        const audio = await stopRecording();
        state.voiceRec = null;
        if (!audio.base64) {
          notify();
          showToast('Запись слишком короткая', 'warn');
          return;
        }
        await submitUnitDialogueTurn({ audioInput: audio });
        return;
      }

      if (action === 'speak-text') {
        speakEnglish(el.dataset.text || '', { el });
        return;
      }

      if (action === 'set-tts-voice') {
        const voice = String(el.dataset.voice || 'Puck').trim();
        speakEnglish('Hey! Sounds much more natural now, right?', { voice });
        await saveMeta({ ttsVoice: voice });
        return;
      }

      if (action === 'save-vocab') {
        const res = await addVocabItem({
          en: el.dataset.en,
          ru: el.dataset.ru,
          example: el.dataset.example,
          unitId: el.dataset.unit ? Number(el.dataset.unit) : null
        });
        showToast(res.duplicate ? 'Уже в словаре' : 'Добавлено в словарь');
        return;
      }

      if (action === 'learn-vocab') {
        const res = await addVocabItem({
          en: el.dataset.en,
          ru: el.dataset.ru,
          example: el.dataset.example,
          unitId: el.dataset.unit ? Number(el.dataset.unit) : null
        });
        const item = res.item;
        if (!item) return;
        flushPendingSheetClose();
        delete chatDrafts[`vocab-practice-${item.id}`];
        practiceVocab = { id: item.id, answer: '', feedback: null, showExample: false };
        pushRouteState(currentRouteSnap('practiceVocab'));
        notify();
        setTimeout(() => document.getElementById('practiceVocabInput')?.focus(), 160);
        return;
      }

      if (action === 'practice-vocab') {
        const id = el.dataset.id;
        const item = (state.vocab || []).find((v) => v.id === id);
        if (!item) return;
        flushPendingSheetClose();
        delete chatDrafts[`vocab-practice-${item.id}`];
        practiceVocab = { id: item.id, answer: '', feedback: null, showExample: false };
        pushRouteState(currentRouteSnap('practiceVocab'));
        notify();
        setTimeout(() => document.getElementById('practiceVocabInput')?.focus(), 160);
        return;
      }

      if (action === 'close-practice-vocab') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        closeSheetAnimated(() => {
          practiceVocab = null;
          if (history.state?.modal === 'practiceVocab') popHistorySilently(1);
          notify();
        });
        return;
      }

      if (action === 'toggle-practice-example') {
        if (practiceVocab) {
          const ta = document.getElementById('practiceVocabInput');
          if (ta) practiceVocab.answer = ta.value;
          practiceVocab.showExample = !practiceVocab.showExample;
          notify();
        }
        return;
      }

      if (action === 'practice-vocab-retry') {
        if (practiceVocab) {
          delete chatDrafts[`vocab-practice-${practiceVocab.id}`];
          practiceVocab.answer = '';
          practiceVocab.feedback = null;
          notify();
          setTimeout(() => document.getElementById('practiceVocabInput')?.focus(), 60);
        }
        return;
      }

      if (action === 'save-unit-vocab-all') {
        const uid = Number(el.dataset.unit || state.activeLessonId);
        const items = getUnitVocab(uid).map((v) => ({ ...v, unitId: uid }));
        const count = await addVocabBatch(items);
        showToast(count > 0 ? `Добавлено фраз: ${count}` : 'Все фразы уже в словаре');
        return;
      }

      if (action === 'remove-vocab') {
        await removeVocabItem(el.dataset.id);
        showToast('Удалено из словаря');
        return;
      }

      if (action === 'open-add-vocab') {
        flushPendingSheetClose();
        addVocabModalOpen = true;
        pushRouteState(currentRouteSnap('addVocab'));
        notify();
        return;
      }

      if (action === 'close-add-vocab') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        closeSheetAnimated(() => {
          addVocabModalOpen = false;
          if (history.state?.modal === 'addVocab') popHistorySilently(1);
          notify();
        });
        return;
      }

      if (action === 'generate-vocab-pack') {
        if (state.busy) return;
        state.busy = true;
        notify();
        try {
          const existing = (state.vocab || []).map((v) => v.en);
          const items = await generateVocabPack(existing);
          const count = await addVocabBatch(items);
          state.busy = false;
          if (state.view === 'cards' && count > 0) {
            const due = getDueVocab().map((v) => v.id);
            const prevMode = state.cardSession?.mode === 'flip' ? 'flip' : 'write';
            state.cardSession = {
              queue: due,
              total: due.length,
              doneCount: 0,
              remembered: 0,
              mode: prevMode,
              flipped: false,
              answer: '',
              feedback: null,
              showExample: false,
              attempt: 0,
              done: due.length === 0
            };
            notify();
          }
          showToast(count > 0 ? `Добавлено в словарь: ${count}` : 'Новых слов не нашлось');
        } finally {
          if (state.busy) {
            state.busy = false;
            notify();
          }
        }
        return;
      }

      if (action === 'start-cards') {
        const mode = el.dataset.mode || 'due';
        const pool = mode === 'all' ? (state.vocab || []) : getDueVocab();
        const queue = (pool.length ? pool : (state.vocab || [])).map((v) => v.id);
        if (!queue.length) {
          showToast('Сначала добавь слова в словарь', 'warn');
          return;
        }
        for (const k of Object.keys(chatDrafts)) {
          if (k.startsWith('card-write-')) delete chatDrafts[k];
        }
        state.cardSession = {
          queue,
          total: queue.length,
          doneCount: 0,
          remembered: 0,
          mode: 'write',
          flipped: false,
          answer: '',
          feedback: null,
          showExample: false,
          attempt: 0,
          done: false
        };
        navigate('cards');
        return;
      }

      if (action === 'card-mode') {
        const sess = state.cardSession;
        if (!sess) return;
        const nextMode = el.dataset.mode === 'flip' ? 'flip' : 'write';
        if (sess.mode !== nextMode) {
          const ta = document.getElementById('cardSentenceInput');
          if (ta) sess.answer = ta.value;
          sess.mode = nextMode;
          notify();
        }
        return;
      }

      if (action === 'toggle-card-example') {
        if (state.cardSession) {
          const ta = document.getElementById('cardSentenceInput');
          if (ta) state.cardSession.answer = ta.value;
          state.cardSession.showExample = !state.cardSession.showExample;
          notify();
        }
        return;
      }

      if (action === 'card-write-next') {
        const sess = state.cardSession;
        if (!sess || !sess.queue?.length) return;
        const curId = sess.queue[0];
        chatDrafts[`card-write-${curId}-${sess.attempt || 0}`] = '';
        const ta = document.getElementById('cardSentenceInput');
        if (ta) ta.value = '';
        sess.queue.shift();
        sess.doneCount += 1;
        sess.remembered += 1;
        sess.answer = '';
        sess.feedback = null;
        sess.showExample = false;
        sess.flipped = false;
        sess.attempt = (sess.attempt || 0) + 1;
        if (sess.queue.length === 0) sess.done = true;
        state.stepTransition = 'next';
        notify();
        return;
      }

      if (action === 'card-write-requeue') {
        const sess = state.cardSession;
        if (!sess || !sess.queue?.length) return;
        const curId = sess.queue[0];
        chatDrafts[`card-write-${curId}-${sess.attempt || 0}`] = '';
        const ta = document.getElementById('cardSentenceInput');
        if (ta) ta.value = '';
        sess.queue.shift();
        sess.queue.push(curId);
        sess.answer = '';
        sess.feedback = null;
        sess.showExample = false;
        sess.flipped = false;
        sess.attempt = (sess.attempt || 0) + 1;
        state.stepTransition = 'next';
        notify();
        return;
      }

      if (action === 'flip-card') {
        if (state.cardSession && !state.cardSession.flipped) {
          state.cardSession.flipped = true;
          notify();
        }
        return;
      }

      if (action === 'rate-card') {
        const sess = state.cardSession;
        if (!sess || !sess.queue?.length) return;
        const remembered = el.dataset.remembered === '1';
        const curId = sess.queue.shift();
        await reviewVocabItem(curId, remembered);
        await markEnglishToday();
        if (remembered) {
          sess.doneCount += 1;
          sess.remembered += 1;
        } else {
          // Put card back at the end of the session so user actively recalls it again
          sess.queue.push(curId);
        }
        sess.flipped = false;
        sess.answer = '';
        sess.feedback = null;
        sess.showExample = false;
        sess.attempt = (sess.attempt || 0) + 1;
        if (sess.queue.length === 0) {
          sess.done = true;
        }
        state.stepTransition = 'next';
        notify();
        return;
      }

      // Diagnostic & Error Drill (auto-resumes saved progress from IndexedDB!)
      if (action === 'start-diagnostic') {
        const existing = state.diagnosticSession;
        const canResume = existing && !existing.result && ((existing.answers || []).length > 0 || existing.readyToEval);
        if (!canResume) {
          for (const k of Object.keys(chatDrafts)) {
            if (k.startsWith('diag-')) delete chatDrafts[k];
          }
          await saveDiagnosticSession({ idx: 0, answers: [], result: null, readyToEval: false, evalError: null });
        }
        navigate('diagnostic');
        return;
      }

      if (action === 'reset-diagnostic') {
        for (const k of Object.keys(chatDrafts)) {
          if (k.startsWith('diag-')) delete chatDrafts[k];
        }
        const ta = document.querySelector('#diagForm textarea[name="answer"]');
        if (ta) ta.value = '';
        await saveDiagnosticSession({ idx: 0, answers: [], result: null, readyToEval: false, evalError: null });
        showToast('Тест сброшен');
        return;
      }

      if (action === 'retry-diagnostic-eval') {
        await runDiagnosticEvaluation();
        return;
      }

      if (action === 'diag-skip') {
        await submitDiagnosticAnswer('');
        return;
      }

      if (action === 'start-drill') {
        const errors = state.meta.learnerProfile.recurringErrors || [];
        if (errors.length === 0) return;
        const existing = state.drillSession;
        if (existing && !existing.loading && !existing.done && (existing.items || []).length > 0) {
          navigate('drill');
          return;
        }
        for (const k of Object.keys(chatDrafts)) {
          if (k.startsWith('drill-')) delete chatDrafts[k];
        }
        state.drillSession = { loading: true, idx: 0, items: [], results: [], done: false };
        navigate('drill');
        try {
          const items = await generateErrorDrillPrompts(errors);
          await saveDrillSession({ loading: false, idx: 0, items: items.slice(0, 5), results: [], done: false });
        } catch (err) {
          await saveDrillSession(null);
          navigate('progress');
          throw err;
        }
        return;
      }

      if (action === 'drill-next') {
        const sess = state.drillSession;
        if (!sess) return;
        chatDrafts[`drill-${sess.idx}`] = '';
        chatDrafts[`drill-${sess.idx + 1}`] = '';
        const ta = document.querySelector('#drillForm textarea[name="answer"]');
        if (ta) ta.value = '';
        state.stepTransition = 'next';
        if (sess.idx + 1 >= sess.items.length) {
          sess.done = true;
        } else {
          sess.idx += 1;
        }
        await saveDrillSession(sess);
        return;
      }

      // Settings: Keys, Models, Report, Backup
      if (action === 'test-key') {
        const idx = Number(el.dataset.idx);
        const key = (state.meta.apiKeys[idx] || '').trim();
        if (!key) {
          showToast('Вставь ключ сначала', 'warn');
          return;
        }
        showToast('Проверяю ключ…');
        try {
          const res = await testApiKey(key);
          state.runtimeAI.keyStates[idx] = 'ok';
          notify();
          showToast(`Ключ ${idx + 1} работает (${res.models.length} моделей)`);
        } catch (err) {
          state.runtimeAI.keyStates[idx] = 'error';
          notify();
          throw err;
        }
        return;
      }

      if (action === 'discover-models') {
        const firstKey = (state.meta.apiKeys || []).find((k) => (k || '').trim());
        if (!firstKey) {
          showToast('Сначала добавь API ключ', 'warn');
          return;
        }
        showToast('Загружаю модели…');
        const res = await testApiKey(firstKey, { checkGenerate: false });
        const priority = ['gemini-4-helium', 'gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-4-hydrogen'];
        const nonChatRe = /(tts|image|audio|embedding|robotics|computer-use|veo|imagen|live|aqa|bison|gecko|transcribe|lyria|banana)/i;
        const textModels = res.models.filter((m) => !nonChatRe.test(m));
        const found = priority.filter((m) => textModels.includes(m));
        const extra = textModels.filter((m) => !found.includes(m) && (m.includes('helium') || m.includes('hydrogen') || m.includes('flash'))).slice(0, 3);
        const merged = [...found, ...extra];
        if (merged.length > 0) {
          clearCooldowns();
          await saveMeta({ models: merged });
          showToast(`Обновлено моделей: ${merged.length}`);
        } else {
          showToast('Подходящие модели не найдены', 'warn');
        }
        return;
      }

      if (action === 'reset-models') {
        clearCooldowns();
        await saveMeta({ models: [...DEFAULT_MODELS] });
        showToast('Список моделей сброшен');
        return;
      }

      if (action === 'move-model-up') {
        const idx = Number(el.dataset.idx);
        if (idx > 0) {
          const list = [...state.meta.models];
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          clearCooldowns();
          await saveMeta({ models: list });
        }
        return;
      }

      if (action === 'remove-model') {
        const idx = Number(el.dataset.idx);
        const list = state.meta.models.filter((_, i) => i !== idx);
        if (list.length > 0) {
          clearCooldowns();
          await saveMeta({ models: list });
        }
        return;
      }

      if (action === 'copy-report') {
        const text = buildProgressReport();
        try {
          await navigator.clipboard.writeText(text);
          showToast('Отчёт скопирован');
        } catch {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          showToast('Отчёт скопирован');
        }
        return;
      }

      if (action === 'export-backup') {
        const json = await exportBackupJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `prism-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Бэкап сохранён');
        return;
      }
    } catch (err) {
      showToast(err.message || 'Ошибка', 'err');
    }
  };

  root.addEventListener('click', handleActionClick);
  dockRoot?.addEventListener('click', handleActionClick);

  // Inputs (Search, API Keys, Telegram-style Auto-Grow for all textareas)
  root.addEventListener('input', async (e) => {
    const el = e.target;
    if (el.tagName === 'TEXTAREA') {
      autoSizeTextarea(el);
      if (el.id === 'unitChatInput') {
        const chatScroll = document.getElementById('chatScroll');
        if (chatScroll && (chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight) < 80) {
          chatScroll.scrollTop = chatScroll.scrollHeight;
        }
      }
      return;
    }
    if (el.dataset.action === 'course-search') {
      state.courseSearch = el.value;
      notify();
    } else if (el.dataset.action === 'verbs-search') {
      verbsSearch = el.value;
      notify();
    } else if (el.dataset.action === 'key-input') {
      const idx = Number(el.dataset.idx);
      const val = el.value.trim();
      const nextKeys = [...(state.meta.apiKeys || ['', '', ''])];
      nextKeys[idx] = val;
      state.meta.apiKeys = nextKeys;
      state.runtimeAI.keyStates[idx] = 'idle';
      clearCooldowns();
      const countEl = document.getElementById('keysCountBadge');
      if (countEl) countEl.textContent = `${nextKeys.filter((k) => (k || '').trim().length > 0).length} / 3`;
      const dotEl = document.getElementById(`keyDot-${idx}`);
      if (dotEl) dotEl.className = `dot ${val ? 'dot-ice' : 'dot-off'}`;
      await idbSet('meta', 'main', state.meta);
    } else if (el.dataset.action === 'proxy-input') {
      const val = el.value.trim();
      state.meta.proxyUrl = val;
      clearCooldowns();
      const dotEl = document.getElementById('proxyDot');
      if (dotEl) dotEl.className = `dot ${val ? 'dot-ok' : 'dot-off'}`;
      await idbSet('meta', 'main', state.meta);
    }
  });

  root.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.action === 'key-input') {
      return;
    }
    if (el.dataset.action === 'import-backup' && el.files?.[0]) {
      try {
        const text = await el.files[0].text();
        await importBackupJSON(text);
        await initStore();
        showToast('Бэкап восстановлен');
      } catch (err) {
        showToast(err.message || 'Ошибка импорта', 'err');
      }
    }
  });

  // When focusing chat input on mobile, keep page pinned cleanly without multi-step scroll jumps
  root.addEventListener('focusin', (e) => {
    const id = e.target?.id;
    if (id === 'unitChatInput') {
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    }
  });

  // Escape closes any open modal/sheet smoothly
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (state.askOpen || state.scheduleModalOpen || addVocabModalOpen || practiceVocab || refreshUnitModalOpen || verbsModalOpen)) {
      closeSheetAnimated(() => dismissActiveModal({ popHistory: true }));
    }
  });

  // Native iOS/Android swipe-down-to-dismiss on all bottom sheets (touch + mouse)
  bindSheetSwipe(root);

  // Form submissions
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const formId = form.getAttribute('id');

    try {
      if (formId === 'pairForm') {
        const fd = new FormData(form);
        const title = String(fd.get('title') || '').trim();
        if (!title) {
          showToast('Укажи название предмета', 'warn');
          return;
        }
        state.scheduleEditItem = null;
        if (history.state?.modal === 'scheduleEdit') popHistorySilently(1);
        await saveScheduleItem({
          id: fd.get('pairId') || undefined,
          day: fd.get('day'),
          week: fd.get('week'),
          start: fd.get('start'),
          end: fd.get('end'),
          title,
          kind: fd.get('kind'),
          room: fd.get('room')
        });
        showToast('Сохранено');
        return;
      }

      if (formId === 'addVocabForm') {
        const fd = new FormData(form);
        const en = String(fd.get('en') || '').trim();
        const ru = String(fd.get('ru') || '').trim();
        const example = String(fd.get('example') || '').trim();
        if (!en || !ru) {
          showToast('Заполни слово и перевод', 'warn');
          return;
        }
        addVocabModalOpen = false;
        const res = await addVocabItem({ en, ru, example });
        if (res.item) {
          delete chatDrafts[`vocab-practice-${res.item.id}`];
          practiceVocab = { id: res.item.id, answer: '', feedback: null, showExample: false };
          pushRouteState(currentRouteSnap('practiceVocab'), { replace: history.state?.modal === 'addVocab' });
          notify();
          setTimeout(() => document.getElementById('practiceVocabInput')?.focus(), 140);
        } else {
          if (history.state?.modal === 'addVocab') popHistorySilently(1);
          notify();
        }
        return;
      }

      if (formId === 'practiceVocabForm') {
        const sentence = String(new FormData(form).get('sentence') || '').trim();
        if (!sentence || !practiceVocab || state.busy) return;
        const item = (state.vocab || []).find((v) => v.id === practiceVocab.id);
        if (!item) return;
        practiceVocab.answer = sentence;
        state.busy = true;
        notify();
        try {
          const unitRule = getVocabUnitRule(item);
          const fb = await evaluateVocabSentence(item, sentence, unitRule);
          if (!practiceVocab || practiceVocab.id !== item.id) return;
          practiceVocab.feedback = fb;
          state.busy = false;
          if (fb.passed) {
            chatDrafts[`vocab-practice-${item.id}`] = '';
            await saveVocabPractice(item.id, { userSentence: sentence });
            await markEnglishToday();
            showToast('Слово закреплено');
          } else {
            notify();
          }
        } finally {
          if (state.busy) {
            state.busy = false;
            notify();
          }
        }
        return;
      }

      if (formId === 'cardSentenceForm') {
        const sentence = String(new FormData(form).get('sentence') || '').trim();
        const sess = state.cardSession;
        if (!sentence || !sess || !sess.queue?.length || state.busy || sess.feedback?.passed) return;
        const curId = sess.queue[0];
        const item = (state.vocab || []).find((v) => v.id === curId);
        if (!item) return;
        sess.answer = sentence;
        state.busy = true;
        notify();
        try {
          const unitRule = getVocabUnitRule(item);
          const fb = await evaluateVocabSentence(item, sentence, unitRule);
          if (state.cardSession !== sess || sess.queue?.[0] !== curId) return;
          sess.feedback = fb;
          state.busy = false;
          if (fb.passed) {
            chatDrafts[`card-write-${curId}-${sess.attempt || 0}`] = '';
            await saveVocabPractice(curId, { userSentence: sentence, forceAdvance: true });
            await markEnglishToday();
          } else {
            notify();
          }
        } finally {
          if (state.busy) {
            state.busy = false;
            notify();
          }
        }
        return;
      }

      if (formId === 'addModelForm') {
        const fd = new FormData(form);
        const m = String(fd.get('model') || '').trim();
        if (!m) return;
        if (state.meta.models.includes(m)) {
          showToast('Эта модель уже в списке', 'warn');
          return;
        }
        clearCooldowns();
        await saveMeta({ models: [...state.meta.models, m] });
        showToast('Модель добавлена');
        return;
      }

      if (formId === 'step3Form') {
        const answer = String(new FormData(form).get('answer') || '').trim();
        if (!answer) return;
        const uid = state.activeLessonId;
        const meta = getUnitMeta(uid);
        const content = getUnitContent(uid);
        const prog = getUnitProgress(uid);
        const idx = prog.warmupIdx || 0;
        const promptRu = content.warmups[idx];
        state.busy = true;
        notify();
        try {
          const fb = await evaluateWarmupAnswer(meta, promptRu, answer);
          const nextHist = [...(prog.warmupHistory || [])];
          nextHist[idx] = { answer, ...fb };
          chatDrafts[`step3-${uid}-${idx}`] = '';
          await saveUnitProgress(uid, {
            warmupHistory: nextHist,
            status: prog.status === 'new' ? 'in_progress' : prog.status
          });
          if (fb.correction) await recordError(fb.correction);
          await markEnglishToday();
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }

      if (formId === 'unitChatForm') {
        const input = form.querySelector('textarea');
        const text = (input?.value || '').trim();
        if (!text || state.busy) return;
        if (input) {
          input.value = '';
          autoSizeTextarea(input);
        }
        await submitUnitDialogueTurn({ text });
        return;
      }

      if (formId === 'askForm') {
        const input = form.querySelector('textarea, input');
        const q = (input?.value || '').trim();
        if (!q || state.askBusy) return;
        if (input) {
          input.value = '';
          autoSizeTextarea(input);
        }
        chatDrafts['ask-quick'] = '';
        await handleAskSubmit(q);
        return;
      }

      if (formId === 'diagForm') {
        const answer = String(new FormData(form).get('answer') || '').trim();
        await submitDiagnosticAnswer(answer);
        return;
      }

      if (formId === 'drillForm') {
        const answer = String(new FormData(form).get('answer') || '').trim();
        const sess = state.drillSession;
        if (!answer || !sess || state.busy) return;
        const item = sess.items[sess.idx];
        state.busy = true;
        notify();
        try {
          const fb = await evaluateDrillAnswer(item, answer);
          chatDrafts[`drill-${sess.idx}`] = '';
          sess.results[sess.idx] = { answer, ...fb };
          await saveDrillSession(sess);
          if (fb.passed && item.errorTag) {
            await resolveErrorsByTags([item.errorTag], { full: true });
          }
          await markEnglishToday();
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }
    } catch (err) {
      showToast(err.message || 'Ошибка', 'err');
    }
  });
}

async function submitUnitDialogueTurn({ text = '', audioInput = null } = {}) {
  const cleanText = String(text || '').trim();
  if ((!cleanText && !audioInput?.base64) || state.busy) return;

  const uid = state.activeLessonId;
  const feedKey = `unit-${uid}`;
  const meta = getUnitMeta(uid);
  const content = getUnitContent(uid);
  const prog = getUnitProgress(uid);
  const activeChatVocab = getActiveChatVocab(uid);
  const aiReinforceVocab = pickAiReinforceVocab(uid, 3);
  const prevMsgs = prog.dialogueMessages && prog.dialogueMessages.length
    ? prog.dialogueMessages
    : [{ id: 'open', role: 'ai', text: content.dialogue.openingLine, ts: Date.now() }];

  if (!audioInput) {
    chatDrafts[feedKey] = '';
  }
  state.pendingChatMsg = audioInput
    ? { key: feedKey, id: `pend-${Date.now()}`, role: 'user', text: 'Слушаю запись…', isVoice: true, durationSec: audioInput.durationSec || 1 }
    : { key: feedKey, id: `pend-${Date.now()}`, role: 'user', text: cleanText };
  state.busy = true;
  notify();

  try {
    const res = await runUnitDialogueTurn(meta, content, prevMsgs, cleanText, activeChatVocab, aiReinforceVocab, audioInput);
    const finalText = audioInput
      ? (String(res.transcript || '').trim() || '(не удалось разобрать запись)')
      : cleanText;
    const pron = audioInput && res.pronunciation && (res.pronunciation.word || res.pronunciation.tipRu)
      ? res.pronunciation
      : null;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: finalText,
      isVoice: Boolean(audioInput),
      durationSec: audioInput?.durationSec || 0,
      correction: res.correction || null,
      pronunciation: pron,
      ts: Date.now()
    };
    const aiMsg = {
      id: `a-${Date.now() + 1}`,
      role: 'ai',
      text: res.reply,
      ts: Date.now() + 1
    };

    if (!seenMsgIds[feedKey]) seenMsgIds[feedKey] = new Set();
    seenMsgIds[feedKey].add(userMsg.id);
    state.pendingChatMsg = null;

    const hasCorrection = Boolean(res.correction);
    const ruleBroken = hasCorrection && (res.unitRuleError === true || res.unitRuleError === 'true');
    const aiHit = res.usedUnitGrammar === true || res.usedUnitGrammar === 'true' || res.goalHit === true || res.goalHit === 'true';
    const fallbackHit = !aiHit && !ruleBroken && !(hasCorrection && Number(res.correction?.relatedUnit) === uid) && matchesUnitGrammarFallback(uid, finalText);
    const parsedHits = Number(res.goalHits);
    const addedHits = ruleBroken
      ? 0
      : (aiHit ? (Number.isFinite(parsedHits) && parsedHits > 1 ? 2 : 1) : (fallbackHit ? 1 : 0));
    const nextGoal = (prog.goalCount || 0) + addedHits;
    if (addedHits > 0) goalJustHit = true;

    const usedList = Array.isArray(res.usedVocab) ? res.usedVocab : [];
    let nextChatVocab = [...(prog.chatVocab || [])];
    let nextReviewVocabUsed = Boolean(prog.reviewVocabUsed);
    const newlyMatchedNew = [];
    let matchedReviewItem = null;
    const matchedNames = [];

    for (const rawUsed of usedList) {
      const candidate = activeChatVocab.find((v) => !v.used && isVocabSimilar(v.en, rawUsed));
      if (!candidate) continue;
      if (candidate.isReview) {
        if (!nextReviewVocabUsed) {
          nextReviewVocabUsed = true;
          matchedReviewItem = candidate;
          matchedNames.push(candidate.en);
        }
      } else {
        const idx = nextChatVocab.findIndex((c) => !c.used && isVocabSimilar(c.en, candidate.en));
        if (idx >= 0) {
          nextChatVocab[idx] = { ...nextChatVocab[idx], used: true, sentence: finalText };
          newlyMatchedNew.push(nextChatVocab[idx]);
          matchedNames.push(nextChatVocab[idx].en);
        }
      }
    }

    state.busy = false;
    await saveUnitProgress(uid, {
      dialogueMessages: [...prevMsgs, userMsg, aiMsg],
      goalCount: nextGoal,
      chatVocab: nextChatVocab,
      reviewVocabUsed: nextReviewVocabUsed,
      status: prog.status === 'new' ? 'in_progress' : prog.status
    });

    // When the user spoke by voice, automatically play the AI reply out loud!
    if (audioInput && aiMsg.text) {
      speakEnglish(aiMsg.text);
    }

    for (const item of newlyMatchedNew) {
      const added = await addVocabItem({
        en: item.en,
        ru: item.ru,
        example: item.example || '',
        unitId: uid
      });
      if (added?.item?.id) {
        await saveVocabPractice(added.item.id, { userSentence: finalText });
      }
    }
    if (matchedReviewItem?.id) {
      await saveVocabPractice(matchedReviewItem.id, { userSentence: finalText, forceAdvance: true });
    }
    if (matchedNames.length > 0) {
      showToast(`Закреплено: ${matchedNames.join(', ')}`);
    }
    if (res.correction) await recordError(res.correction);
    if (res.resolvedErrorTags?.length) {
      const cleared = await resolveErrorsByTags(res.resolvedErrorTags);
      if (cleared > 0) showToast(`Пробел закрыт (${cleared})`);
    }
    if (res.learnerSignal) {
      await updateLearnerProfile({
        grammarLevel: res.learnerSignal.grammarLevel || state.meta.learnerProfile.grammarLevel,
        vocabLevel: res.learnerSignal.vocabLevel || state.meta.learnerProfile.vocabLevel
      });
    }
    await markEnglishToday();
  } catch (err) {
    state.pendingChatMsg = null;
    if (!audioInput && !chatDrafts[feedKey]) chatDrafts[feedKey] = cleanText;
    throw err;
  } finally {
    if (state.busy) {
      state.busy = false;
      notify();
    }
  }
}

async function handleAskSubmit(q) {
  const ctx = getAskContext();
  state.askHistory = [...state.askHistory, { role: 'user', text: q }];
  state.askBusy = true;
  notify();
  try {
    const answer = await askQuickQuestion(q, ctx.info, state.askHistory.slice(0, -1));
    state.askHistory = [...state.askHistory, { role: 'ai', text: answer }];
  } catch (err) {
    state.askHistory = [...state.askHistory, { role: 'ai', text: err.message || 'Ошибка запроса' }];
  } finally {
    state.askBusy = false;
    notify();
  }
}

async function submitDiagnosticAnswer(answer) {
  const sess = state.diagnosticSession;
  if (!sess || state.busy) return;
  const item = DIAGNOSTIC_PROMPTS[sess.idx];
  sess.answers[sess.idx] = { ...item, answer };

  chatDrafts[`diag-${sess.idx}`] = '';
  const ta = document.querySelector('#diagForm textarea[name="answer"]');
  if (ta) ta.value = '';

  if (sess.idx + 1 < DIAGNOSTIC_PROMPTS.length) {
    chatDrafts[`diag-${sess.idx + 1}`] = '';
    sess.idx += 1;
    state.stepTransition = 'next';
    await saveDiagnosticSession(sess);
    return;
  }

  // Persist ALL 10 answers to IndexedDB BEFORE contacting Gemini so they can NEVER be lost!
  sess.readyToEval = true;
  sess.evalError = null;
  await saveDiagnosticSession(sess);
  await runDiagnosticEvaluation();
}

async function runDiagnosticEvaluation() {
  const sess = state.diagnosticSession;
  if (!sess || state.busy || !sess.answers?.length) return;
  sess.evalError = null;
  state.busy = true;
  notify();
  try {
    const res = await evaluateDiagnosticBatch(sess.answers);
    sess.result = res;
    sess.readyToEval = false;
    sess.evalError = null;
    await saveDiagnosticSession(sess);
    await saveMeta({
      diagnosticDone: true,
      activeUnitId: res.weakUnits?.[0] || state.meta.activeUnitId
    });
    await updateLearnerProfile({
      overallLevel: res.overallLevel || state.meta.learnerProfile.overallLevel,
      grammarLevel: res.grammarLevel || state.meta.learnerProfile.grammarLevel,
      vocabLevel: res.vocabLevel || state.meta.learnerProfile.vocabLevel
    });
    for (const uid of res.weakUnits || []) {
      await saveUnitProgress(uid, { status: 'review' });
    }
    for (const uid of res.strongUnits || []) {
      await saveUnitProgress(uid, { status: 'mastered' });
    }
    for (const err of res.errors || []) {
      await recordError(err);
    }
    await markEnglishToday();
  } catch (err) {
    sess.evalError = err.message || 'Не удалось связаться с Gemini API';
    await saveDiagnosticSession(sess);
    showToast(sess.evalError, 'err');
  } finally {
    state.busy = false;
    notify();
  }
}

function hasScrolledInnerAncestor(target, sheet) {
  let cur = target;
  while (cur && cur !== sheet) {
    if (cur.scrollTop > 0 && cur.scrollHeight > cur.clientHeight + 1) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

function bindSheetSwipe(root) {
  let drag = null;
  let lastTouchTime = 0;
  let snapTimer = null;

  const begin = (x, y, target, isTouch) => {
    const sheet = target?.closest?.('.glass-sheet');
    const backdrop = sheet?.closest?.('.sheet-backdrop');
    if (!sheet || !backdrop || sheet.classList.contains('closing') || backdrop.style.pointerEvents === 'none') {
      return false;
    }
    const onGrab = Boolean(target.closest('.sheet-grab'));
    if (!onGrab) {
      if (target.closest('input, textarea, select, option')) return false;
      if (sheet.scrollTop > 0 || hasScrolledInnerAncestor(target, sheet)) return false;
    }
    if (snapTimer) {
      clearTimeout(snapTimer);
      snapTimer = null;
    }
    drag = {
      sheet,
      backdrop,
      onGrab,
      startX: x,
      startY: y,
      lastY: y,
      lastT: performance.now(),
      vy: 0,
      dy: 0,
      active: false,
      rejected: false,
      isTouch
    };
    return true;
  };

  const move = (x, y, e) => {
    if (!drag || drag.rejected) return;
    const dx = x - drag.startX;
    const dy = y - drag.startY;

    if (!drag.active) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) * 1.15) {
        drag.rejected = true;
        return;
      }
      if (!drag.onGrab && drag.sheet.scrollTop > 0) {
        drag.rejected = true;
        return;
      }
      drag.active = true;
      drag.sheet.classList.add('dragging');
      drag.sheet.style.animation = 'none';
      drag.sheet.style.transition = 'none';
      drag.backdrop.style.animation = 'none';
      drag.backdrop.style.transition = 'none';
    }

    if (e.cancelable) e.preventDefault();

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    drag.vy = drag.vy * 0.4 + ((y - drag.lastY) / dt) * 0.6;
    drag.lastY = y;
    drag.lastT = now;
    drag.dy = dy;

    const offset = dy >= 0 ? dy : dy * 0.16;
    drag.sheet.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    const p = Math.max(0, Math.min(1, dy / Math.max(220, drag.sheet.offsetHeight * 0.72)));
    drag.backdrop.style.backgroundColor = `rgba(0, 0, 0, ${(0.64 * (1 - p * 0.88)).toFixed(3)})`;
  };

  const finish = (cancelled = false) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.active) return;

    d.sheet.classList.remove('dragging');
    justDraggedUntil = performance.now() + 260;

    const threshold = Math.min(115, Math.max(64, d.sheet.offsetHeight * 0.26));
    const shouldDismiss = !cancelled && (d.dy > threshold || (d.dy > 26 && d.vy > 0.42));

    if (shouldDismiss) {
      document.activeElement?.blur?.();
      flushPendingSheetClose();
      const offY = Math.max(d.sheet.offsetHeight + 48, 340);
      d.backdrop.style.pointerEvents = 'none';
      d.sheet.style.transition = 'transform 0.2s cubic-bezier(0.32, 0.72, 0, 1)';
      d.sheet.style.transform = `translate3d(0, ${offY}px, 0)`;
      d.backdrop.style.transition = 'background-color 0.18s ease';
      d.backdrop.style.backgroundColor = 'rgba(0, 0, 0, 0)';

      pendingCloseFlush = () => dismissActiveModal({ popHistory: true });
      pendingCloseTimer = setTimeout(() => {
        pendingCloseTimer = null;
        const fn = pendingCloseFlush;
        pendingCloseFlush = null;
        if (fn) fn();
      }, 195);
    } else {
      d.sheet.style.transition = 'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)';
      d.sheet.style.transform = 'translate3d(0, 0, 0)';
      d.backdrop.style.transition = 'background-color 0.22s ease';
      d.backdrop.style.backgroundColor = '';
      snapTimer = setTimeout(() => {
        snapTimer = null;
        d.sheet.style.transition = '';
        d.sheet.style.transform = '';
        d.sheet.style.animation = 'none';
        d.backdrop.style.transition = '';
        d.backdrop.style.animation = 'none';
      }, 270);
    }
  };

  root.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    lastTouchTime = performance.now();
    const t = e.touches[0];
    begin(t.clientX, t.clientY, e.target, true);
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!drag || !drag.isTouch) return;
    if (e.touches.length !== 1) {
      finish(true);
      return;
    }
    const t = e.touches[0];
    move(t.clientX, t.clientY, e);
  }, { passive: false });

  window.addEventListener('touchend', () => {
    if (drag?.isTouch) finish(false);
  }, { passive: true });

  window.addEventListener('touchcancel', () => {
    if (drag?.isTouch) finish(true);
  }, { passive: true });

  root.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || performance.now() - lastTouchTime < 500) return;
    begin(e.clientX, e.clientY, e.target, false);
  });

  window.addEventListener('mousemove', (e) => {
    if (drag && !drag.isTouch) move(e.clientX, e.clientY, e);
  });

  window.addEventListener('mouseup', () => {
    if (drag && !drag.isTouch) finish(false);
  });
}
