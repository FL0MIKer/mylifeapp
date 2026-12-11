import { state } from '../state/store.js';
import { esc, headerAskBtnHtml } from './utils.js';
import { ICONS } from './icons.js';

function maskPhraseInExample(example, phrase) {
  const ex = String(example || '').trim();
  const ph = String(phrase || '').trim();
  if (!ex || !ph) return '';
  // Try exact match first, otherwise match core words (ignoring "someone"/"something"/"one's")
  const core = ph
    .replace(/\b(someone|something|one['’]s|be)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const target = core.length >= 3 ? core : ph;
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isSingleWord = !/\s/.test(target);
  const re = isSingleWord ? new RegExp(`\\b${escaped}[a-z]*\\b`, 'i') : new RegExp(escaped, 'i');
  if (re.test(ex)) {
    return ex.replace(re, '_____');
  }
  return '';
}

export function renderCardsView(opts = {}) {
  const sess = state.cardSession;
  const headerAnimCls = opts.headerAnim ? ' header-enter' : '';
  const mainAnimCls = opts.screenAnim || opts.stepAnim || '';

  const total = sess?.total || 0;
  const doneCount = sess?.doneCount || 0;
  const pct = total > 0 ? Math.min(100, Math.round((doneCount / total) * 100)) : 0;
  const subLabel = !sess || sess.done
    ? 'Готово'
    : `${Math.min(doneCount + 1, total)} / ${total}`;

  const headerHtml = `
    <header class="chat-header${headerAnimCls}">
      <div class="row-between" style="margin-bottom:10px;">
        <button class="btn-icon" data-action="go-back" data-fallback="study" data-study-tab="vocab" aria-label="Назад">${ICONS.back}</button>
        <div class="col" style="text-align:center;">
          <div style="font-size:14px; font-weight:600;">Карточки</div>
          <div class="muted tabular" style="font-size:11px;">${subLabel}</div>
        </div>
        ${headerAskBtnHtml()}
      </div>
      <div class="bar-track slim">
        <div class="bar-ice" style="width:${sess?.done ? 100 : pct}%;"></div>
      </div>
    </header>
  `;

  if (!sess || sess.done || !sess.queue?.length) {
    const remembered = sess?.remembered || 0;
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:20px;">
        <section class="glass card-pad col gap-3 reveal-up" style="text-align:center; padding:26px 18px;">
          <div class="row" style="justify-content:center; gap:8px;">
            <span class="dot dot-ok"></span>
            <span class="title-md">Повторение завершено</span>
          </div>
          ${total > 0 ? `<div class="muted" style="font-size:13.5px;">Уверенно вспомнил ${remembered} из ${total}</div>` : ''}
          <div class="col gap-2" style="margin-top:6px;">
            <button class="btn-primary w-full" data-action="go-back" data-fallback="study" data-study-tab="vocab">К словарю</button>
            <button class="btn-secondary w-full" data-action="generate-vocab-pack" ${state.busy ? 'disabled' : ''}>
              ${state.busy ? 'Подбираю…' : '+ 5 слов и фраз'}
            </button>
          </div>
        </section>
      </main>
    `;
  }

  const currentId = sess.queue[0];
  const item = (state.vocab || []).find((v) => v.id === currentId);
  if (!item) {
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:20px;">
        <button class="btn-primary w-full" data-action="go-back" data-fallback="study" data-study-tab="vocab">К словарю</button>
      </main>
    `;
  }

  const maskedExample = !sess.flipped ? maskPhraseInExample(item.example, item.en) : '';

  return `
    ${headerHtml}
    <main class="screen${mainAnimCls}" style="padding-top:20px; justify-content:space-between;">
      <section class="glass flashcard${sess.flipped ? ' is-flipped' : ''}" data-action="flip-card">
        <div class="row-between w-full" style="margin-bottom:auto;">
          <span class="kicker ice">${item.unitId ? `Unit ${item.unitId}` : 'Словарь'}</span>
          ${sess.flipped ? `
            <button class="btn-icon" style="width:32px;height:32px;" data-action="speak-text" data-text="${esc(item.en)}" aria-label="Озвучить">${ICONS.volume}</button>
          ` : `<span class="dim" style="font-size:11px;">Нажми, чтобы открыть</span>`}
        </div>

        <div class="col gap-3" style="margin:24px 0; text-align:center;">
          ${!sess.flipped ? `
            <div style="font-size:21px; font-weight:600; line-height:1.3;">${esc(item.ru)}</div>
            ${maskedExample ? `<div class="glass-inset card-pad-sm muted" style="font-size:13.5px; line-height:1.45;">${esc(maskedExample)}</div>` : ''}
          ` : `
            <div class="reveal-up col gap-3">
              <div style="font-size:22px; font-weight:600; color:#fff; line-height:1.25;">${esc(item.en)}</div>
              <div class="muted" style="font-size:14px;">${esc(item.ru)}</div>
              ${item.example ? `
                <div class="glass-inset card-pad-sm row-between" style="text-align:left; gap:10px;">
                  <span style="font-size:13px; color:var(--text-secondary); line-height:1.42;">${esc(item.example)}</span>
                  <button class="btn-icon" style="width:28px;height:28px;flex-shrink:0;" data-action="speak-text" data-text="${esc(item.example)}" aria-label="Озвучить пример">${ICONS.volume}</button>
                </div>
              ` : ''}
            </div>
          `}
        </div>

        <div class="row" style="justify-content:center; margin-top:auto;">
          <span class="dim tabular" style="font-size:11px;">Уровень закрепления: ${item.box || 0} / 5</span>
        </div>
      </section>

      <div class="col gap-2" style="padding-top:14px;">
        ${!sess.flipped ? `
          <button class="btn-primary w-full" data-action="flip-card">Показать ответ</button>
        ` : `
          <div class="row gap-2 reveal-up">
            <button class="btn-secondary" style="flex:1;" data-action="rate-card" data-remembered="0">Ещё раз</button>
            <button class="btn-primary" style="flex:1;" data-action="rate-card" data-remembered="1">Помню</button>
          </div>
        `}
      </div>
    </main>
  `;
}
