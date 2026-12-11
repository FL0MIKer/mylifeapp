import { state, getUnitProgress, getDueVocab } from '../state/store.js';
import { MURPHY_RED_BLOCKS } from '../data/murphyRed.js';
import { CURATED_UNITS } from '../data/curatedUnits.js';
import { esc, formatRelativeDate } from './utils.js';
import { ICONS } from './icons.js';

function renderCourseTab() {
  const q = (state.courseSearch || '').trim().toLowerCase();

  const blocksHtml = MURPHY_RED_BLOCKS.map((block) => {
    const filtered = block.units.filter((u) => {
      if (!q) return true;
      return (
        String(u.id).includes(q) ||
        u.title.toLowerCase().includes(q) ||
        u.ru.toLowerCase().includes(q) ||
        block.title.toLowerCase().includes(q)
      );
    });
    if (filtered.length === 0) return '';

    return `
      <div class="col gap-2">
        <div class="kicker" style="padding:4px 4px 0;">${esc(block.title)}</div>
        ${filtered.map((u) => {
          const prog = getUnitProgress(u.id);
          const isActive = u.id === state.meta.activeUnitId;
          const isCurated = Boolean(CURATED_UNITS[u.id]);

          let statusHtml = '';
          if (prog.status === 'mastered') {
            statusHtml = `<span class="row gap-1 muted" style="font-size:11.5px;"><span class="dot dot-ok"></span>Усвоено</span>`;
          } else if (prog.status === 'review') {
            statusHtml = `<span class="row gap-1 muted" style="font-size:11.5px;"><span class="dot dot-warn"></span>Повтор</span>`;
          } else if (prog.status === 'in_progress') {
            statusHtml = `<span class="row gap-1 ice" style="font-size:11.5px;"><span class="dot dot-ice"></span>Шаг ${prog.step}/4</span>`;
          } else {
            statusHtml = `<span class="dim" style="font-size:11.5px;">${esc(u.ru)}</span>`;
          }

          return `
            <button class="${isCurated || prog.status !== 'new' ? 'glass' : 'glass-inset'} unit-item ${isActive ? 'active-unit' : ''}" data-action="open-unit" data-unit="${u.id}">
              <div class="col min-w-0" style="gap:3px; flex:1;">
                <div class="truncate" style="font-size:13.5px; font-weight:${isActive ? '600' : '500'};">Unit ${u.id} · ${esc(u.title)}</div>
                ${statusHtml}
              </div>
              ${isActive
                ? `<span class="btn-primary" style="padding:5px 12px; font-size:11.5px; border-radius:99px;">Открыть</span>`
                : `<span class="dim tabular" style="font-size:11.5px;">${u.id}</span>`
              }
            </button>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  const diag = state.diagnosticSession;
  const diagSaved = diag && !diag.result && ((diag.answers || []).length > 0 || diag.readyToEval)
    ? (diag.answers || []).length
    : 0;

  return `
    ${!state.meta.diagnosticDone || diagSaved > 0 ? `
      <section class="glass card-pad-sm row-between">
        <div class="min-w-0">
          <div style="font-size:13.5px; font-weight:600;">Диагностика пробелов · 5 мин</div>
          <div class="muted" style="font-size:11.5px; margin-top:2px;">${diagSaved > 0 ? `Сохранено ${diagSaved} / 10` : '10 фраз на перевод'}</div>
        </div>
        <button class="ice-pill badge" style="padding:7px 14px; font-size:12px;" data-action="start-diagnostic">${diagSaved > 0 ? 'Продолжить' : 'Начать'}</button>
      </section>
    ` : ''}

    <input
      id="courseSearchInput"
      class="field"
      type="search"
      placeholder="Поиск"
      value="${esc(state.courseSearch)}"
      data-action="course-search"
    />

    <div class="col gap-4">
      ${blocksHtml || `<div class="muted" style="text-align:center; padding:24px 0; font-size:13px;">Ничего не найдено</div>`}
    </div>
  `;
}

function renderVocabTab() {
  const list = state.vocab || [];
  const due = getDueVocab();
  const masteredCount = list.filter((v) => (v.box || 0) >= 3).length;

  return `
    <section class="glass card-pad col gap-3">
      <div class="row-between">
        <div class="title-sm">Карточки</div>
        <span class="muted tabular" style="font-size:11.5px;">${list.length} фраз · усвоено ${masteredCount}</span>
      </div>

      ${list.length > 0 ? `
        <button class="btn-primary w-full" data-action="start-cards" data-mode="${due.length > 0 ? 'due' : 'all'}">
          ${due.length > 0 ? `Учить на повтор (${due.length})` : `Повторить колоду (${list.length})`}
        </button>
      ` : `
        <button class="btn-primary w-full" data-action="generate-vocab-pack" ${state.busy ? 'disabled' : ''}>
          ${state.busy ? 'Подбираю 5 фраз…' : '+ Подобрать 5 живых фраз'}
        </button>
      `}

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button class="btn-secondary" style="font-size:12.5px;" data-action="generate-vocab-pack" ${state.busy ? 'disabled' : ''}>
          ${state.busy ? 'Загрузка…' : '+ 5 новых фраз'}
        </button>
        <button class="btn-secondary" style="font-size:12.5px;" data-action="open-add-vocab">Своя фраза</button>
      </div>
    </section>

    ${list.length > 0 ? `
      <div class="col gap-2">
        ${list.map((v) => {
          const isMastered = (v.box || 0) >= 3;
          const isDue = (v.nextReviewAt || 0) <= Date.now();
          const dotCls = isMastered ? 'dot-ok' : isDue ? 'dot-ice' : 'dot-off';
          return `
            <div class="glass-inset vocab-row">
              <div class="row-between" style="gap:8px;">
                <div class="row gap-2 min-w-0" style="flex:1;">
                  <span class="dot ${dotCls}"></span>
                  <span style="font-size:14px; font-weight:500;">${esc(v.en)}</span>
                </div>
                <div class="row gap-1" style="flex-shrink:0;">
                  <button class="btn-icon" style="width:28px;height:28px;" data-action="speak-text" data-text="${esc(v.en)}" aria-label="Озвучить">${ICONS.volume}</button>
                  <button class="btn-icon" style="width:28px;height:28px;" data-action="remove-vocab" data-id="${esc(v.id)}" aria-label="Удалить">${ICONS.close}</button>
                </div>
              </div>
              <div class="muted" style="font-size:12.5px; padding-left:14px;">${esc(v.ru)}</div>
              ${v.example ? `<div class="dim" style="font-size:11.5px; padding-left:14px; line-height:1.38;">${esc(v.example)}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="muted" style="text-align:center; padding:18px 8px; font-size:13px;">
        Сохраняй полезные фразы прямо из уроков и правок, или нажми «+ Подобрать 5 живых фраз»
      </div>
    `}
  `;
}

function renderChatsTab() {
  const chats = Object.values(state.freeChats || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  return `
    <button class="btn-primary w-full" data-action="prompt-new-chat">+ Новый диалог</button>

    <div class="col gap-2">
      ${chats.map((c) => {
        const msgs = c.messages || [];
        const last = msgs[msgs.length - 1];
        const fixCount = msgs.filter((m) => m.correction).length;
        return `
          <button class="glass card-pad-sm col gap-2 w-full" style="text-align:left;" data-action="open-chat" data-id="${esc(c.id)}">
            <div class="row-between w-full">
              <div class="row gap-2 min-w-0">
                <span class="dot dot-ice"></span>
                <span class="truncate" style="font-size:14px; font-weight:600;">${esc(c.title)}</span>
              </div>
              <span class="muted" style="font-size:11px; flex-shrink:0;">${esc(formatRelativeDate(c.updatedAt))}</span>
            </div>
            <div class="muted truncate" style="font-size:12.5px;">${esc(last ? last.text : c.topic)}</div>
            <div class="row gap-2 dim" style="font-size:11px;">
              <span>${msgs.length} сообщ.</span>
              ${fixCount ? `<span>·</span><span>${fixCount} правок</span>` : ''}
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function renderStudyView(opts = {}) {
  const segMap = { course: 0, vocab: 1, chats: 2 };
  const segTo = segMap[state.studyTab] ?? 0;
  const segFrom = typeof opts.prevStudySeg === 'number' ? opts.prevStudySeg : segTo;
  const screenCls = `screen${opts.screenAnim || ''}`;
  const contentCls = opts.studyTabChanged ? 'col gap-3 tab-fade' : 'col gap-3';
  const dueCount = getDueVocab().length;

  return `
    <main class="${screenCls}">
      <header class="screen-header">
        <div>
          <div class="kicker">Английский</div>
          <h1 class="title-lg">Обучение</h1>
        </div>
        <span class="glass-pill badge">Красный Мёрфи</span>
      </header>

      <div class="seg-wrap seg-3">
        <div class="seg-indicator" style="--seg-idx:${segFrom};" data-seg-to="${segTo}"></div>
        <button class="seg-btn ${state.studyTab === 'course' ? 'active' : ''}" data-action="study-tab" data-tab="course">Курс</button>
        <button class="seg-btn ${state.studyTab === 'vocab' ? 'active' : ''}" data-action="study-tab" data-tab="vocab">Слова${dueCount > 0 ? ` · ${dueCount}` : ''}</button>
        <button class="seg-btn ${state.studyTab === 'chats' ? 'active' : ''}" data-action="study-tab" data-tab="chats">Чаты</button>
      </div>

      <div class="${contentCls}">
        ${state.studyTab === 'course' ? renderCourseTab() : state.studyTab === 'vocab' ? renderVocabTab() : renderChatsTab()}
      </div>
    </main>
  `;
}
