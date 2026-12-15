import {
  state,
  todayKey,
  getCurrentWeekType,
  getDaySchedule,
  getUnitProgress,
  SCHEDULE_GROUP
} from '../state/store.js';
import { DAY_NAMES, DAY_SHORT } from '../data/defaultSchedule.js';
import { getUnitMeta } from '../data/murphyRed.js';
import { esc, monthNameRu, toDateKey, parseTimeToMinutes, formatMinutesDelta } from './utils.js';
import { ICONS } from './icons.js';

function renderScheduleCard(now) {
  const todayStr = todayKey(now);
  const todayDow = now.getDay(); // 0=Sun..6=Sat
  const todayWeek = getCurrentWeekType(now);
  const todayPairs = getDaySchedule(todayDow, todayWeek);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Auto-switch to tomorrow 1 hour after today's last pair ends (or after 16:00 on a day off)
  const lastEndMin = todayPairs.length
    ? Math.max(...todayPairs.map((p) => parseTimeToMinutes(p.end)))
    : -1;
  const autoTomorrow = todayPairs.length > 0
    ? nowMin >= lastEndMin + 60
    : nowMin >= 16 * 60;

  const manual = state.scheduleDayDate === todayStr ? state.scheduleDayView : null;
  const isTomorrow = (manual || (autoTomorrow ? 'tomorrow' : 'today')) === 'tomorrow';

  const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowDow = tomorrowDate.getDay();
  const tomorrowWeek = getCurrentWeekType(tomorrowDate);
  const tomorrowPairs = getDaySchedule(tomorrowDow, tomorrowWeek);
  const tomorrowShort = DAY_SHORT[tomorrowDow] || '';

  const pairs = isTomorrow ? tomorrowPairs : todayPairs;

  let activeId = null;
  let activeSub = '';

  if (isTomorrow) {
    if (pairs.length > 0) {
      activeId = pairs[0].id;
      activeSub = `${pairs[0].kind} · первая пара`;
    }
  } else {
    for (const p of pairs) {
      const startMin = parseTimeToMinutes(p.start);
      const endMin = parseTimeToMinutes(p.end);
      if (nowMin >= startMin && nowMin < endMin) {
        activeId = p.id;
        activeSub = `${p.kind} · идёт ещё ${formatMinutesDelta(endMin - nowMin)}`;
        break;
      }
      if (nowMin < startMin) {
        activeId = p.id;
        activeSub = `${p.kind} · через ${formatMinutesDelta(startMin - nowMin)}`;
        break;
      }
    }
  }

  let bodyHtml = '';
  if (pairs.length === 0) {
    bodyHtml = `<div class="muted" style="font-size:13px; padding:4px 2px;">${isTomorrow ? 'Завтра пар нет' : 'Сегодня пар нет'}</div>`;
  } else {
    bodyHtml = `<div class="col gap-2">
      ${pairs.map((p) => {
        const isActive = p.id === activeId;
        const endMin = parseTimeToMinutes(p.end);
        const isPast = !isTomorrow && nowMin >= endMin;
        if (isActive) {
          return `
            <div class="glass-inset pair-active">
              <div class="pair-bar"></div>
              <div class="col min-w-0" style="flex:1; gap:2px;">
                <div class="row-between">
                  <span class="ice tabular" style="font-size:11.5px; font-weight:600;">${esc(p.start)} – ${esc(p.end)}</span>
                  ${p.room ? `<span class="glass-pill badge" style="padding:2px 8px; font-size:10.5px;">${esc(p.room)}</span>` : ''}
                </div>
                <div class="truncate" style="font-size:14px; font-weight:500;">${esc(p.title)}</div>
                <div class="muted" style="font-size:11.5px;">${esc(activeSub)}</div>
              </div>
            </div>
          `;
        }
        return `
          <div class="pair-row" style="${isPast ? 'opacity:0.46;' : ''}">
            <div class="min-w-0" style="flex:1;">
              <div class="truncate" style="font-size:13.5px; font-weight:500;">${esc(p.title)}</div>
              <div class="muted truncate" style="font-size:11.5px;">${esc(p.kind)}${p.room ? ` · ${esc(p.room)}` : ''}</div>
            </div>
            <span class="muted tabular" style="font-size:11.5px; flex-shrink:0;">${esc(p.start)}</span>
          </div>
        `;
      }).join('')}
    </div>`;
  }

  const weekChangedHint = isTomorrow && tomorrowWeek !== todayWeek
    ? `<span class="dim" style="font-size:11px;">${tomorrowWeek === 'upper' ? 'верхняя нед.' : 'нижняя нед.'}</span>`
    : '';

  return `
    <section class="glass card-pad">
      <div class="row-between" style="margin-bottom:10px;">
        <div class="title-sm">Пары · ${esc(SCHEDULE_GROUP)}</div>
        <button class="row gap-1 ice" style="font-size:12px; font-weight:500;" data-action="open-schedule-modal">
          <span>Вся неделя</span>${ICONS.chevRight}
        </button>
      </div>
      <div class="row-between" style="margin-bottom:12px;">
        <div class="row gap-2">
          <button class="${!isTomorrow ? 'ice-pill' : 'glass-pill'} badge" style="padding:4px 11px; font-size:11.5px;" data-action="schedule-day" data-day="today" data-active="${!isTomorrow ? '1' : '0'}">Сегодня</button>
          <button class="${isTomorrow ? 'ice-pill' : 'glass-pill'} badge" style="padding:4px 11px; font-size:11.5px;" data-action="schedule-day" data-day="tomorrow" data-active="${isTomorrow ? '1' : '0'}">Завтра · ${esc(tomorrowShort)}</button>
        </div>
        ${weekChangedHint}
      </div>
      <div class="${state.scheduleDayAnim ? 'tab-fade' : ''}">
        ${bodyHtml}
      </div>
    </section>
  `;
}

