import { ICONS } from './icons.js';

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatSimpleMd(str) {
  return esc(str)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(«])\*([^*\n]+)\*(?=$|[\s.,!?;:)»])/g, '$1<em>$2</em>')
    .replace(/`([^`\n]+)`/g, '<code class="mono">$1</code>');
}

export function headerAskBtnHtml() {
  return `<button class="ask-orb ask-orb-header" data-action="open-ask" aria-label="Задать вопрос">?</button>`;
}

const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

export function monthNameRu(monthIdx) {
  return MONTHS_RU[monthIdx] || '';
}

export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseTimeToMinutes(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatMinutesDelta(mins) {
  if (mins <= 0) return 'сейчас';
  if (mins < 60) return `${mins} мин`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

export function formatRelativeDate(ts) {
  if (!ts) return '';
  const diffDays = Math.floor((Date.now() - ts) / 86400000);
  if (diffDays <= 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  return `${diffDays} дн. назад`;
}

export { speakEnglish, stopSpeaking } from '../services/tts.js';

export function formatRecTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec || 0)));
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, '0');
  return `${m}:${rem}`;
}

export function renderFixChip(msgId, correction, expanded, pronunciation = null) {
  const hasPron = Boolean(pronunciation && (pronunciation.word || pronunciation.tipRu));
  if (!correction && !hasPron) return '';

  const pronWord = (pronunciation?.word || '').trim();
  const pronTip = (pronunciation?.tipRu || '').trim();
  const pronBlockHtml = hasPron ? `
    <div class="fix-pron-box">
      <div class="row-between" style="gap:8px;">
        <div class="row gap-2 min-w-0">
          <span class="dot dot-ice"></span>
          <span style="font-size:12px; font-weight:600; color:var(--ice);">Произношение${pronWord ? ` · ${esc(pronWord)}` : ''}</span>
        </div>
        ${pronWord ? `<button type="button" class="btn-icon" style="width:24px;height:24px;flex-shrink:0;" data-action="speak-text" data-text="${esc(pronWord)}" aria-label="Озвучить">${ICONS.volume}</button>` : ''}
      </div>
      ${pronTip ? `<div class="muted" style="margin-top:3px; font-size:12px;">${esc(pronTip)}</div>` : ''}
    </div>
  ` : '';

  if (!correction && hasPron) {
    return `
      <button class="fix-toggle" data-action="toggle-fix" data-id="${esc(msgId)}">
        <span class="dot dot-ice"></span>
        <span>Произношение${pronWord ? ` · ${esc(pronWord)}` : ''}</span>
        <span class="cal-chevron${expanded ? '' : ' collapsed'}" style="display:inline-flex;">${ICONS.chevUp}</span>
      </button>
      ${expanded ? `<div class="glass fix-card fix-card-anim">${pronBlockHtml}</div>` : ''}
    `;
  }

  const label = correction.errorTag || 'Поправить 1 момент';
  const better = (correction.better || '').trim();
  return `
    <button class="fix-toggle" data-action="toggle-fix" data-id="${esc(msgId)}">
      <span class="dot dot-warn"></span>
      <span>${esc(label)}</span>
      <span class="cal-chevron${expanded ? '' : ' collapsed'}" style="display:inline-flex;">${ICONS.chevUp}</span>
    </button>
    ${expanded ? `
      <div class="glass fix-card fix-card-anim">
        ${correction.original ? `<div class="muted strike" style="font-size:12px;">${esc(correction.original)}</div>` : ''}
        <div class="row-between" style="margin-top:2px; gap:8px;">
          <div style="font-weight:500; color:#fff;">${esc(better)}</div>
          ${better ? `<button class="btn-icon" style="width:26px;height:26px;flex-shrink:0;" data-action="speak-text" data-text="${esc(better)}" aria-label="Озвучить">${ICONS.volume}</button>` : ''}
        </div>
        ${correction.explanationRu ? `<div class="muted" style="margin-top:4px; font-size:12px;">${esc(correction.explanationRu)}</div>` : ''}
        ${pronBlockHtml}
        <button type="button" class="fix-explain-btn" data-action="explain-fix" data-msg-id="${esc(msgId)}">Разобрать подробнее →</button>
      </div>
    ` : ''}
  `;
}
