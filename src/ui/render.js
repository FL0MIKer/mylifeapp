import {
  state,
  notify,
  showToast,
  navigate,
  saveMeta,
  updateLearnerProfile,
  recordError,
  markEnglishToday,
  toggleGymDate,
  toggleCurrentWeekType,
  saveScheduleItem,
  deleteScheduleItem,
  resetDefaultSchedule,
  getUnitProgress,
  getUnitContent,
  saveUnitProgress,
  createFreeChat,
  saveFreeChat,
  DEFAULT_MODELS,
  initStore
} from '../state/store.js';
import { exportBackupJSON, importBackupJSON, idbSet } from '../state/db.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { testApiKey, clearCooldowns } from '../services/gemini.js';
import {
  evaluateStep1Check,
  evaluateWarmupAnswer,
  runUnitDialogueTurn,
  summarizeUnitDialogue,
  runFreeChatTurn,
  summarizeFreeChat,
  askQuickQuestion,
  generateUnitOnDemand,
  DIAGNOSTIC_PROMPTS,
  evaluateDiagnosticBatch,
  generateErrorDrillPrompts,
  evaluateDrillAnswer
} from '../services/prompts.js';
import { buildProgressReport } from '../services/report.js';

import { renderDayView } from './dayView.js';
import { renderStudyView } from './studyView.js';
import { renderLessonView } from './lessonView.js';
import { renderChatView } from './chatView.js';
import { renderDiagnosticView, renderDrillView } from './diagnosticView.js';
import { renderProgressView } from './progressView.js';
import { renderSettingsView } from './settingsView.js';
import { esc, formatSimpleMd } from './utils.js';

let newChatModalOpen = false;
let chatDrafts = {}; // key -> unsent draft text
let wasAskOpen = false;
let wasScheduleOpen = false;
let wasNewChatOpen = false;

function getAskContext() {
  if (state.view === 'lesson') {
    const meta = getUnitMeta(state.activeLessonId);
    const content = getUnitContent(state.activeLessonId);
    const prog = getUnitProgress(state.activeLessonId);
    const lastMsgs = (prog.dialogueMessages || []).slice(-3).map((m) => `${m.role}: ${m.text}`).join(' | ');
    return {
      badge: `Unit ${meta?.id || ''}`,
      info: `Урок Unit ${meta?.id} (${meta?.title} — ${meta?.ru}). Формула: ${content?.formula || ''}. Последние реплики: ${lastMsgs || 'нет'}`,
      shortcuts: [
        { label: 'Шпаргалка по правилу', q: `Дай краткую шпаргалку по Unit ${meta?.id} (${meta?.title}) в 3 пунктах.` },
        { label: 'Как сказать слово?', q: 'Как естественно сказать по-английски: ' },
        { label: 'Объясни фразу ИИ', q: 'Объясни грамматику и смысл последней фразы собеседника.' }
      ]
    };
  }
  if (state.view === 'freechat') {
    const chat = state.freeChats[state.activeChatId];
    const lastMsgs = (chat?.messages || []).slice(-4).map((m) => `${m.role}: ${m.text}`).join(' | ');
    return {
      badge: chat?.title || 'Чат',
      info: `Свободный чат "${chat?.title}". Последние сообщения: ${lastMsgs || 'нет'}`,
      shortcuts: [
        { label: 'Как сказать слово?', q: 'Как естественно сказать по-английски: ' },
        { label: 'Объясни последнюю фразу', q: 'Разбери последнюю фразу собеседника на русском.' }
      ]
    };
  }
  return {
    badge: 'Быстрый вопрос',
    info: `Общий вопрос по английскому (уровень ученика ${state.meta.learnerProfile.overallLevel})`,
    shortcuts: [
      { label: 'Как сказать фразу?', q: 'Как естественно сказать по-английски: ' },
      { label: 'Разница между словами', q: 'В чём разница в живой речи между ' }
    ]
  };
}

function renderDock() {
  const isMain = state.view === 'day' || state.view === 'study' || state.view === 'progress';
  if (!isMain) return '';

  return `
    <nav class="dock-wrap" aria-label="Навигация">
      <div class="dock-capsule">
        <button class="dock-tab ${state.view === 'day' ? 'active' : ''}" data-action="nav" data-view="day">День</button>
        <button class="dock-tab ${state.view === 'study' ? 'active' : ''}" data-action="nav" data-view="study">Обучение</button>
        <button class="dock-tab ${state.view === 'progress' ? 'active' : ''}" data-action="nav" data-view="progress">Прогресс</button>
      </div>
      <button class="ask-orb ask-orb-dock" data-action="open-ask" aria-label="Задать вопрос">?</button>
    </nav>
  `;
}

