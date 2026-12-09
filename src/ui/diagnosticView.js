import { state } from '../state/store.js';
import { DIAGNOSTIC_PROMPTS } from '../services/prompts.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { esc, headerAskBtnHtml } from './utils.js';

export function renderDiagnosticView(opts = {}) {
  const sess = state.diagnosticSession || { idx: 0, answers: [], result: null };
  const total = DIAGNOSTIC_PROMPTS.length;
  const headerAnimCls = opts.headerAnim ? ' header-enter' : '';
  const mainAnimCls = opts.screenAnim || opts.stepAnim || '';
  const pct = sess.result || sess.readyToEval ? 100 : Math.round((sess.idx / total) * 100);
  const subLabel = sess.result
    ? 'Готово'
    : sess.readyToEval
      ? `${total} / ${total}`
      : `${Math.min(sess.idx + 1, total)} / ${total}`;

  const headerHtml = `
    <header class="chat-header${headerAnimCls}">
      <div class="row-between" style="margin-bottom:10px;">
        <button class="btn-icon" data-action="go-back" data-fallback="${esc(state.returnViews?.diagnostic || 'study')}" aria-label="Назад">←</button>
        <div class="col" style="text-align:center;">
          <div style="font-size:14px; font-weight:600;">Диагностика пробелов</div>
          <div class="muted tabular" style="font-size:11px;">${subLabel}</div>
        </div>
        ${headerAskBtnHtml()}
      </div>
      <div class="bar-track slim">
        <div class="bar-ice" style="width:${pct}%;"></div>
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

  // All 10 answers are safely saved in IndexedDB — waiting for Gemini evaluation or retry
  if (sess.readyToEval) {
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:16px;">
        <section class="glass card-pad col gap-3 reveal-up">
          <div class="row-between">
            <div class="row gap-2">
              <span class="dot dot-ok"></span>
              <span class="title-sm">Все ответы сохранены</span>
            </div>
            <span class="ice-pill badge tabular">${sess.answers.length} / ${total}</span>
          </div>

          ${state.busy ? `
            <div class="glass-inset card-pad-sm col gap-2" style="align-items:center; padding:18px 14px;">
              <div class="typing"><span></span><span></span><span></span></div>
              <div class="muted" style="font-size:13px;">Анализирую ${sess.answers.length} ответов…</div>
            </div>
          ` : `
            ${sess.evalError ? `
              <div class="glass-inset card-pad-sm row gap-2" style="align-items:flex-start;">
                <span class="dot dot-err" style="margin-top:6px;"></span>
                <div style="font-size:13px; color:var(--text-secondary);">${esc(sess.evalError)}</div>
              </div>
            ` : ''}

            <button class="btn-primary w-full" data-action="retry-diagnostic-eval">Повторить проверку →</button>
            <div class="row gap-2">
              <button class="btn-secondary" style="flex:1;" data-action="nav" data-view="settings">Настройки</button>
              <button class="btn-secondary" data-action="reset-diagnostic">Заново</button>
            </div>
          `}
        </section>
      </main>
    `;
  }

  const item = DIAGNOSTIC_PROMPTS[sess.idx] || DIAGNOSTIC_PROMPTS[0];
  return `
    ${headerHtml}
    <main class="screen${mainAnimCls}" style="padding-top:16px;">
      <section class="glass card-pad col gap-3">
        <div class="row-between">
          <span class="kicker ice">${esc(item.topic)}</span>
          ${sess.idx > 0 ? `<button type="button" class="muted" style="font-size:11.5px;" data-action="reset-diagnostic">Заново</button>` : ''}
        </div>
        <div class="glass-inset card-pad-sm" style="font-size:15.5px; font-weight:500;">
          «${esc(item.ru)}»
        </div>
        <form id="diagForm" class="col gap-2">
          <textarea class="field" rows="1" enterkeyhint="enter" name="answer" data-draft-key="diag-${sess.idx}" placeholder="Напиши перевод на английском…" ${state.busy ? 'disabled' : ''}></textarea>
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
          <textarea class="field" rows="1" enterkeyhint="enter" name="answer" data-draft-key="drill-${sess.idx}" placeholder="Напиши перевод…" ${state.busy ? 'disabled' : ''}>${esc(latest?.answer || '')}</textarea>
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
