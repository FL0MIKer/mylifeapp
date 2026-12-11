import { state } from '../state/store.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { esc } from './utils.js';
import { ICONS } from './icons.js';

function levelToPercent(lvl) {
  const s = String(lvl || 'A2').toUpperCase();
  if (s.startsWith('B2')) return 92;
  if (s.startsWith('B1+')) return 82;
  if (s.startsWith('B1−') || s.startsWith('B1-')) return 68;
  if (s.startsWith('B1')) return 74;
  if (s.startsWith('A2+')) return 60;
  if (s.startsWith('A2−') || s.startsWith('A2-')) return 44;
  if (s.startsWith('A2')) return 52;
  if (s.startsWith('A1+')) return 34;
  return 24;
}

export function renderProgressView(opts = {}) {
  const p = state.meta.learnerProfile;
  const allProg = Object.values(state.unitProgress || {});
  const mastered = allProg.filter((u) => u.status === 'mastered').sort((a, b) => a.unitId - b.unitId);
  const errors = (p.recurringErrors || []).slice(0, 8);
  const coursePct = Math.max(2, Math.round((mastered.length / 115) * 100));
  const screenCls = `screen${opts.screenAnim || ''}${opts.animCards ? ' anim-cards' : ''}`;
  const barAnim = opts.animCards ? ' bar-grow' : '';

  return `
    <main class="${screenCls}">
      <header class="screen-header">
        <div>
          <div class="kicker">Профиль</div>
          <h1 class="title-lg">Прогресс</h1>
        </div>
        <button class="btn-icon" data-action="nav" data-view="settings" aria-label="Настройки">${ICONS.settings}</button>
      </header>

      <!-- Level Overview -->
      <section class="glass card-pad col gap-3">
        <div class="row-between">
          <div class="title-sm">Оценка по речи</div>
          <span class="ice-pill badge">${esc(p.overallLevel)}</span>
        </div>

        <div class="col gap-3" style="font-size:12.5px;">
          <div class="col gap-1">
            <div class="row-between">
              <span class="muted">Словарь</span>
              <span style="font-weight:500;">${esc(p.vocabLevel)}</span>
            </div>
            <div class="bar-track"><div class="bar-silver${barAnim}" style="width:${levelToPercent(p.vocabLevel)}%;"></div></div>
          </div>

          <div class="col gap-1">
            <div class="row-between">
              <span class="muted">Грамматика</span>
              <span class="ice" style="font-weight:500;">${esc(p.grammarLevel)}</span>
            </div>
            <div class="bar-track"><div class="bar-ice${barAnim}" style="width:${levelToPercent(p.grammarLevel)}%;"></div></div>
          </div>

          <div class="col gap-1">
            <div class="row-between">
              <span class="muted">Красный Мёрфи</span>
              <span class="tabular" style="font-weight:500;">${mastered.length} / 115</span>
            </div>
            <div class="bar-track"><div class="bar-ice${barAnim}" style="width:${coursePct}%;"></div></div>
          </div>
        </div>
      </section>

      <!-- Recurring Gaps + Active Drill -->
      <section class="glass card-pad col gap-3">
        <div class="row-between">
          <div class="title-sm">Частые пробелы</div>
          <span class="muted tabular" style="font-size:11.5px;">${errors.length}</span>
        </div>

        ${errors.length > 0 ? `
          <div class="col gap-2">
            ${errors.map((e) => `
              <div class="glass-inset card-pad-sm row-between">
                <div class="row gap-2 min-w-0" style="flex:1;">
                  <span class="dot dot-warn"></span>
                  <div class="col min-w-0">
                    <span class="truncate" style="font-size:13px;">${esc(e.tag)}</span>
                    ${e.better ? `<span class="muted truncate" style="font-size:11px;">${esc(e.better)}</span>` : ''}
                  </div>
                </div>
                <div class="row gap-2" style="flex-shrink:0;">
                  <span class="muted tabular" style="font-size:11px;">×${e.count || 1}</span>
                  <button class="btn-icon" style="width:26px;height:26px;" data-action="dismiss-error" data-tag="${esc(e.tag)}" aria-label="Снять пробел" title="Уже разобрался">${ICONS.check}</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="muted" style="font-size:13px;">Пока пусто — появятся после диагностики или диалогов</div>
        `}

        <div class="row gap-2">
          <button class="btn-primary" style="flex:1;" data-action="start-drill" ${errors.length === 0 ? 'disabled' : ''}>
            Отработать пробелы · 5 мин
          </button>
          <button class="btn-secondary" data-action="start-diagnostic">${state.diagnosticSession && !state.diagnosticSession.result && (state.diagnosticSession.answers?.length || 0) > 0 ? `Тест (${state.diagnosticSession.answers.length}/10)` : 'Диагностика'}</button>
        </div>
      </section>

      <!-- Mastered Topics -->
      <section class="glass card-pad col gap-2">
        <div class="row-between" style="margin-bottom:4px;">
          <div class="title-sm">Закрытые темы</div>
          <span class="muted tabular" style="font-size:11.5px;">${mastered.length}</span>
        </div>
        ${mastered.length > 0 ? mastered.map((u) => {
          const meta = getUnitMeta(u.unitId);
          return `
            <button class="glass-inset card-pad-sm row-between w-full" data-action="open-unit" data-unit="${u.unitId}">
              <span class="truncate" style="font-size:13px;">Unit ${u.unitId} · ${esc(meta?.title || '')}</span>
              <span class="dot dot-ok"></span>
            </button>
          `;
        }).join('') : `<div class="muted" style="font-size:13px;">Пройденные юниты появятся здесь</div>`}
      </section>
    </main>
  `;
}