function renderAskSheet(skipAnim = false) {
  if (!state.askOpen) return '';
  const ctx = getAskContext();
  const animCls = skipAnim ? ' no-anim' : '';
  return `
    <div class="sheet-backdrop${animCls}" data-action="close-ask">
      <div class="glass-sheet${animCls}">
        <div class="sheet-handle"></div>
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

        <div id="askFeed" class="col gap-2" style="max-height:36dvh; overflow-y:auto; margin-bottom:12px;">
          ${state.askHistory.map((m) => `
            <div class="msg-wrap ${m.role}" style="max-width:92%;">
              <div class="bubble ${m.role === 'ai' ? 'bubble-ai' : 'bubble-user'}" style="font-size:13px; padding:9px 12px;">${m.role === 'ai' ? formatSimpleMd(m.text) : esc(m.text)}</div>
            </div>
          `).join('')}
          ${state.askBusy ? `
            <div class="msg-wrap ai">
              <div class="bubble bubble-ai"><div class="typing"><span></span><span></span><span></span></div></div>
            </div>
          ` : ''}
        </div>

        <form id="askForm" class="composer-box" style="padding:5px 7px 5px 13px;">
          <input id="askInput" class="composer-input" name="question" placeholder="Спроси по грамматике или слову…" autocomplete="off" ${state.askBusy ? 'disabled' : ''} />
          <button type="submit" class="btn-primary send-btn" ${state.askBusy ? 'disabled' : ''}>↑</button>
        </form>
      </div>
    </div>
  `;
}

