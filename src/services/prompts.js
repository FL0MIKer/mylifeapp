import { callGemini } from './gemini.js';
import { state } from '../state/store.js';

function profileContext() {
  const p = state.meta.learnerProfile;
  const allProg = Object.values(state.unitProgress || {});
  const mastered = allProg
    .filter((u) => u.status === 'mastered')
    .map((u) => u.unitId)
    .sort((a, b) => a - b);
  const review = allProg
    .filter((u) => u.status === 'review')
    .map((u) => u.unitId)
    .sort((a, b) => a - b)
    .slice(0, 12);

  const errs = (p.recurringErrors || [])
    .slice(0, 10)
    .map((e) => `- ${e.tag} (×${e.count})${e.lastExample ? `: "${e.lastExample}" -> "${e.better}"` : ''}`)
    .join('\n');

  // Recent summaries across lessons & free chats so every AI screen shares one continuous memory
  const recentSummaries = [
    ...allProg
      .filter((u) => u.summary?.summaryRu)
      .map((u) => ({ ts: u.updatedAt || 0, text: `Unit ${u.unitId}: ${u.summary.summaryRu}` })),
    ...Object.values(state.freeChats || {})
      .filter((c) => c.lastSummary?.summaryRu)
      .map((c) => ({ ts: c.updatedAt || 0, text: `Чат "${c.title}": ${c.lastSummary.summaryRu}` }))
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 3)
    .map((x) => `- ${x.text}`)
    .join('\n');

  return [
    'ЕДИНЫЙ ПРОФИЛЬ И ПАМЯТЬ УЧЕНИКА:',
    '- Имя/контекст: Миша, 18 лет, студент 1-го курса технического вуза (МИСИС), ходит в зал, общительный.',
    `- Текущий уровень: общий ${p.overallLevel}, грамматика ${p.grammarLevel}, словарь ${p.vocabLevel}.`,
    `- Прогресс по Красному Мёрфи: усвоено [${mastered.join(', ') || 'пока нет'}]; на повторе [${review.join(', ') || 'нет'}].`,
    '- Главная цель: системное закрытие реальных пробелов в грамматике (Красный Мёрфи) и выход в естественную живую речь. БЕЗ геймификации, БЕЗ мемов, БЕЗ наигранного кринжа и похвал ради похвал.',
    errs ? `- Реальные частые ошибки ученика (учитывай и мягко отрабатывай):\n${errs}` : '- Частые ошибки пока собираются.',
    recentSummaries ? `- Недавние итоги занятий:\n${recentSummaries}` : ''
  ].filter(Boolean).join('\n');
}

const CEFR_RULE = 'СТРОГО краткий код CEFR (2–3 символа: A1, A1+, A2-, A2, A2+, B1-, B1, B1+, B2) — НИКОГДА не пиши туда предложение!';

// Шаг 1: проверка попытки до изучения правила
export async function evaluateStep1Check(unitMeta, unitContent, userAnswer) {
  const systemInstruction = `Ты строгий, но доброжелательный и лаконичный преподаватель английского.
${profileContext()}
Задача: оценить одну пробную фразу ученика ДО разбора правила Unit ${unitMeta.id} (${unitMeta.title}).
Верни строго JSON:
{
  "correct": true/false,
  "better": "естественный английский вариант",
  "feedbackRu": "1–2 коротких предложения на русском: что точно получилось или почему здесь нужно правило этого юнита (без воды)"
}`;

  const prompt = `Русская фраза: "${unitContent.checkPromptRu}"
Тема юнита: Unit ${unitMeta.id} — ${unitMeta.title} (${unitMeta.ru})
Ответ ученика: "${userAnswer}"`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    jsonMode: true,
    temperature: 0.3
  });
  return res.json;
}

// Шаг 3: проверка фразы в активном прогреве (перевод с нуля)
export async function evaluateWarmupAnswer(unitMeta, russianPrompt, userAnswer) {
  const systemInstruction = `Ты преподаватель английского. Оцени перевод ученика на теме Unit ${unitMeta.id} (${unitMeta.title}).
${profileContext()}
Не придирайся к мелким опечаткам или синонимам, если грамматика и смысл естественные.
Верни строго JSON:
{
  "passed": true/false,
  "better": "естественный вариант на английском",
  "feedbackRu": "коротко на русском (1–2 предложения)",
  "correction": null или {
    "original": "ошибочный фрагмент",
    "better": "как правильно",
    "explanationRu": "почему (1 предложение)",
    "errorTag": "краткое название системной ошибки СТРОГО НА РУССКОМ",
    "relatedUnit": ${unitMeta.id}
  }
}`;

  const prompt = `Перевести: "${russianPrompt}"
Ответ ученика: "${userAnswer}"`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    jsonMode: true,
    temperature: 0.25
  });
  return res.json;
}

