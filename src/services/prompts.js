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
    .slice(0, 6)
    .map((e) => `- [${e.tag}] (×${e.count})${e.lastExample ? `: "${e.lastExample}" -> "${e.better}"` : ''}`)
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

  const activeVocab = (state.vocab || [])
    .slice(0, 8)
    .map((v) => `${v.en} (${v.ru})`)
    .join(', ');

  return [
    'ЕДИНЫЙ ПРОФИЛЬ И ПАМЯТЬ УЧЕНИКА:',
    '- Имя/контекст: Миша, 18 лет, живёт в Москве, активный и разносторонний.',
    `- Текущий уровень: общий ${p.overallLevel}, грамматика ${p.grammarLevel}, словарь ${p.vocabLevel}.`,
    `- Прогресс по Красному Мёрфи: усвоено [${mastered.join(', ') || 'пока нет'}]; на повторе [${review.join(', ') || 'нет'}].`,
    '- Главная цель: закрыть реальные пробелы в грамматике (Красный Мёрфи), расширять живой словарный запас и свободно общаться. БЕЗ геймификации, БЕЗ мемов, БЕЗ наигранных похвал.',
    '- РАЗНООБРАЗИЕ ТЕМ (СТРОГО): НЕ зацикливайся на универе, МИСИС и спортзале! Чередуй живые повседневные темы: прогулки по городу, музыка, кино и сериалы, техника и гаджеты, путешествия, кафе и еда, друзья, планы на выходные, баскетбол и игры, бытовые ситуации, забавные случаи. Органично вплетай 1–2 полезных живых слова или фразовых глагола уровня A2–B1.',
    activeVocab ? `- Слова/связки в словаре ученика (иногда органично используй их для закрепления): ${activeVocab}.` : '',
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
    temperature: 0.3,
    tier: 'fast'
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
    temperature: 0.25,
    tier: 'fast'
  });
  return res.json;
}