function renderNewChatModal(skipAnim = false) {
  if (!newChatModalOpen) return '';
  const animCls = skipAnim ? ' no-anim' : '';
  return `
    <div class="sheet-backdrop${animCls}" data-action="close-new-chat">
      <div class="glass-sheet${animCls}">
        <div class="sheet-handle"></div>
        <div class="title-md" style="margin-bottom:14px;">Новый диалог</div>
        <form id="newChatForm" class="col gap-3">
          <input class="field" name="title" placeholder="Название ветки (напр. Спорт и режим)" required />
          <input class="field" name="topic" placeholder="О чём поговорить (необязательно)" />
          <div class="row gap-2">
            <button type="button" class="btn-secondary" data-action="close-new-chat">Отмена</button>
            <button type="submit" class="btn-primary" style="flex:1;">Создать</button>
          </div>
        </form>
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
  const dotCls = state.toast.kind === 'err' ? 'dot-err' : state.toast.kind === 'warn' ? 'dot-warn' : 'dot-ok';
  toastRoot.innerHTML = `
    <div class="glass toast">
      <span class="dot ${dotCls}"></span>
      <span>${esc(state.toast.message)}</span>
    </div>
  `;
}

export function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!state.ready) {
    root.innerHTML = `<main class="screen" style="justify-content:center; align-items:center;"><div class="typing"><span></span><span></span><span></span></div></main>`;
    return;
  }

  // Save active input drafts before DOM update so API errors or re-renders never wipe typed text
  const activeUnitInput = document.getElementById('unitChatInput');
  if (activeUnitInput) chatDrafts[`unit-${state.activeLessonId}`] = activeUnitInput.value;
  const activeFreeInput = document.getElementById('freeChatInput');
  if (activeFreeInput) chatDrafts[`chat-${state.activeChatId}`] = activeFreeInput.value;
  const activeStep1Input = document.querySelector('#step1Form textarea[name="answer"]');
  if (activeStep1Input) chatDrafts[`step1-${state.activeLessonId}`] = activeStep1Input.value;
  const activeStep3Input = document.querySelector('#step3Form textarea[name="answer"]');
  if (activeStep3Input) {
    const wIdx = getUnitProgress(state.activeLessonId).warmupIdx || 0;
    chatDrafts[`step3-${state.activeLessonId}-${wIdx}`] = activeStep3Input.value;
  }
  const activeDiagInput = document.querySelector('#diagForm textarea[name="answer"]');
  if (activeDiagInput && state.diagnosticSession) {
    chatDrafts[`diag-${state.diagnosticSession.idx}`] = activeDiagInput.value;
  }
  const activeDrillInput = document.querySelector('#drillForm textarea[name="answer"]');
  if (activeDrillInput && state.drillSession) {
    chatDrafts[`drill-${state.drillSession.idx}`] = activeDrillInput.value;
  }

  // Preserve search focus if user is actively typing in course search
  const wasSearchFocused = document.activeElement?.id === 'courseSearchInput';
  const searchSelStart = wasSearchFocused ? document.activeElement.selectionStart : null;

  const skipScheduleAnim = wasScheduleOpen && state.scheduleModalOpen;
  const skipAskAnim = wasAskOpen && state.askOpen;
  const skipNewChatAnim = wasNewChatOpen && newChatModalOpen;

  let mainHtml = '';
  switch (state.view) {
    case 'day': mainHtml = renderDayView({ skipScheduleAnim }); break;
    case 'study': mainHtml = renderStudyView(); break;
    case 'lesson': mainHtml = renderLessonView(); break;
    case 'freechat': mainHtml = renderChatView(); break;
    case 'diagnostic': mainHtml = renderDiagnosticView(); break;
    case 'drill': mainHtml = renderDrillView(); break;
    case 'progress': mainHtml = renderProgressView(); break;
    case 'settings': mainHtml = renderSettingsView(); break;
    default: mainHtml = renderDayView({ skipScheduleAnim });
  }

  root.innerHTML = `
    ${mainHtml}
    ${renderDock()}
    ${renderAskSheet(skipAskAnim)}
    ${renderNewChatModal(skipNewChatAnim)}
  `;

  wasScheduleOpen = Boolean(state.view === 'day' && state.scheduleModalOpen);
  wasAskOpen = Boolean(state.askOpen);
  wasNewChatOpen = Boolean(newChatModalOpen);

  // Restore unsent drafts
  const newUnitInput = document.getElementById('unitChatInput');
  if (newUnitInput && chatDrafts[`unit-${state.activeLessonId}`]) {
    newUnitInput.value = chatDrafts[`unit-${state.activeLessonId}`];
  }
  const newFreeInput = document.getElementById('freeChatInput');
  if (newFreeInput && chatDrafts[`chat-${state.activeChatId}`]) {
    newFreeInput.value = chatDrafts[`chat-${state.activeChatId}`];
  }
  const newStep1Input = document.querySelector('#step1Form textarea[name="answer"]');
  if (newStep1Input && chatDrafts[`step1-${state.activeLessonId}`] && !newStep1Input.value) {
    newStep1Input.value = chatDrafts[`step1-${state.activeLessonId}`];
  }
  const newStep3Input = document.querySelector('#step3Form textarea[name="answer"]');
  if (newStep3Input && !newStep3Input.value) {
    const wIdx = getUnitProgress(state.activeLessonId).warmupIdx || 0;
    if (chatDrafts[`step3-${state.activeLessonId}-${wIdx}`]) {
      newStep3Input.value = chatDrafts[`step3-${state.activeLessonId}-${wIdx}`];
    }
  }
  const newDiagInput = document.querySelector('#diagForm textarea[name="answer"]');
  if (newDiagInput && state.diagnosticSession && chatDrafts[`diag-${state.diagnosticSession.idx}`]) {
    newDiagInput.value = chatDrafts[`diag-${state.diagnosticSession.idx}`];
  }
  const newDrillInput = document.querySelector('#drillForm textarea[name="answer"]');
  if (newDrillInput && state.drillSession && !newDrillInput.value && chatDrafts[`drill-${state.drillSession.idx}`]) {
    newDrillInput.value = chatDrafts[`drill-${state.drillSession.idx}`];
  }

  // Restore search focus
  if (wasSearchFocused) {
    const searchEl = document.getElementById('courseSearchInput');
    if (searchEl) {
      searchEl.focus();
      if (searchSelStart !== null) searchEl.setSelectionRange(searchSelStart, searchSelStart);
    }
  }

  // Auto-scroll chat feed & ask sheet
  const askFeed = document.getElementById('askFeed');
  if (askFeed) askFeed.scrollTop = askFeed.scrollHeight;
  if (state.view === 'freechat' || (state.view === 'lesson' && getUnitProgress(state.activeLessonId).step === 4)) {
    const feed = document.getElementById('chatFeed');
    if (feed && state.busy) {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
  }
}

// ============================================================
// Event Delegation (Clicks, Inputs, Forms)
// ============================================================
export function bindEvents() {
  const root = document.getElementById('app');

  root.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    try {
      if (action === 'nav') {
        navigate(el.dataset.view, { studyTab: el.dataset.studyTab });
        return;
      }

      if (action === 'open-ask') {
        state.askOpen = true;
        notify();
        setTimeout(() => document.getElementById('askInput')?.focus(), 80);
        return;
      }

      if (action === 'close-ask') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        state.askOpen = false;
        notify();
        return;
      }

      if (action === 'ask-shortcut') {
        const q = el.dataset.q || '';
        const input = document.getElementById('askInput');
        if (q.endsWith(' ')) {
          if (input) {
            input.value = q;
            input.focus();
          }
        } else {
          await handleAskSubmit(q);
        }
        return;
      }

      // Day & Mini-calendar
      if (action === 'toggle-gym-date') {
        await toggleGymDate(el.dataset.date);
        return;
      }

      if (action === 'toggle-cal-expand') {
        state.calExpanded = !state.calExpanded;
        if (!state.calExpanded) state.calMonthOffset = 0;
        notify();
        return;
      }

      if (action === 'cal-prev') {
        state.calMonthOffset -= 1;
        notify();
        return;
      }

      if (action === 'cal-next') {
        if (state.calMonthOffset < 0) state.calMonthOffset += 1;
        notify();
        return;
      }

      // Schedule Modal & Editor
      if (action === 'open-schedule-modal') {
        state.scheduleModalOpen = true;
        state.scheduleEditItem = null;
        notify();
        return;
      }

      if (action === 'close-schedule-modal') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        state.scheduleModalOpen = false;
        state.scheduleEditItem = null;
        notify();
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
        notify();
        return;
      }

      if (action === 'edit-pair') {
        const found = state.schedule.find((p) => p.id === el.dataset.id);
        if (found) {
          state.scheduleEditItem = { ...found };
          notify();
        }
        return;
      }

      if (action === 'cancel-edit-pair') {
        state.scheduleEditItem = null;
        notify();
        return;
      }

      if (action === 'delete-pair') {
        state.scheduleEditItem = null;
        await deleteScheduleItem(el.dataset.id);
        showToast('Пара удалена');
        return;
      }

      // Study & Units
      if (action === 'study-tab') {
        state.studyTab = el.dataset.tab;
        notify();
        return;
      }

      if (action === 'open-unit') {
        const uid = Number(el.dataset.unit);
        const prog = getUnitProgress(uid);
        if (prog.status === 'new') {
          await saveUnitProgress(uid, { status: 'in_progress', step: 1 });
        }
        navigate('lesson', { unitId: uid });
        return;
      }

      if (action === 'lesson-step') {
        const s = Number(el.dataset.step);
        const uid = state.activeLessonId;
        const prog = getUnitProgress(uid);
        const content = getUnitContent(uid);
        const patch = { step: s };
        if (prog.status === 'new') patch.status = 'in_progress';
        if (s === 4 && content && (!prog.dialogueMessages || prog.dialogueMessages.length === 0)) {
          patch.dialogueMessages = [{ id: `open-${Date.now()}`, role: 'ai', text: content.dialogue.openingLine, ts: Date.now() }];
        }
        await saveUnitProgress(uid, patch);
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (action === 'generate-unit') {
        const uid = Number(el.dataset.unit);
        const meta = getUnitMeta(uid);
        state.busy = true;
        notify();
        try {
          const generated = await generateUnitOnDemand(meta);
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
        await saveUnitProgress(uid, { warmupIdx: (prog.warmupIdx || 0) + 1 });
        return;
      }

      if (action === 'toggle-fix') {
        const id = el.dataset.id;
        state.expandedFixes[id] = !state.expandedFixes[id];
        notify();
        return;
      }

      if (action === 'finish-unit-dialogue') {
        const uid = state.activeLessonId;
        const meta = getUnitMeta(uid);
        const prog = getUnitProgress(uid);
        state.busy = true;
        notify();
        try {
          const res = await summarizeUnitDialogue(meta, prog.dialogueMessages || []);
          const verdict = res.verdict === 'mastered' ? 'mastered' : 'review';
          await saveUnitProgress(uid, { status: verdict, summary: res });
          await updateLearnerProfile({
            grammarLevel: res.grammarLevel || state.meta.learnerProfile.grammarLevel,
            vocabLevel: res.vocabLevel || state.meta.learnerProfile.vocabLevel,
            overallLevel: res.overallLevel || state.meta.learnerProfile.overallLevel
          });
          showToast(verdict === 'mastered' ? `Unit ${uid} усвоен` : 'Отмечено на повтор');
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }

      if (action === 'reset-unit-dialogue') {
        const uid = state.activeLessonId;
        const content = getUnitContent(uid);
        await saveUnitProgress(uid, {
          dialogueMessages: [{ id: `open-${Date.now()}`, role: 'ai', text: content.dialogue.openingLine, ts: Date.now() }],
          goalCount: 0,
          summary: null
        });
        return;
      }

      // Free Chats
      if (action === 'prompt-new-chat') {
        newChatModalOpen = true;
        notify();
        return;
      }

      if (action === 'close-new-chat') {
        if (el.classList.contains('sheet-backdrop') && e.target !== el) return;
        newChatModalOpen = false;
        notify();
        return;
      }

      if (action === 'open-chat') {
        navigate('freechat', { chatId: el.dataset.id });
        return;
      }

      if (action === 'summarize-chat') {
        const chat = state.freeChats[state.activeChatId];
        if (!chat) return;
        state.busy = true;
        notify();
        try {
          const res = await summarizeFreeChat(chat);
          chat.lastSummary = res;
          await saveFreeChat(chat);
          await updateLearnerProfile({
            grammarLevel: res.grammarLevel || state.meta.learnerProfile.grammarLevel,
            vocabLevel: res.vocabLevel || state.meta.learnerProfile.vocabLevel,
            overallLevel: res.overallLevel || state.meta.learnerProfile.overallLevel
          });
          for (const err of res.topErrors || []) {
            await recordError(err);
          }
          showToast('Профиль обновлён');
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }

      // Diagnostic & Error Drill
      if (action === 'start-diagnostic') {
        state.diagnosticSession = { idx: 0, answers: [], result: null };
        navigate('diagnostic');
        return;
      }

      if (action === 'diag-skip') {
        await submitDiagnosticAnswer('');
        return;
      }

      if (action === 'start-drill') {
        const errors = state.meta.learnerProfile.recurringErrors || [];
        if (errors.length === 0) return;
        state.drillSession = { loading: true, idx: 0, items: [], results: [], done: false };
        navigate('drill');
        try {
          const items = await generateErrorDrillPrompts(errors);
          state.drillSession = { loading: false, idx: 0, items: items.slice(0, 5), results: [], done: false };
          notify();
        } catch (err) {
          state.drillSession = null;
          navigate('progress');
          throw err;
        }
        return;
      }

      if (action === 'drill-next') {
        const sess = state.drillSession;
        if (!sess) return;
        if (sess.idx + 1 >= sess.items.length) {
          sess.done = true;
        } else {
          sess.idx += 1;
        }
        notify();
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
        const res = await testApiKey(firstKey);
        const priority = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
        const nonChatRe = /(tts|image|audio|embedding|robotics|computer-use|veo|imagen|live|aqa|bison|gecko)/i;
        const textModels = res.models.filter((m) => !nonChatRe.test(m));
        const found = priority.filter((m) => textModels.includes(m));
        const extra = textModels.filter((m) => !found.includes(m) && (m.includes('hydrogen') || m.includes('flash'))).slice(0, 3);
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
        a.download = `mylifeapp-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Бэкап сохранён');
        return;
      }
    } catch (err) {
      showToast(err.message || 'Ошибка', 'err');
    }
  });

  // Inputs (Search, API Keys, Backup File)
  root.addEventListener('input', async (e) => {
    const el = e.target;
    if (el.dataset.action === 'course-search') {
      state.courseSearch = el.value;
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

  // Escape closes any open modal/sheet
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (state.askOpen || state.scheduleModalOpen || newChatModalOpen)) {
      state.askOpen = false;
      state.scheduleModalOpen = false;
      state.scheduleEditItem = null;
      newChatModalOpen = false;
      notify();
    }
  });

  // Enter-to-send for chat textareas
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && (e.target.id === 'unitChatInput' || e.target.id === 'freeChatInput')) {
      e.preventDefault();
      e.target.closest('form')?.requestSubmit();
    }
  });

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

      if (formId === 'newChatForm') {
        const fd = new FormData(form);
        newChatModalOpen = false;
        await createFreeChat(String(fd.get('title') || ''), String(fd.get('topic') || ''));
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

      if (formId === 'step1Form') {
        const answer = String(new FormData(form).get('answer') || '').trim();
        if (!answer) return;
        const uid = state.activeLessonId;
        const meta = getUnitMeta(uid);
        const content = getUnitContent(uid);
        state.busy = true;
        notify();
        try {
          const fb = await evaluateStep1Check(meta, content, answer);
          chatDrafts[`step1-${uid}`] = '';
          await saveUnitProgress(uid, { checkAnswer: answer, checkFeedback: fb, status: 'in_progress' });
          await markEnglishToday();
        } finally {
          state.busy = false;
          notify();
        }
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
          await saveUnitProgress(uid, { warmupHistory: nextHist });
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

        const uid = state.activeLessonId;
        const meta = getUnitMeta(uid);
        const content = getUnitContent(uid);
        const prog = getUnitProgress(uid);
        const prevMsgs = prog.dialogueMessages && prog.dialogueMessages.length
          ? prog.dialogueMessages
          : [{ id: 'open', role: 'ai', text: content.dialogue.openingLine, ts: Date.now() }];

        state.busy = true;
        notify();
        try {
          const res = await runUnitDialogueTurn(meta, content, prevMsgs, text);
          const userMsg = {
            id: `u-${Date.now()}`,
            role: 'user',
            text,
            correction: res.correction || null,
            ts: Date.now()
          };
          const aiMsg = {
            id: `a-${Date.now() + 1}`,
            role: 'ai',
            text: res.reply,
            ts: Date.now() + 1
          };
          chatDrafts[`unit-${uid}`] = '';
          const nextGoal = (prog.goalCount || 0) + (res.goalHit ? 1 : 0);
          await saveUnitProgress(uid, {
            dialogueMessages: [...prevMsgs, userMsg, aiMsg],
            goalCount: nextGoal,
            status: prog.status === 'new' ? 'in_progress' : prog.status
          });
          if (res.correction) await recordError(res.correction);
          if (res.learnerSignal) {
            await updateLearnerProfile({
              grammarLevel: res.learnerSignal.grammarLevel || state.meta.learnerProfile.grammarLevel,
              vocabLevel: res.learnerSignal.vocabLevel || state.meta.learnerProfile.vocabLevel
            });
          }
          await markEnglishToday();
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }

      if (formId === 'freeChatForm') {
        const input = form.querySelector('textarea');
        const text = (input?.value || '').trim();
        if (!text || state.busy) return;

        const chat = state.freeChats[state.activeChatId];
        if (!chat) return;

        state.busy = true;
        notify();
        try {
          const res = await runFreeChatTurn(chat, text);
          const userMsg = {
            id: `fu-${Date.now()}`,
            role: 'user',
            text,
            correction: res.correction || null,
            ts: Date.now()
          };
          const aiMsg = {
            id: `fa-${Date.now() + 1}`,
            role: 'ai',
            text: res.reply,
            ts: Date.now() + 1
          };
          chatDrafts[`chat-${chat.id}`] = '';
          chat.messages = [...(chat.messages || []), userMsg, aiMsg];
          await saveFreeChat(chat);
          if (res.correction) await recordError(res.correction);
          if (res.learnerSignal) {
            await updateLearnerProfile({
              grammarLevel: res.learnerSignal.grammarLevel || state.meta.learnerProfile.grammarLevel,
              vocabLevel: res.learnerSignal.vocabLevel || state.meta.learnerProfile.vocabLevel
            });
          }
          await markEnglishToday();
        } finally {
          state.busy = false;
          notify();
        }
        return;
      }

      if (formId === 'askForm') {
        const input = form.querySelector('input');
        const q = (input?.value || '').trim();
        if (!q || state.askBusy) return;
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

  if (sess.idx + 1 < DIAGNOSTIC_PROMPTS.length) {
    chatDrafts[`diag-${sess.idx}`] = '';
    sess.idx += 1;
    notify();
    return;
  }

  state.busy = true;
  notify();
  try {
    const res = await evaluateDiagnosticBatch(sess.answers);
    chatDrafts[`diag-${sess.idx}`] = '';
    sess.result = res;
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
  } finally {
    state.busy = false;
    notify();
  }
}