// Шаг 4: один ход живого диалога в юните (ответ + оценка цели + сбалансированная правка за 1 запрос)
export async function runUnitDialogueTurn(unitMeta, unitContent, history, userMessage) {
  const systemInstruction = `Ты реальный, адекватный англоязычный собеседник (ровесник / однокурсник / знакомый).
НИКАКОГО кринжа, мемов, натянутого сленга или фраз учителя вроде "Great job!" внутри самого ответа reply.
${profileContext()}

КОНТЕКСТ УРОКА:
- Тема: Unit ${unitMeta.id} — ${unitMeta.title} (${unitContent.dialogue.grammarFocus})
- Сценарий: ${unitContent.dialogue.scenario}
- Твоя задача в диалоге: естественно продолжать разговор на английском (1–3 предложения, уровень чуть выше текущего уровня ученика) и мягко задавать вопросы так, чтобы ученику было естественно применить целевую грамматику (${unitMeta.title}).

ПРАВИЛА ПРАВКИ (СБАЛАНСИРОВАННЫЙ РЕЖИМ):
- Игнорируй мелкие опечатки (typo) и пунктуацию.
- Поле correction заполняй ТОЛЬКО если есть значимая грамматическая ошибка (особенно по теме юнита или системным пробелам ученика) или явная калька с русского. Если фраза звучит нормально и понятно — correction: null.
- goalHit = true, если в этом сообщении ученик сам корректно применил грамматику юнита ${unitMeta.id}.

Верни строго JSON:
{
  "reply": "Естественный ответ собеседника на английском (1–3 предложения)",
  "goalHit": true/false,
  "correction": null или {
    "original": "ошибочный фрагмент ученика",
    "better": "как сказать естественно",
    "explanationRu": "чёткое объяснение по-русски (1–2 предложения)",
    "errorTag": "короткий тег ошибки на русском",
    "relatedUnit": номер юнита Красного Мёрфи (1–115) или ${unitMeta.id}
  },
  "learnerSignal": {
    "grammarLevel": "например A1+ / A2- / A2 / A2+ / B1-",
    "vocabLevel": "например A2 / B1- / B1"
  }
}`;

  const contents = [
    ...history.slice(-12).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    })),
    { role: 'user', parts: [{ text: userMessage }] }
  ];

  const res = await callGemini({
    systemInstruction,
    contents,
    jsonMode: true,
    temperature: 0.7
  });
  return res.json;
}

// Итог диалога юнита
export async function summarizeUnitDialogue(unitMeta, history) {
  const systemInstruction = `Ты преподаватель английского. Подведи краткий честный итог диалога ученика по Unit ${unitMeta.id} (${unitMeta.title}).
${profileContext()}
Без воды и наигранных похвал.
Верни строго JSON:
{
  "verdict": "mastered" или "review",
  "summaryRu": "2–3 коротких предложения по делу: как применил правило и что подтянуть",
  "grammarLevel": "${CEFR_RULE}",
  "vocabLevel": "${CEFR_RULE}",
  "overallLevel": "${CEFR_RULE}"
}`;

  const transcript = history
    .map((m) => `${m.role === 'user' ? 'Ученик' : 'Собеседник'}: ${m.text}`)
    .join('\n');

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: transcript }] }],
    jsonMode: true,
    temperature: 0.3
  });
  return res.json;
}

