// Crisp SF-Symbols-inspired inline SVG icons (zero Unicode glyph jitter across Android fonts)
const ATTRS = 'fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const ICONS = {
  back: `<svg width="18" height="18" viewBox="0 0 24 24" ${ATTRS}><path d="M15 18l-6-6 6-6"/></svg>`,
  send: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>`,
  settings: `<svg width="17" height="17" viewBox="0 0 24 24" ${ATTRS}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  day: `<svg width="16" height="16" viewBox="0 0 24 24" ${ATTRS}><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  study: `<svg width="16" height="16" viewBox="0 0 24 24" ${ATTRS}><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v18H4.5A2.5 2.5 0 0 1 2 18.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v18h6.5a2.5 2.5 0 0 0 2.5-2.5z"/></svg>`,
  progress: `<svg width="16" height="16" viewBox="0 0 24 24" ${ATTRS}><path d="M4 20V14"/><path d="M12 20V9"/><path d="M20 20V4"/></svg>`,
  chevRight: `<svg width="14" height="14" viewBox="0 0 24 24" ${ATTRS}><path d="M9 18l6-6-6-6"/></svg>`,
  chevLeft: `<svg width="14" height="14" viewBox="0 0 24 24" ${ATTRS}><path d="M15 18l-6-6 6-6"/></svg>`,
  chevUp: `<svg width="13" height="13" viewBox="0 0 24 24" ${ATTRS}><path d="M18 15l-6-6-6 6"/></svg>`,
  plus: `<svg width="14" height="14" viewBox="0 0 24 24" ${ATTRS}><path d="M12 5v14M5 12h14"/></svg>`,
  close: `<svg width="14" height="14" viewBox="0 0 24 24" ${ATTRS}><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  arrowUp: `<svg width="13" height="13" viewBox="0 0 24 24" ${ATTRS}><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
  check: `<svg width="13" height="13" viewBox="0 0 24 24" ${ATTRS}><path d="M20 6L9 17l-5-5"/></svg>`,
  refresh: `<svg width="15" height="15" viewBox="0 0 24 24" ${ATTRS}><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>`,
  volume: `<svg width="14" height="14" viewBox="0 0 24 24" ${ATTRS}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  mic: `<svg width="15" height="15" viewBox="0 0 24 24" ${ATTRS}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
  pen: `<svg width="13" height="13" viewBox="0 0 24 24" ${ATTRS}><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`
};
