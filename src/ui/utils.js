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

export function speakEnglish(text) {
  const clean = String(text || '').trim();
  if (!clean || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'en-US';
    u.rate = 0.94;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const pick = voices.find((v) => /^en[-_]US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
    if (pick) u.voice = pick;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech synthesis restrictions
  }
}

export function renderFixChip(msgId, correction, expanded, savedItem = null) {
  if (!correction) return '';
  const label = correction.errorTag || 'Поправить 1 момент';
  const better = (correction.better || '').trim();
  const saved = typeof savedItem === 'object' ? savedItem : null;
  const practiced = Boolean(saved && (saved.userSentence || (saved.box || 0) >= 1));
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
        ${better ? `
          <div style="margin-top:8px;">
            ${saved ? `
              <button class="ice-pill badge" style="padding:4px 10px; font-size:11px;"
                data-action="practice-vocab"
                data-id="${esc(saved.id)}">
                ${practiced ? `${ICONS.check}<span>В словаре</span>` : `${ICONS.pen}<span>Написать</span>`}
              </button>
            ` : `
              <button class="glass-pill badge" style="padding:4px 10px; font-size:11px;"
                data-action="learn-vocab"
                data-en="${esc(better)}"
                data-ru="${esc(correction.errorTag || 'Исправленная фраза')}"
                data-example="${esc(better)}"
                data-unit="${esc(correction.relatedUnit || '')}">
                ${ICONS.plus}<span>Учить</span>
              </button>
            `}
          </div>
        ` : ''}
      </div>
    ` : ''}
  `;
}