// Свободный диалог (ветка мессенджера)
export async function runFreeChatTurn(chat, userMessage) {
  const systemInstruction = `Ты реальный, адекватный англоязычный собеседник. Общайся естественно, живо и по-взрослому, без кринжа, мемов и тона робота-учителя.
${profileContext()}

Тема ветки: ${chat.title} (${chat.topic}).
Адаптируй сложность своего английского под уровень ученика (чуть выше, чтобы он рос) и ненавязчиво подводи разговор к ситуациям, где нужно использовать его слабые грамматические темы из профиля.

СБАЛАНСИРОВАННАЯ ПРАВКА:
- Мелкие опечатки игнорируй.
- Заполняй correction только при значимой ошибке в грамматике, артиклях, предлогах или неестественной кальке.

Верни строго JSON:
{
  "reply": "Естественный ответ на английском (1–3 предложения)",
  "correction": null или {
    "original": "фрагмент с ошибкой",
    "better": "как сказать естественно",
    "explanationRu": "коротко по-русски (1–2 предложения)",
    "errorTag": "краткий тег системной ошибки на русском",
    "relatedUnit": номер юнита Красного Мёрфи (1–115) или null
  },
  "learnerSignal": {
    "grammarLevel": "например A2-",
    "vocabLevel": "например B1-"
  }
}`;

  const contents = [
    ...chat.messages.slice(-16).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    })),
    { role: 'user', parts: [{ text: userMessage }] }
  ];

  const res = await callGemini({
    systemInstruction,
    contents,
    jsonMode: true,
    temperature: 0.75
  });
  return res.json;
}

// Разбор ветки свободного чата
export async function summarizeFreeChat(chat) {
  const systemInstruction = `Ты преподаватель английского. Сделай короткий честный разбор переписки ученика на русском.
${profileContext()}
Верни строго JSON:
{
  "summaryRu": "2–3 предложения по сути: сильные стороны и главные пробелы",
  "grammarLevel": "${CEFR_RULE}",
  "vocabLevel": "${CEFR_RULE}",
  "overallLevel": "${CEFR_RULE}",
  "topErrors": [
    {
      "original": "фрагмент ученика",
      "better": "исправленный вариант",
      "explanationRu": "коротко почему",
      "errorTag": "краткий тег ошибки СТРОГО НА РУССКОМ",
      "relatedUnit": 15
    }
  ]
}`;

  const transcript = chat.messages
    .slice(-24)
    .map((m) => `${m.role === 'user' ? 'Ученик' : 'Собеседник'}: ${m.text}`)
    .join('\n');

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: transcript }] }],
    jsonMode: true,
    temperature: 0.3
  });
  return res.json;
}

// Контекстная стеклянная кнопка "?" (шторка быстрого вопроса)
export async function askQuickQuestion(question, contextInfo, history = []) {
  const systemInstruction = `Ты лаконичный, умный личный репетитор по английскому языку.
${profileContext()}
Отвечай на русском максимально кратко, ясно и практично (2–5 предложений максимум, с 1–2 живыми примерами на английском). Без вступлений и лишней вежливости. Учитывай профиль и частые ошибки ученика, если это помогает объяснить точнее.
Текущий экран: ${contextInfo}`;

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    })),
    { role: 'user', parts: [{ text: question }] }
  ];

  const res = await callGemini({
    systemInstruction,
    contents,
    jsonMode: false,
    temperature: 0.45
  });
  return res.text;
}

// Генерация недостающего юнита из 115 тем Красного Мёрфи на лету (кэшируется в IndexedDB)
export async function generateUnitOnDemand(unitMeta) {
  const systemInstruction = `Ты методист английского языка. Создай компактный, качественный урок по теме Unit ${unitMeta.id} Красного Мёрфи (${unitMeta.title} — ${unitMeta.ru}) с учётом профиля и реальных ошибок ученика.
${profileContext()}
Без копирования текстов учебника — только оригинальные современные жизненные примеры (учёба, город, спорт, общение). Без воды и без кринжа.
Верни строго JSON:
{
  "checkPromptRu": "1 естественная русская фраза для проверки до правила",
  "essence": "суть правила в 1–2 чётких предложениях на русском",
  "formula": "краткая формула/схема",
  "contrast": {
    "bad": "типичная калька с русского на английском",
    "good": "как говорят естественно",
    "why": "1 предложение почему"
  },
  "points": ["короткий нюанс 1", "короткий нюанс 2"],
  "warmups": ["русская фраза 1", "русская фраза 2", "русская фраза 3"],
  "dialogue": {
    "scenario": "реалистичная бытовая или учебная ситуация (1 предложение)",
    "openingLine": "естественная первая реплика собеседника на английском",
    "goalLabel": "краткая цель урока на русском",
    "grammarFocus": "grammar focus description in English",
    "targetCount": 3
  }
}`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: `Сгенерируй Unit ${unitMeta.id}: ${unitMeta.title} (${unitMeta.ru})` }] }],
    jsonMode: true,
    temperature: 0.45
  });
  return res.json;
}