function renderMiniCalendar(now) {
  const todayStr = todayKey(now);
  const gymToday = Boolean(state.activity[todayStr]?.gym);

  const viewDate = new Date(now.getFullYear(), now.getMonth() + state.calMonthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow = (viewDate.getDay() + 6) % 7; // 0=Mon..6=Sun

  let cellsHtml = '';

  if (state.calExpanded) {
    for (let i = 0; i < firstDow; i++) {
      cellsHtml += `<div></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(year, month, d);
      const key = toDateKey(cellDate);
      const act = state.activity[key] || {};
      const isToday = key === todayStr;
      const isFuture = key > todayStr;
      const popGym = state.lastGymAnimDate === key ? ' dot-pop' : '';
      cellsHtml += `
        <button class="cal-cell ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}"
          ${isFuture ? 'disabled' : `data-action="toggle-gym-date" data-date="${key}"`}>
          <span class="tabular" style="line-height:1;">${d}</span>
          <span class="cal-dots">
            ${act.english ? '<span class="dot dot-sm dot-ice"></span>' : ''}
            ${act.gym ? `<span class="dot dot-sm dot-ok${popGym}"></span>` : ''}
          </span>
        </button>
      `;
    }
  } else {
    // Current 7-day Monday..Sunday strip
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = mon.getDay() === 0 ? -6 : 1 - mon.getDay();
    mon.setDate(mon.getDate() + diff);
    for (let i = 0; i < 7; i++) {
      const cellDate = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
      const key = toDateKey(cellDate);
      const act = state.activity[key] || {};
      const isToday = key === todayStr;
      const isFuture = key > todayStr;
      const popGym = state.lastGymAnimDate === key ? ' dot-pop' : '';
      cellsHtml += `
        <button class="cal-cell ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}"
          ${isFuture ? 'disabled' : `data-action="toggle-gym-date" data-date="${key}"`}>
          <span class="tabular" style="line-height:1;">${cellDate.getDate()}</span>
          <span class="cal-dots">
            ${act.english ? '<span class="dot dot-sm dot-ice"></span>' : ''}
            ${act.gym ? `<span class="dot dot-sm dot-ok${popGym}"></span>` : ''}
          </span>
        </button>
      `;
    }
  }

  const calAnimCls = state.calAnimDir === 'prev'
    ? ' cal-anim-prev'
    : state.calAnimDir === 'next'
      ? ' cal-anim-next'
      : state.calAnimDir === 'toggle'
        ? ' cal-anim-toggle'
        : '';
  const todayPopCls = state.lastGymAnimDate === todayStr ? ' dot-pop' : '';

  return `
    <section class="glass card-pad">
      <div class="row-between" style="margin-bottom:12px; gap:6px;">
        <div class="row gap-2 min-w-0" style="flex-wrap:nowrap;">
          <button class="row gap-1 title-sm" style="white-space:nowrap;" data-action="toggle-cal-expand">
            <span>${esc(monthNameRu(month))}</span>
            <span class="muted cal-chevron${state.calExpanded ? '' : ' collapsed'}" style="display:inline-flex;">${ICONS.chevUp}</span>
          </button>
          ${state.calExpanded ? `
            <div class="row gap-1" style="flex-shrink:0;">
              <button class="btn-icon" style="width:24px;height:24px;" data-action="cal-prev" aria-label="Предыдущий месяц">${ICONS.chevLeft}</button>
              <button class="btn-icon" style="width:24px;height:24px;${state.calMonthOffset >= 0 ? 'opacity:0.35;' : ''}" data-action="cal-next" aria-label="Следующий месяц" ${state.calMonthOffset >= 0 ? 'disabled' : ''}>${ICONS.chevRight}</button>
            </div>
          ` : ''}
          <div class="row gap-2 muted" style="font-size:10.5px; margin-left:2px; white-space:nowrap;">
            <span class="row gap-1"><span class="dot dot-sm dot-ice"></span>Англ</span>
            <span class="row gap-1"><span class="dot dot-sm dot-ok"></span>Зал</span>
          </div>
        </div>

        <button class="${gymToday ? 'ice-pill' : 'glass-pill'} badge" style="padding:6px 12px; font-size:12px; white-space:nowrap; flex-shrink:0;" data-action="toggle-gym-date" data-date="${todayStr}">
          ${gymToday ? `<span class="dot dot-ok${todayPopCls}"></span>Зал` : '+ Зал'}
        </button>
      </div>

      <div class="cal-grid" style="margin-bottom:4px;">
        ${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => `<div class="cal-head">${d}</div>`).join('')}
      </div>
      <div class="cal-grid${calAnimCls}">
        ${cellsHtml}
      </div>
    </section>
  `;
}

export function renderScheduleModal(opts = {}) {
  if (!state.scheduleModalOpen) return '';
  const currentWeek = getCurrentWeekType();
  const viewingWeek = state.scheduleModalWeek || currentWeek;
  const editing = state.scheduleEditItem;
  const animCls = opts.skipScheduleAnim ? ' no-anim' : '';
  const segTo = viewingWeek === 'lower' ? 1 : 0;
  const segFrom = typeof opts.prevWeekSeg === 'number' ? opts.prevWeekSeg : segTo;
  const weekChangedCls = opts.weekChanged ? ' tab-fade' : '';

  if (editing) {
    return `
      <div class="sheet-backdrop${animCls}" data-action="close-schedule-modal">
        <div class="glass-sheet${animCls}">
          <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
          <div class="reveal-up">
            <div class="row-between" style="margin-bottom:14px;">
              <div class="title-md">${editing.id ? 'Изменить пару' : 'Новая пара'}</div>
              <button type="button" class="muted" style="font-size:13px;" data-action="cancel-edit-pair">Назад</button>
            </div>

            <form id="pairForm" class="col gap-3">
              <input type="hidden" name="pairId" value="${esc(editing.id || '')}" />
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <select class="field" name="day">
                  ${[1, 2, 3, 4, 5, 6].map((d) => `<option value="${d}" ${Number(editing.day) === d ? 'selected' : ''}>${DAY_NAMES[d]}</option>`).join('')}
                </select>
                <select class="field" name="week">
                  <option value="both" ${editing.week === 'both' ? 'selected' : ''}>Обе недели</option>
                  <option value="upper" ${editing.week === 'upper' ? 'selected' : ''}>Верхняя</option>
                  <option value="lower" ${editing.week === 'lower' ? 'selected' : ''}>Нижняя</option>
                </select>
              </div>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <input class="field tabular" name="start" type="time" value="${esc(editing.start || '09:00')}" required />
                <input class="field tabular" name="end" type="time" value="${esc(editing.end || '10:35')}" required />
              </div>

              <input class="field" name="title" placeholder="Предмет" value="${esc(editing.title || '')}" required />

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <select class="field" name="kind">
                  ${['Лекция', 'Практика', 'Лабораторная'].map((k) => `<option value="${k}" ${editing.kind === k ? 'selected' : ''}>${k}</option>`).join('')}
                </select>
                <input class="field" name="room" placeholder="Аудитория" value="${esc(editing.room || '')}" />
              </div>

              <div class="row gap-2" style="margin-top:4px;">
                ${editing.id ? `<button type="button" class="btn-secondary" style="color:var(--dot-err);" data-action="delete-pair" data-id="${esc(editing.id)}">Удалить</button>` : ''}
                <button type="submit" class="btn-primary" style="flex:1;">Сохранить</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="sheet-backdrop${animCls}" data-action="close-schedule-modal">
      <div class="glass-sheet${animCls}">
        <div class="sheet-grab" aria-hidden="true"><div class="sheet-handle"></div></div>
        <div class="row-between" style="margin-bottom:12px;">
          <div>
            <div class="title-md">Расписание · ${esc(SCHEDULE_GROUP)}</div>
          </div>
          <button class="ice-pill badge" style="padding:6px 12px;" data-action="add-pair">+ Пара</button>
        </div>

        <div class="seg-wrap" style="margin-bottom:10px;">
          <div class="seg-indicator" style="--seg-idx:${segFrom};" data-seg-to="${segTo}"></div>
          <button class="seg-btn ${viewingWeek === 'upper' ? 'active' : ''}" data-action="view-week" data-week="upper">Верхняя${currentWeek === 'upper' ? ' · сейчас' : ''}</button>
          <button class="seg-btn ${viewingWeek === 'lower' ? 'active' : ''}" data-action="view-week" data-week="lower">Нижняя${currentWeek === 'lower' ? ' · сейчас' : ''}</button>
        </div>

        <div class="row-between" style="margin-bottom:14px;">
          <button class="muted" style="font-size:12px;" data-action="toggle-current-week">Переключить текущую неделю</button>
          <button class="muted" style="font-size:12px;" data-action="reset-schedule">Сброс БЭН-26-6-2</button>
        </div>

        <div class="col gap-3${weekChangedCls}">
          ${[1, 2, 3, 4, 5, 6].map((dayNum) => {
            const list = getDaySchedule(dayNum, viewingWeek);
            return `
              <div class="glass-inset card-pad-sm">
                <div class="row-between" style="margin-bottom:${list.length ? '8px' : '0'};">
                  <span style="font-size:12.5px; font-weight:600;">${DAY_NAMES[dayNum]}</span>
                  <span class="dim" style="font-size:11px;">${list.length ? `${list.length}` : 'выходной'}</span>
                </div>
                ${list.map((p) => `
                  <button class="pair-row w-full" style="text-align:left;" data-action="edit-pair" data-id="${esc(p.id)}">
                    <div class="min-w-0" style="flex:1;">
                      <div class="truncate" style="font-size:13px; font-weight:500;">${esc(p.title)}</div>
                      <div class="muted truncate" style="font-size:11px;">${esc(p.kind)}${p.room ? ` · ${esc(p.room)}` : ''}${p.week !== 'both' ? ` · ${p.week === 'upper' ? 'верх.' : 'нижн.'}` : ''}</div>
                    </div>
                    <span class="muted tabular" style="font-size:11.5px; flex-shrink:0;">${esc(p.start)}</span>
                  </button>
                `).join('')}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderDayView(opts = {}) {
  const now = new Date();
  const weekType = getCurrentWeekType(now);
  const weekLabel = weekType === 'upper' ? 'Верхняя неделя' : 'Нижняя неделя';
  const dayLabel = DAY_NAMES[now.getDay()];

  const unitId = state.meta.activeUnitId || 15;
  const unitMeta = getUnitMeta(unitId) || { id: 15, title: 'I have done' };
  const prog = getUnitProgress(unitId);
  const step = Math.max(1, Math.min(3, prog.step || 1));
  const pct = Math.min(100, Math.round((step / 3) * 100));
  const screenCls = `screen${opts.screenAnim || ''}${opts.animCards ? ' anim-cards' : ''}`;

  return `
    <main class="${screenCls}">
      <header class="screen-header">
        <div>
          <div class="kicker">${esc(dayLabel)} · ${esc(weekLabel)}</div>
          <h1 class="title-lg">Сегодня</h1>
        </div>
        <div class="row gap-2">
          <button class="ice-pill badge" data-action="nav" data-view="progress">${esc(state.meta.learnerProfile.overallLevel)}</button>
          <button class="btn-icon" data-action="nav" data-view="settings" aria-label="Настройки">${ICONS.settings}</button>
        </div>
      </header>

      <!-- Active Murphy Unit -->
      <section class="glass card-pad">
        <div class="row-between" style="margin-bottom:8px;">
          <span class="glass-pill badge">Красный Мёрфи · Unit ${unitMeta.id}</span>
          <span class="muted tabular" style="font-size:11.5px;">${step} / 3</span>
        </div>
        <div class="title-md">${esc(unitMeta.title)}</div>
        <div class="bar-track" style="margin:12px 0 14px;">
          <div class="bar-ice${opts.animCards ? ' bar-grow' : ''}" style="width:${pct}%;"></div>
        </div>
        <button class="btn-primary w-full" data-action="open-unit" data-unit="${unitMeta.id}">
          ${prog.status === 'new' ? 'Начать урок' : 'Продолжить урок'}
        </button>
      </section>

      ${renderScheduleCard(now)}
      ${renderMiniCalendar(now)}
    </main>
    ${renderScheduleModal(opts)}
  `;
}
