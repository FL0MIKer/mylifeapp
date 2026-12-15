import { state } from '../state/store.js';
import { getUnitMeta } from '../data/murphyRed.js';

/**
 * Генерирует компактный структурированный отчёт о прогрессе ученика.
 * Пользователь копирует его в Настройках и присылает в чат для обновления пула юнитов на GitHub.
 */
export function buildProgressReport() {
  const p = state.meta.learnerProfile;
  const allProg = Object.values(state.unitProgress || {});

  const mastered = allProg
    .filter((u) => u.status === 'mastered')
    .map((u) => u.unitId)
    .sort((a, b) => a - b);

  const review = allProg
    .filter((u) => u.status === 'review')
    .map((u) => {
      const m = getUnitMeta(u.unitId);
      return `Unit ${u.unitId} (${m?.title || ''})`;
    });

  const inProgress = allProg
    .filter((u) => u.status === 'in_progress')
    .map((u) => `Unit ${u.unitId} (шаг ${Math.max(1, Math.min(3, u.step || 1))}/3)`);

  const topErrors = (p.recurringErrors || []).slice(0, 12).map((e) => {
    const unitHint = e.relatedUnit ? ` [Unit ${e.relatedUnit}]` : '';
    const ex = e.lastExample ? ` | "${e.lastExample}" -> "${e.better}"` : '';
    return `- ${e.tag} (×${e.count})${unitHint}${ex}`;
  });

  const activityDates = Object.entries(state.activity || {});
  const engDaysCount = activityDates.filter(([, v]) => v?.english).length;
  const gymDaysCount = activityDates.filter(([, v]) => v?.gym).length;

  const vocabTotal = (state.vocab || []).length;
  const vocabMastered = (state.vocab || []).filter((v) => (v.box || 0) >= 3).length;

  const lines = [
    '# Отчёт о прогрессе (Красный Мёрфи)',
    `Дата: ${new Date().toISOString().slice(0, 10)}`,
    `Уровень: общий ${p.overallLevel} | грамматика ${p.grammarLevel} | словарь ${p.vocabLevel}`,
    `Активность: дней английского ${engDaysCount} | зал ${gymDaysCount}`,
  `Словарь: ${vocabTotal} слов и фраз (усвоено ${vocabMastered})`,
    `Текущий юнит: Unit ${state.meta.activeUnitId}`,
    `Усвоено (${mastered.length}/115): ${mastered.length ? mastered.join(', ') : 'пока нет'}`,
    `На повтор: ${review.length ? review.join('; ') : 'нет'}`,
    `В процессе: ${inProgress.length ? inProgress.join('; ') : 'нет'}`,
    '',
    'Частые ошибки:',
    topErrors.length ? topErrors.join('\n') : '- пока не накоплены',
    '',
    'Контекст:',
    p.notes || 'БЭН-26-6-2, МИСИС'
  ];

  return lines.join('\n');
}
