import { state, getUnitProgress, getUnitContent, getUnitVocab, getVocabByEn, getActiveChatVocab, isVocabSimilar } from '../state/store.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { IRREGULAR_VERB_UNITS } from '../data/irregularVerbs.js';
import { esc, headerAskBtnHtml, renderFixChip, formatRecTime } from './utils.js';
import { ICONS } from './icons.js';

const STEP_LABELS = ['Правило', 'Прогрев', 'Диалог'];

export function renderLessonView(opts = {}) {
  const unitId = state.activeLessonId || state.meta.activeUnitId || 15;
  const meta = getUnitMeta(unitId) || { id: unitId, title: `Unit ${unitId}`, ru: '' };
  const prog = getUnitProgress(unitId);
  const content = getUnitContent(unitId);
  const step = Math.max(1, Math.min(3, prog.step || 1));
  const showVerbs = Boolean(content && IRREGULAR_VERB_UNITS.has(Number(unitId)));
  const verbColLabel = Number(unitId) <= 12 ? 'V2' : 'V3';
  const mainAnimCls = opts.screenAnim || opts.stepAnim || '';
  const headerAnimCls = opts.headerAnim && !(step === 3 && content) ? ' header-enter' : '';
  const newMsgIds = opts.newMsgIds || new Set();

  // Header with relocated "?" orb in top-right
  const subtitleHtml = content
    ? `Шаг ${step} из 3 · ${STEP_LABELS[step - 1]}`
    : (meta.ru ? esc(meta.ru) : 'Урок не собран');

  const headerHtml = `
    <header class="chat-header${headerAnimCls}">
      <div class="row-between" style="margin-bottom:${content ? '10px' : '0'};">
        <button class="btn-icon" data-action="go-back" data-fallback="${esc(state.returnViews?.lesson || 'study')}" aria-label="Назад">${ICONS.back}</button>
        <div class="col min-w-0" style="text-align:center; flex:1;">
          <div class="truncate" style="font-size:14px; font-weight:600;">Unit ${meta.id} · ${esc(meta.title)}</div>
          <div class="muted truncate" style="font-size:11px;">${subtitleHtml}</div>
        </div>
        <div class="row gap-1" style="flex-shrink:0;">
          ${showVerbs ? `<button type="button" class="btn-icon v3-pill-btn" data-action="open-verbs" aria-label="Неправильные глаголы" title="Таблица V1 / V2 / V3">${verbColLabel}</button>` : ''}
          ${content ? `<button class="btn-icon" data-action="open-refresh-unit" aria-label="Обновить юнит" title="Обновить юнит под новые ошибки" ${state.busy ? 'disabled' : ''}>${ICONS.refresh}</button>` : ''}
          ${headerAskBtnHtml()}
        </div>
      </div>
      ${content ? `
        <div class="step-bars">
          ${[1, 2, 3].map((s) => `
            <button class="step-bar-btn" data-action="lesson-step" data-step="${s}" aria-label="Шаг ${s}">
              <div class="bar-track slim">
                <div class="bar-ice" style="width:${s <= step ? '100%' : '0%'};"></div>
              </div>
            </button>
          `).join('')}
        </div>
      ` : ''}
    </header>
  `;

  // Unit not yet curated or generated -> generate on demand via Gemini
  if (!content) {
    let statusBadgeHtml = '';
    if (prog.status === 'mastered') {
      statusBadgeHtml = `<span class="row gap-1 muted" style="font-size:12px;"><span class="dot dot-ok"></span>Усвоен</span>`;
    } else if (prog.status === 'review') {
      statusBadgeHtml = `<span class="row gap-1 muted" style="font-size:12px;"><span class="dot dot-warn"></span>Повтор</span>`;
    } else if (prog.status === 'in_progress') {
      statusBadgeHtml = `<span class="row gap-1 ice" style="font-size:12px;"><span class="dot dot-ice"></span>Шаг ${step}/3</span>`;
    }
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:20px;">
        <section class="glass card-pad col gap-3">
          <div class="row-between" style="gap:8px;">
            <div class="title-md">Unit ${meta.id} · ${esc(meta.title)}</div>
            ${statusBadgeHtml}
          </div>
          <div class="muted" style="font-size:13.5px;">${esc(meta.ru)}</div>
          <button class="btn-primary w-full" data-action="generate-unit" data-unit="${meta.id}" ${state.busy ? 'disabled' : ''}>
            ${state.busy ? 'Подготавливаю урок…' : 'Подготовить урок'}
          </button>
          ${prog.status === 'mastered' ? `
            <button class="btn-secondary w-full" data-action="unmark-unit-mastered" ${state.busy ? 'disabled' : ''}>Снять зачёт</button>
          ` : `
            <button class="btn-secondary w-full" data-action="mark-unit-mastered" ${state.busy ? 'disabled' : ''}>Засчитать самостоятельно</button>
          `}
          ${prog.status !== 'new' ? `
            <button class="btn-secondary w-full" style="color:var(--dot-err);" data-action="reset-unit-full" ${state.busy ? 'disabled' : ''}>Сбросить юнит</button>
          ` : ''}
        </section>
      </main>
    `;
  }

  // Step 1: Rule, Sentence Builders & Everyday Examples
  if (step === 1) {
    const builders = Array.isArray(content.builders) ? content.builders : [];
    const examples = Array.isArray(content.examples) ? content.examples : [];
    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:16px;">
        <section class="glass card-pad col gap-3">
          <div class="kicker ice">Шаг 1 · Правило</div>
          <div class="title-md">${esc(content.essence)}</div>

          <div class="glass-inset card-pad-sm mono ice" style="font-size:12.5px;">
            ${esc(content.formula)}
          </div>

          ${builders.length ? `
            <div class="col gap-2" style="padding-top:2px;">
              <div class="kicker" style="padding-left:2px;">Как строится</div>
              ${builders.map((b) => `
                <div class="glass-inset rule-builder-row">
                  <div class="row gap-2" style="align-items:center;">
                    <span class="rule-sign">${esc(b.sign || '+')}</span>
                    <span class="mono ice" style="font-size:12px; line-height:1.35;">${esc(b.pattern || '')}</span>
                  </div>
                  ${b.en ? `
                    <div class="row-between" style="gap:8px; padding-top:2px;">
                      <span style="font-size:13.5px; font-weight:500; color:#fff;">${esc(b.en)}</span>
                      <button type="button" class="btn-icon" style="width:26px;height:26px;flex-shrink:0;" data-action="speak-text" data-text="${esc(b.en)}" aria-label="Озвучить">${ICONS.volume}</button>
                    </div>
                  ` : ''}
                  ${b.ru ? `<div class="muted" style="font-size:12px;">${esc(b.ru)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${examples.length ? `
            <div class="col gap-2" style="padding-top:2px;">
              <div class="kicker" style="padding-left:2px;">Живые примеры</div>
              ${examples.map((ex) => `
                <div class="glass-inset rule-example-row">
                  <div class="row-between" style="gap:8px;">
                    <span style="font-size:13.5px; font-weight:500; color:#fff; line-height:1.4;">${esc(ex.en || '')}</span>
                    ${ex.en ? `<button type="button" class="btn-icon" style="width:26px;height:26px;flex-shrink:0;" data-action="speak-text" data-text="${esc(ex.en)}" aria-label="Озвучить">${ICONS.volume}</button>` : ''}
                  </div>
                  ${ex.ru ? `<div class="muted" style="font-size:12px;">${esc(ex.ru)}</div>` : ''}
                  ${ex.note ? `<div class="dim" style="font-size:11px;">${esc(ex.note)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="col gap-2">
            <div class="glass-inset card-pad-sm col gap-1">
              <div class="row gap-1 muted" style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.05em;">
                <span class="dot dot-warn"></span>Калька
              </div>
              <div class="strike muted" style="font-size:13.5px;">${esc(content.contrast.bad)}</div>
            </div>

            <div class="glass-inset card-pad-sm col gap-1" style="border-color:rgba(255,255,255,0.16);">
              <div class="row gap-1 ice" style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.05em;">
                <span class="dot dot-ok"></span>Естественно
              </div>
              <div style="font-size:14px; font-weight:500;">${esc(content.contrast.good)}</div>
              <div class="muted" style="font-size:12px;">${esc(content.contrast.why)}</div>
            </div>
          </div>

          ${(content.points || []).length ? `
            <div class="col gap-2" style="padding-top:4px;">
              ${content.points.map((pt) => `
                <div class="row gap-2" style="align-items:flex-start; font-size:13px; color:var(--text-secondary);">
                  <span class="dot dot-ice" style="margin-top:7px;"></span>
                  <span>${esc(pt)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </section>

        ${showVerbs ? `
          <button type="button" class="glass card-pad-sm row-between w-full" data-action="open-verbs">
            <div class="row gap-2 min-w-0">
              <span class="rule-sign">${verbColLabel}</span>
              <div class="col min-w-0" style="text-align:left; gap:1px;">
                <span style="font-size:13.5px; font-weight:600;">Неправильные глаголы</span>
                <span class="muted" style="font-size:11.5px;">Поиск V1 · V2 · V3 с озвучкой</span>
              </div>
            </div>
            <span class="ice" style="font-size:12px; font-weight:500; flex-shrink:0;">Открыть</span>
          </button>
        ` : ''}

        ${(() => {
          const vocabList = getUnitVocab(unitId).slice(0, 3);
          if (!vocabList.length) return '';
          const refreshingVocab = state.vocabRefreshingUnit === unitId;
          const pickedList = prog.chatVocab || [];
          const selectedCount = pickedList.length;
          return `
            <section class="glass card-pad col gap-2">
              <div class="row-between" style="margin-bottom:4px;">
                <span class="kicker ice">${selectedCount > 0 ? `Слова в чат · ${selectedCount} / 3` : 'Слова в чат · 3'}</span>
                <button class="ice" style="font-size:11.5px; font-weight:500;" data-action="refresh-unit-vocab" data-unit="${unitId}" ${refreshingVocab || state.busy ? 'disabled' : ''}>
                  ${refreshingVocab ? 'Обновляю…' : 'Другие слова'}
                </button>
              </div>
              <div class="col gap-2">
                ${vocabList.map((v) => {
                  const picked = pickedList.find((p) => isVocabSimilar(p.en, v.en));
                  const saved = getVocabByEn(v.en);
                  return `
                    <div class="glass-inset vocab-row">
                      <div class="row-between" style="gap:8px;">
                        <div class="col min-w-0" style="flex:1; gap:1px;">
                          <span style="font-size:13.5px; font-weight:500; color:#fff;">${esc(v.en)}</span>
                          <span class="muted" style="font-size:12px;">${esc(v.ru)}</span>
                        </div>
                        <div class="row gap-1" style="flex-shrink:0;">
                          <button class="btn-icon" style="width:28px;height:28px;" data-action="speak-text" data-text="${esc(v.en)}" aria-label="Озвучить">${ICONS.volume}</button>
                          ${picked?.used ? `
                            <span class="ice-pill badge" style="padding:5px 10px; font-size:11.5px;">
                              <span class="dot dot-ok"></span><span>Закреплено</span>
                            </span>
                          ` : picked ? `
                            <button class="ice-pill badge" style="padding:5px 10px; font-size:11.5px;"
                              data-action="toggle-chat-vocab"
                              data-en="${esc(v.en)}"
                              data-ru="${esc(v.ru)}"
                              data-example="${esc(v.example || '')}"
                              data-unit="${unitId}">
                              ${ICONS.check}<span>В чате</span>
                            </button>
                          ` : `
                            <button class="glass-pill badge" style="padding:5px 10px; font-size:11.5px;"
                              data-action="toggle-chat-vocab"
                              data-en="${esc(v.en)}"
                              data-ru="${esc(v.ru)}"
                              data-example="${esc(v.example || '')}"
                              data-unit="${unitId}">
                              ${ICONS.plus}<span>В чат</span>
                            </button>
                          `}
                        </div>
                      </div>
                      ${(picked?.sentence || saved?.userSentence)
                        ? `<div class="vocab-own-sentence">${esc(picked?.sentence || saved?.userSentence)}</div>`
                        : (v.example ? `<div class="dim" style="font-size:11.5px; line-height:1.38;">${esc(v.example)}</div>` : '')}
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          `;
        })()}

        <button class="btn-primary w-full" data-action="lesson-step" data-step="2">К прогреву (3 фразы)</button>
      </main>
    `;
  }

  // Step 2: Active Warm-up (3 translations from scratch)
  if (step === 2) {
    const warmups = content.warmups || [];
    const idx = Math.min(prog.warmupIdx || 0, Math.max(0, warmups.length - 1));
    const currentPrompt = warmups[idx] || '';
    const history = prog.warmupHistory || [];
    const doneAll = history.length >= warmups.length && warmups.length > 0;
    const latest = history[idx];

    return `
      ${headerHtml}
      <main class="screen${mainAnimCls}" style="padding-top:16px;">
        <section class="glass card-pad col gap-3">
          <div class="row-between">
            <span class="kicker ice">Шаг 2 · Прогрев</span>
            <span class="muted tabular" style="font-size:11.5px;">${Math.min(idx + 1, warmups.length)} / ${warmups.length}</span>
          </div>

          <div class="glass-inset card-pad-sm" style="font-size:15px; font-weight:500;">
            ${esc(currentPrompt)}
          </div>

          <form id="step3Form" class="col gap-2">
            <textarea
              class="field"
              rows="1"
              enterkeyhint="enter"
              name="answer"
              data-draft-key="step3-${unitId}-${idx}"
              ${state.busy ? 'disabled' : ''}
            >${esc(latest?.answer || '')}</textarea>
            <button type="submit" class="btn-primary w-full" ${state.busy ? 'disabled' : ''}>
              ${state.busy ? 'Проверяю…' : 'Проверить'}
            </button>
          </form>

          ${latest ? `
            <div class="glass-inset card-pad-sm col gap-2 reveal-up">
              <div class="row gap-2">
                <span class="dot ${latest.passed ? 'dot-ok' : 'dot-warn'}"></span>
                <span style="font-size:13.5px; font-weight:500;">${esc(latest.better || '')}</span>
              </div>
              <div class="muted" style="font-size:12.5px;">${esc(latest.feedbackRu || '')}</div>
              ${!latest.passed ? `<button type="button" class="fix-explain-btn" data-action="explain-warmup">Разобрать подробнее →</button>` : ''}
            </div>
            ${idx + 1 < warmups.length ? `
              <button class="btn-primary w-full reveal-up" data-action="warmup-next">Следующая фраза</button>
            ` : `
              <button class="btn-primary w-full reveal-up" data-action="lesson-step" data-step="3">Начать живой диалог</button>
            `}
          ` : ''}
        </section>

        ${!latest && !doneAll ? `
          <button class="btn-secondary w-full" data-action="lesson-step" data-step="3">Сразу к диалогу</button>
        ` : ''}
      </main>
    `;
  }

  // Step 3: Live Dialogue with Goal Bar & Summary (Native Flex Messenger Shell)
  const dlg = content.dialogue;
  const target = dlg.targetCount || 3;
  const goalCount = prog.goalCount || 0;
  const goalPct = Math.min(100, Math.round((goalCount / target) * 100));
  const baseMessages = prog.dialogueMessages && prog.dialogueMessages.length
    ? prog.dialogueMessages
    : [{ id: 'open', role: 'ai', text: dlg.openingLine, ts: Date.now() }];
  const pending = state.pendingChatMsg && state.pendingChatMsg.key === `unit-${unitId}`
    ? state.pendingChatMsg
    : null;
  const messages = pending ? [...baseMessages, pending] : baseMessages;
  const userTurns = baseMessages.filter((m) => m.role === 'user').length;
  const composerCls = `composer-dock${state.askOpen ? ' composer-hidden' : ''}`;
  const layoutAnimCls = opts.screenAnim || '';
  const scrollAnimCls = !opts.screenAnim && opts.stepAnim ? opts.stepAnim : '';
  const goalDone = goalCount >= target;
  const typingAnimCls = opts.typingFresh ? ' msg-new-ai' : '';
  const activeVocab = getActiveChatVocab(unitId);

  return `
    <div class="chat-layout${layoutAnimCls}">
      ${headerHtml}

      <!-- Pinned Goal Tracker (always visible above chat scroll, full text never truncated) -->
      <div class="goal-strip">
        <div class="row-between" style="align-items:flex-start; gap:10px;">
          <div class="goal-strip-text" style="flex:1;">${esc(dlg.goalLabel)}</div>
          <div class="row gap-2" style="flex-shrink:0;">
            <span class="${goalDone ? 'dot dot-ok' : ''}"></span>
            <span class="ice tabular${opts.goalJustHit ? ' goal-pulse' : ''}" style="font-size:12px; font-weight:600;">${Math.min(goalCount, target)} / ${target}</span>
            ${goalDone && !prog.summary ? `
              <button class="btn-primary" style="padding:4px 12px; font-size:11.5px; border-radius:999px;" data-action="finish-unit-dialogue" ${state.busy ? 'disabled' : ''}>Итог</button>
            ` : (!goalDone && userTurns >= 6 && !prog.summary ? `
              <button class="glass-pill badge" style="padding:3px 10px; font-size:11.5px;" data-action="finish-unit-dialogue" ${state.busy ? 'disabled' : ''}>Разбор</button>
            ` : '')}
          </div>
        </div>
        <div class="bar-track slim"><div class="bar-ice" style="width:${goalPct}%;"></div></div>
      </div>

      ${activeVocab.length > 0 ? (() => {
        const expanded = Boolean(state.vocabStripExpanded);
        const peeked = !expanded && state.peekVocabEn
          ? activeVocab.find((v) => v.en === state.peekVocabEn)
          : null;
        return `
          <div class="vocab-strip">
            <div class="vocab-strip-bar">
              <div class="vocab-rail">
                ${activeVocab.map((v) => {
                  const dotCls = v.used ? 'dot-ok' : (v.isReview ? 'dot-warn' : 'dot-ice');
                  const chipCls = v.used ? ' used' : (v.isReview ? ' is-review' : '');
                  const activeCls = peeked && peeked.en === v.en ? ' active' : '';
                  return `
                    <button type="button" class="vocab-chip${chipCls}${activeCls}" data-action="peek-chat-vocab" data-en="${esc(v.en)}" aria-label="${esc(v.en)}">
                      <span class="dot dot-sm ${dotCls}"></span>
                      <span class="vocab-chip-en">${esc(v.en)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              <button type="button" class="btn-icon vocab-strip-toggle" data-action="toggle-vocab-strip" aria-label="Показать переводы">
                <span class="cal-chevron${expanded ? '' : ' collapsed'}" style="display:inline-flex;">${ICONS.chevUp}</span>
              </button>
            </div>
            ${peeked ? (() => {
              const pDot = peeked.used ? 'dot-ok' : (peeked.isReview ? 'dot-warn' : 'dot-ice');
              return `
                <div class="glass-inset vocab-peek-bar reveal-up">
                  <div class="row gap-2 min-w-0" style="flex:1;">
                    <span class="dot dot-sm ${pDot}"></span>
                    ${peeked.isReview ? `<span class="vocab-chip-tag">повтор</span>` : ''}
                    <span class="truncate" style="font-size:12px;">
                      <strong style="color:#fff;">${esc(peeked.en)}</strong>
                      <span class="muted"> — ${esc(peeked.ru)}</span>
                    </span>
                  </div>
                  <button type="button" class="btn-icon" style="width:24px;height:24px;flex-shrink:0;" data-action="speak-text" data-text="${esc(peeked.en)}" aria-label="Озвучить">${ICONS.volume}</button>
                </div>
              `;
            })() : ''}
            ${expanded ? `
              <div class="vocab-grid-expanded reveal-up">
                ${activeVocab.map((v) => {
                  const dotCls = v.used ? 'dot-ok' : (v.isReview ? 'dot-warn' : 'dot-ice');
                  const itemCls = v.used ? ' used' : (v.isReview ? ' is-review' : '');
                  return `
                    <button type="button" class="glass-inset vocab-grid-item${itemCls}" data-action="speak-text" data-text="${esc(v.en)}" aria-label="Озвучить ${esc(v.en)}">
                      <div class="row gap-1 min-w-0">
                        <span class="dot dot-sm ${dotCls}"></span>
                        ${v.isReview ? `<span class="vocab-chip-tag">повтор</span>` : ''}
                        <span class="truncate" style="font-size:12px; font-weight:600; color:#fff;">${esc(v.en)}</span>
                      </div>
                      <div class="muted truncate" style="font-size:11px; padding-left:10px;">${esc(v.ru)}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            ` : ''}
          </div>
        `;
      })() : ''}

      <main id="chatScroll" class="chat-scroll${scrollAnimCls}">
        <!-- Chat Feed -->
        <div id="chatFeed" class="chat-feed">
          ${messages.map((m) => {
            const isNew = newMsgIds.has(m.id);
            if (m.role === 'ai') {
              return `
                <div class="msg-wrap ai${isNew ? ' msg-new-ai' : ''}">
                  <div class="ai-bubble-row">
                    <div class="bubble bubble-ai">${esc(m.text)}</div>
                    <button type="button" class="btn-icon ai-speak-btn" data-action="speak-text" data-text="${esc(m.text)}" aria-label="Озвучить">${ICONS.volume}</button>
                  </div>
                </div>
              `;
            }
            const expanded = Boolean(state.expandedFixes[m.id]);
            return `
              <div class="msg-wrap user${isNew ? ' msg-new-user' : ''}">
                <div class="bubble bubble-user">
                  ${m.isVoice ? `<div class="voice-meta">${ICONS.mic}<span class="tabular">${formatRecTime(m.durationSec || 0)}</span></div>` : ''}
                  <div>${esc(m.text)}</div>
                </div>
                ${renderFixChip(m.id, m.correction, expanded, m.pronunciation)}
              </div>
            `;
          }).join('')}

          ${state.busy ? `
            <div class="msg-wrap ai${typingAnimCls}">
              <div class="bubble bubble-ai"><div class="typing"><span></span><span></span><span></span></div></div>
            </div>
          ` : ''}

          ${prog.summary ? (() => {
            let nextUnitId = null;
            for (let id = Number(unitId) + 1; id <= 115; id++) {
              if (getUnitProgress(id).status !== 'mastered') {
                nextUnitId = id;
                break;
              }
            }
            if (!nextUnitId && Number(unitId) < 115) nextUnitId = Number(unitId) + 1;
            return `
              <section class="glass card-pad col gap-2 reveal-up" style="flex-shrink:0; margin-top:4px;">
                <div class="row-between">
                  <div class="row gap-2">
                    <span class="dot ${prog.status === 'mastered' ? 'dot-ok' : 'dot-warn'}"></span>
                    <span class="title-sm">${prog.status === 'mastered' ? 'Юнит усвоен' : 'Можно повторить позже'}</span>
                  </div>
                  <span class="ice-pill badge">${esc(prog.summary.overallLevel || state.meta.learnerProfile.overallLevel)}</span>
                </div>
                <div class="muted" style="font-size:13px;">${esc(prog.summary.summaryRu)}</div>
                <div class="row gap-2" style="margin-top:4px;">
                  <button class="btn-secondary" style="flex:1;" data-action="reset-unit-dialogue">Ещё раз</button>
                  ${prog.status !== 'mastered'
                    ? `<button class="btn-primary" style="flex:1;" data-action="mark-unit-mastered">Засчитать</button>`
                    : (nextUnitId
                        ? `<button class="btn-primary" style="flex:1;" data-action="open-unit" data-unit="${nextUnitId}">Unit ${nextUnitId} →</button>`
                        : `<button class="btn-primary" style="flex:1;" data-action="nav" data-view="study">К курсу</button>`)}
                </div>
              </section>
            `;
          })() : ''}
        </div>
      </main>

      <!-- Bottom Composer (Docked in Flex Column Above Keyboard) -->
      <div class="${composerCls}">
        ${state.voiceRec?.active ? `
          <div class="composer-box recording">
            <button type="button" class="btn-icon mic-btn" data-action="cancel-voice" aria-label="Отменить запись">${ICONS.close}</button>
            <div class="row gap-2 min-w-0" style="flex:1; padding:0 4px;">
              <span class="rec-dot"></span>
              <span id="voiceRecTimer" class="mono tabular" style="font-size:13.5px; font-weight:600; color:#fff;">${formatRecTime(state.voiceRec.sec || 0)}</span>
              <span class="muted truncate" style="font-size:12.5px;">Говори по-английски…</span>
            </div>
            <button type="button" class="btn-primary send-btn" data-action="send-voice" aria-label="Отправить голосовое">${ICONS.send}</button>
          </div>
        ` : `
          <form id="unitChatForm" class="composer-box">
            <textarea
              id="unitChatInput"
              class="composer-input"
              rows="1"
              enterkeyhint="enter"
              name="message"
              data-draft-key="unit-${unitId}"
              placeholder="Сообщение"
            ></textarea>
            <button type="button" class="btn-icon mic-btn" data-action="start-voice" ${state.busy ? 'disabled' : ''} aria-label="Ответить голосом">${ICONS.mic}</button>
            <button type="submit" class="btn-primary send-btn" ${state.busy ? 'disabled' : ''} aria-label="Отправить">${ICONS.send}</button>
          </form>
        `}
      </div>
    </div>
  `;
}
