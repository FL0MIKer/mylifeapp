import { state } from '../state/store.js';
import { DIAGNOSTIC_PROMPTS } from '../services/prompts.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { esc, headerAskBtnHtml } from './utils.js';

export function renderDiagnosticView(opts = {}) {
  const sess = state.diagnosticSession || { idx: 0, answers: [], result: null };
  const total = DIAGNOSTIC_PROMPTS.length;
  const headerAnimCls = opts.headerAnim ? ' header-enter' : '';
  const mainAnimCls = opts.screenAnim || opts.stepAnim || '';

  const headerHtml = `
    <header class="chat-header${headerAnimCls}">
      <div class="row-between" style="margin-bottom:10px;">
        <button class="btn-icon" data-action="go-back" data-fallback="${esc(state.returnViews?.diagnostic || 'study')}" aria-label="Назад">←</button>
        <div class="col" style="text-align:center;">
          <div style="font-size:14px; font-weight:600;">Диагностика пробелов</div>
          <div class="muted tabular" style="font-size:11px;">${sess.result ? 'Готово' : `${Math.min(sess.idx + 1, total)} / ${total}`}</div>
        </div>
        ${headerAskBtnHtml()}
      </div>
      <div class="bar-track slim">
        <div class="bar-ice" style="width:${sess.result ? 100 : Math.round((sess.idx / total) * 100)}%;"></div>
      </div>
    </header>
  `;

  if (sess.result) {
    const r = sess.result;
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:16px;">
        <section class="glass card-pad col gap-3 reveal-up">
          <div class="row-between">
            <div class="title-md">Результат</div>
            <span class="ice-pill badge">${esc(r.overallLevel)}</span>
          </div>
          <div class="muted" style="font-size:13.5px;">${esc(r.summaryRu)}</div>

          ${(r.weakUnits || []).length ? `
            <div class="col gap-2">
              <div class="kicker">Приоритетные юниты</div>
              ${r.weakUnits.slice(0, 5).map((uid) => {
                const m = getUnitMeta(uid);
                return `
                  <button class="glass-inset card-pad-sm row-between w-full" data-action="open-unit" data-unit="${uid}">
                    <span style="font-size:13px;">Unit ${uid} · ${esc(m?.title || '')}</span>
                    <span class="dot dot-warn"></span>
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          <button class="btn-primary w-full" data-action="nav" data-view="study">Перейти к курсу</button>
        </section>
      </main>
    `;
  }

  const item = DIAGNOSTIC_PROMPTS[sess.idx];
  return `
    ${headerHtml}
    <main class="screen${mainAnimCls}" style="padding-top:16px;">
      <section class="glass card-pad col gap-3">
        <div class="kicker ice">${esc(item.topic)}</div>
        <div class="glass-inset card-pad-sm" style="font-size:15.5px; font-weight:500;">
          «${esc(item.ru)}»
        </div>
        <form id="diagForm" class="col gap-2">
          <textarea class="field" name="answer" data-draft-key="diag-${sess.idx}" placeholder="Напиши перевод на английском…" ${state.busy ? 'disabled' : ''}></textarea>
          <div class="row gap-2">
            <button type="button" class="btn-secondary" data-action="diag-skip" ${state.busy ? 'disabled' : ''}>Не знаю</button>
            <button type="submit" class="btn-primary" style="flex:1;" ${state.busy ? 'disabled' : ''}>
              ${state.busy ? 'Анализирую…' : sess.idx + 1 === total ? 'Завершить' : 'Дальше →'}
            </button>
          </div>
        </form>
      </section>
    </main>
  `;
}

export function renderDrillView(opts = {}) {
  const sess = state.drillSession;
  const headerAnimCls = opts.headerAnim ? ' header-enter' : '';
  const mainAnimCls = opts.screenAnim || opts.stepAnim || '';
  const headerHtml = `
    <header class="chat-header${headerAnimCls}">
      <div class="row-between">
        <button class="btn-icon" data-action="go-back" data-fallback="progress" aria-label="Назад">←</button>
        <div class="col" style="text-align:center;">
          <div style="font-size:14px; font-weight:600;">Отработка пробелов</div>
          <div class="muted tabular" style="font-size:11px;">${sess && sess.items.length ? `${Math.min(sess.idx + 1, sess.items.length)} / ${sess.items.length}` : 'Загрузка…'}</div>
        </div>
        ${headerAskBtnHtml()}
      </div>
    </header>
  `;

  if (!sess || sess.loading) {
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:20px;">
        <section class="glass card-pad col gap-3" style="align-items:center;">
          <div class="typing"><span></span><span></span><span></span></div>
          <div class="muted" style="font-size:13px;">Подбираю 5 фраз под твои ошибки…</div>
        </section>
      </main>
    `;
  }

  if (sess.done) {
    const passed = sess.results.filter((r) => r.passed).length;
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:16px;">
        <section class="glass card-pad col gap-3 reveal-up">
          <div class="row-between">
            <div class="title-md">Сессия завершена</div>
            <span class="ice-pill badge tabular">${passed} / ${sess.items.length}</span>
          </div>
          <div class="col gap-2">
            ${sess.results.map((r) => `
              <div class="glass-inset card-pad-sm col gap-1">
                <div class="row gap-2">
                  <span class="dot ${r.passed ? 'dot-ok' : 'dot-warn'}"></span>
                  <span style="font-size:13px; font-weight:500;">${esc(r.better)}</span>
                </div>
                <div class="muted" style="font-size:11.5px;">${esc(r.feedbackRu)}</div>
              </div>
            `).join('')}
          </div>
          <button class="btn-primary w-full" data-action="go-back" data-fallback="progress">Готово</button>
        </section>
      </main>
    `;
  }

  const item = sess.items[sess.idx];
  const latest = sess.results[sess.idx];

  return `
    ${headerHtml}
    <main class="screen${mainAnimCls}" style="padding-top:16px;">
      <section class="glass card-pad col gap-3">
        <div class="kicker ice">${esc(item.errorTag)}</div>
        <div class="glass-inset card-pad-sm" style="font-size:15px; font-weight:500;">
          «${esc(item.ru)}»
        </div>
        <form id="drillForm" class="col gap-2">
          <textarea class="field" name="answer" data-draft-key="drill-${sess.idx}" placeholder="Напиши перевод…" ${state.busy ? 'disabled' : ''}>${esc(latest?.answer || '')}</textarea>
          <button type="submit" class="btn-primary w-full" ${state.busy ? 'disabled' : ''}>
            ${state.busy ? 'Проверяю…' : 'Проверить'}
          </button>
        </form>
        ${latest ? `
          <div class="glass-inset card-pad-sm col gap-1 reveal-up">
            <div class="row gap-2">
              <span class="dot ${latest.passed ? 'dot-ok' : 'dot-warn'}"></span>
              <span style="font-size:13.5px; font-weight:500;">${esc(latest.better)}</span>
            </div>
            <div class="muted" style="font-size:12px;">${esc(latest.feedbackRu)}</div>
          </div>
          <button class="btn-primary w-full reveal-up" data-action="drill-next">
            ${sess.idx + 1 >= sess.items.length ? 'Итог →' : 'Дальше →'}
          </button>
        ` : ''}
      </section>
    </main>
  `;
}