// 10 фраз входной диагностики по ключевым блокам Красного Мёрфи
export const DIAGNOSTIC_PROMPTS = [
  { id: 1, unit: 5, topic: 'Present Simple (3-е лицо)', ru: 'Мой друг обычно не пьёт кофе утром.' },
  { id: 2, unit: 8, topic: 'Present Simple vs Continuous', ru: 'Обычно я езжу на метро, но сегодня иду пешком.' },
  { id: 3, unit: 11, topic: 'Past Simple', ru: 'Вчера я не успел пойти в зал, потому что было много пар.' },
  { id: 4, unit: 15, topic: 'Present Perfect', ru: 'Я потерял пропуск в универ и не могу войти.' },
  { id: 5, unit: 16, topic: 'Just / already / yet', ru: 'Я ещё не доделал лабу, но уже прочитал теорию.' },
  { id: 6, unit: 18, topic: 'For / since (длительность)', ru: 'Я учусь в этом вузе уже два месяца.' },
  { id: 7, unit: 26, topic: 'Going to vs will', ru: 'После пар я собираюсь зайти на тренировку.' },
  { id: 8, unit: 31, topic: 'Mustn’t vs don’t have to', ru: 'Тебе не обязательно приходить рано — первую пару отменили.' },
  { id: 9, unit: 69, topic: 'Артикли a/an и the', ru: 'Он отличный преподаватель. После лекции я иду в зал.' },
  { id: 10, unit: 99, topic: '1-е условное (If)', ru: 'Если я освобожусь пораньше, я напишу тебе.' }
];

export async function evaluateDiagnosticBatch(answers) {
  const systemInstruction = `Ты преподаватель английского. Проанализируй 10 живых переводов ученика (диагностика по Красному Мёрфи).
${profileContext()}
Верни строго JSON:
{
  "overallLevel": "${CEFR_RULE}",
  "grammarLevel": "${CEFR_RULE}",
  "vocabLevel": "${CEFR_RULE}",
  "summaryRu": "2–3 коротких честных предложения по итогам",
  "weakUnits": [номера юнитов Красного Мёрфи где реальные ошибки, отсортированные по важности],
  "strongUnits": [номера юнитов которые ученик написал уверенно и чисто],
  "errors": [
    {
      "original": "фрагмент ученика",
      "better": "как правильно",
      "explanationRu": "коротко почему",
      "errorTag": "краткий тег системной ошибки СТРОГО НА РУССКОМ",
      "relatedUnit": 15
    }
  ]
}`;

  const text = answers
    .map((a) => `[Unit ${a.unit} · ${a.topic}] RU: "${a.ru}" -> EN ученика: "${a.answer || '(пропущено)'}"`)
    .join('\n');

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text }] }],
    jsonMode: true,
    temperature: 0.25
  });
  return res.json;
}

// Генерация 5 фраз для режима «Отработать пробелы» строго по реальным ошибкам ученика
export async function generateErrorDrillPrompts(recurringErrors) {
  const systemInstruction = `Ты преподаватель английского. Составь 5 коротких естественных фраз на русском для перевода на английский — строго чтобы отработать реальные ошибки ученика ниже.
${profileContext()}
Без канцелярита, жизненные ситуации студента (учёба, дорога, зал, планы).
Верни строго JSON:
{
  "items": [
    {
      "ru": "фраза на русском",
      "errorTag": "какую ошибку проверяет",
      "relatedUnit": 15
    }
  ]
}`;

  const errList = recurringErrors
    .slice(0, 6)
    .map((e) => `- ${e.tag} (пример ошибки: "${e.lastExample}" -> "${e.better}")`)
    .join('\n');

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: errList }] }],
    jsonMode: true,
    temperature: 0.55
  });
  return res.json?.items || [];
}

export async function evaluateDrillAnswer(item, userAnswer) {
  const systemInstruction = `Ты преподаватель английского. Проверь перевод одной фразы в режиме отработки пробела (${item.errorTag}).
${profileContext()}
Верни строго JSON:
{
  "passed": true/false,
  "better": "естественный вариант",
  "feedbackRu": "коротко на русском (1–2 предложения)"
}`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: `RU: "${item.ru}"\nEN ученика: "${userAnswer}"` }] }],
    jsonMode: true,
    temperature: 0.25
  });
  return res.json;
}