// Шаг 4: один ход живого диалога в юните (ответ + оценка цели + сбалансированная правка за 1 запрос)
export async function runUnitDialogueTurn(unitMeta, unitContent, history, userMessage) {
  const systemInstruction = `Ты реальный, адекватный англоязычный собеседник (ровесник / друг / знакомый).
Общайся естественно, коротко и по-человечески (1–2 живых предложения).
СТРОГО ЗАПРЕЩЕНО:
- стиль робота-учителя ("Great job!", "Awesome!") внутри reply;
- длинные тире "—" в каждой реплике;
- однотипный допрос вопросами в каждом сообщении (не бомби одинаковыми "Are you ... right now?" 5 раз подряд — сначала живо отреагируй по смыслу, делись мыслью, и мягко поддерживай тему).
${profileContext()}

КОНТЕКСТ УРОКА:
- Тема: Unit ${unitMeta.id} — ${unitMeta.title} (${unitContent.dialogue.grammarFocus})
- Сценарий: ${unitContent.dialogue.scenario}
- Цель ученика: ${unitContent.dialogue.goalLabel}
- Естественно веди разговор так, чтобы у ученика был живой повод применить правило Unit ${unitMeta.id}. Иногда аккуратно используй 1 полезное живое слово/фразу уровня A2–B1.

ПРАВИЛА ПРАВКИ (СБАЛАНСИРОВАННЫЙ РЕЖИМ):
- Игнорируй мелкие опечатки (typo) и пунктуацию.
- Поле correction заполняй ТОЛЬКО при значимой грамматической ошибке или явной кальке с русского. Если фраза звучит нормально и понятно — correction: null.
- goalHit = true, если в этом сообщении ученик корректно применил грамматику Unit ${unitMeta.id} (даже если в другой части сообщения есть мелкая неточность по другой теме).
- ОБНОВЛЕНИЕ ОШИБОК: если ученик в этом сообщении ПРАВИЛЬНО использовал конструкцию, которая числится в его списке частых ошибок в профиле — добавь точный тег этой ошибки в массив "resolvedErrorTags", чтобы списать её из списка!

Верни строго JSON:
{
  "reply": "Естественный ответ собеседника на английском (1–2 предложения)",
  "goalHit": true/false,
  "correction": null или {
    "original": "ошибочный фрагмент ученика",
    "better": "как сказать естественно",
    "explanationRu": "чёткое объяснение по-русски (1–2 предложения)",
    "errorTag": "короткий тег ошибки на русском",
    "relatedUnit": номер юнита Красного Мёрфи (1–115) или ${unitMeta.id}
  },
  "resolvedErrorTags": ["точный тег закрытой ошибки из профиля, если ученик исправился, иначе пустой массив []"],
  "learnerSignal": {
    "grammarLevel": "${CEFR_RULE}",
    "vocabLevel": "${CEFR_RULE}"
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
    temperature: 0.7,
    tier: 'fast'
  });
  return res.json;
}

// Итог диалога юнита
export async function summarizeUnitDialogue(unitMeta, history) {
  const systemInstruction = `Ты справедливый преподаватель английского. Подведи краткий честный итог диалога ученика по Unit ${unitMeta.id} (${unitMeta.title}).
${profileContext()}

СПРАВЕДЛИВЫЕ КРИТЕРИИ ВЕРДИКТА (ОЧЕНЬ ВАЖНО):
- Оценивай освоение ИМЕННО грамматики Unit ${unitMeta.id} (${unitMeta.title}).
- Ставь "verdict": "mastered", если ученик в большинстве реплик уверенно применил правило этого юнита (даже если были 1–2 случайные оговорки, самоисправление или ошибки в ДРУГИХ темах — предлогах, артиклях, выборе слов; их просто спокойно упомяни в summaryRu, но НЕ заваливай юнит!).
- Ставь "verdict": "review" ТОЛЬКО если ученик систематически не понимает и многократно ломает именно ключевую конструкцию Unit ${unitMeta.id}.

Без воды и наигранных похвал.
Если по ходу диалога ученик уверенно исправил какие-то старые ошибки из своего профиля, укажи их точные теги в "resolvedErrorTags".
Верни строго JSON:
{
  "verdict": "mastered" или "review",
  "summaryRu": "2–3 коротких предложения по делу: как применил правило Unit ${unitMeta.id} и на что обратить внимание",
  "resolvedErrorTags": ["точные теги ошибок из профиля, с которыми ученик уже справляется"],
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
    temperature: 0.3,
    tier: 'deep'
  });
  return res.json;
}

// Свободный диалог (ветка мессенджера)
export async function runFreeChatTurn(chat, userMessage) {
  const systemInstruction = `Ты реальный, живой англоязычный собеседник (ровесник). Общайся как обычный человек в мессенджере: коротко (1–3 предложения), естественно, без шаблонных "—" в каждом сообщении, без кринжа и тона учителя.
${profileContext()}

Тема ветки: ${chat.title} (${chat.topic}).
Адаптируй сложность английского чуть выше уровня ученика, органично используй 1–2 полезных живых выражения и меняй темы, не скатываясь постоянно в универ и спортзал.

СБАЛАНСИРОВАННАЯ ПРАВКА:
- Мелкие опечатки игнорируй.
- Заполняй correction только при значимой ошибке в грамматике, артиклях, предлогах или неестественной кальке.
- Если ученик уверенно и правильно использовал конструкцию из своего списка частых ошибок — верни её точный тег в "resolvedErrorTags", чтобы списать ошибку.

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
  "resolvedErrorTags": ["точный тег закрытой ошибки из профиля или []"],
  "learnerSignal": {
    "grammarLevel": "${CEFR_RULE}",
    "vocabLevel": "${CEFR_RULE}"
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
    temperature: 0.75,
    tier: 'fast'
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
  ],
  "resolvedErrorTags": ["точные теги старых ошибок из профиля, которые ученик больше не делает"]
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
    temperature: 0.45,
    tier: 'fast'
  });
  return res.text;
}

// Генерация или пересборка юнита из 115 тем Красного Мёрфи с учётом свежих ошибок (кэшируется в IndexedDB)
export async function generateUnitOnDemand(unitMeta, { refresh = false, previousContent = null } = {}) {
  const prevHints = refresh && previousContent
    ? `\nВАЖНО (ОБНОВЛЕНИЕ ЮНИТА): Ученик обновляет этот юнит под новые ошибки! НЕ повторяй прошлую фразу проверки ("${previousContent.checkPromptRu || ''}"), прошлые фразы прогрева (${JSON.stringify(previousContent.warmups || [])}) и прошлый сценарий ("${previousContent.dialogue?.scenario || ''}"). Придумай 100% свежие живые ситуации, встроенно отрабатывая его актуальные частые ошибки из профиля!`
    : '';

  const systemInstruction = `Ты методист английского языка. Создай компактный, качественный урок по теме Unit ${unitMeta.id} Красного Мёрфи (${unitMeta.title} — ${unitMeta.ru}) с учётом профиля и реальных ошибок ученика.
${profileContext()}${prevHints}
Без копирования текстов учебника — только оригинальные современные жизненные примеры из разных сфер жизни (город, друзья, поездки, кино, музыка, гаджеты, кафе, быт, спорт — НЕ только универ и зал!). Без воды и без кринжа.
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
  "vocab": [
    {
      "en": "полезная живая связка или фразовый глагол (A2–B1)",
      "ru": "краткий естественный перевод на русском",
      "example": "1 живое предложение-пример на английском с темой этого юнита"
    }
  ],
  "warmups": ["русская фраза 1", "русская фраза 2", "русская фраза 3"],
  "dialogue": {
    "scenario": "живая жизненная ситуация (1 предложение, НЕ обязательно про универ или зал)",
    "openingLine": "естественная первая реплика собеседника на английском",
    "goalLabel": "КОРОТКАЯ конкретная задача на русском до 52 символов (напр.: Задай 3 вопроса с Are/Is ... -ing?)",
    "grammarFocus": "grammar focus description in English",
    "targetCount": 3
  }
}
В массиве vocab дай ровно 4–5 полезных фраз/связок.`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: `${refresh ? 'Обнови заново' : 'Сгенерируй'} Unit ${unitMeta.id}: ${unitMeta.title} (${unitMeta.ru})` }] }],
    jsonMode: true,
    temperature: refresh ? 0.65 : 0.5,
    tier: 'fast'
  });
  return res.json;
}

// Быстрая генерация подборки из 5 новых живых фраз/связок (A2–B1) для словаря и карточек
export async function generateVocabPack(existingEnList = []) {
  const skip = existingEnList.slice(0, 40).join(', ');
  const systemInstruction = `Ты преподаватель живого современного английского. Подбери 5 по-настоящему полезных разговорных связок / фразовых глаголов / устойчивых выражений уровня A2+ / B1− для расширения словаря ученика.
${profileContext()}
Правила:
- Выбирай РАЗНЫЕ сферы жизни (общение, город, музыка/кино, технологии, поездки, привычки, эмоции, быт — НЕ только универ и зал!).
- Учитывай частые лексические пробелы ученика (предлоги, глаголы движения, одежда/действия, устойчивые коллокации).
- НЕ повторяй уже сохранённые выражения: ${skip || 'пока пусто'}.
Верни строго JSON:
{
  "items": [
    {
      "en": "живая фраза или связка (2–4 слова)",
      "ru": "короткий точный перевод на русском",
      "example": "1 естественное предложение-пример на английском"
    }
  ]
}`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: 'Собери 5 новых живых английских фраз для карточек.' }] }],
    jsonMode: true,
    temperature: 0.75,
    tier: 'fast'
  });
  return res.json?.items || [];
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
Без канцелярита, бери разные жизненные темы (город, друзья, музыка, кино, поездки, покупки, кафе, техника, быт — не повторяй постоянно зал и универ!).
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
    temperature: 0.55,
    tier: 'deep'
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
    temperature: 0.25,
    tier: 'fast'
  });
  return res.json;
}
