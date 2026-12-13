import { callGemini } from './gemini.js';
import { state } from '../state/store.js';
import { UNIT_VOCAB } from '../data/unitVocab.js';

const VOCAB_THEMES = [
  'кухня, готовка и продукты',
  'поездки, отели и дорога',
  'квартира, переезд и бытовые мелочи',
  'музыка, концерты и наушники',
  'кино, сериалы и книги',
  'погода, прогулки и природа',
  'покупки, одежда и стиль',
  'телефон, приложения и гаджеты',
  'друзья, встречи и договорённости',
  'деньги, цены и планирование бюджета',
  'сон, утренние привычки и энергия',
  'эмоции, реакции и характер людей',
  'город, транспорт и маршруты',
  'планы, дедлайны и организация дня',
  'самочувствие, отдых и восстановление',
  'фото, творчество и хобби',
  'кафе, рестораны и заказы еды',
  'спорт, игры и командные активности',
  'учёба, проекты и новые навыки',
  'неожиданные случаи и забавные совпадения'
];

function pickFreshThemes(seed = 0) {
  const n = VOCAB_THEMES.length;
  const i1 = Math.abs(Math.floor(seed + Math.random() * n)) % n;
  const i2 = (i1 + 3 + Math.floor(Math.random() * (n - 4))) % n;
  return `${VOCAB_THEMES[i1]}; ${VOCAB_THEMES[i2]}`;
}

function collectUsedVocab(extraItems = []) {
  const seen = new Set();
  const ordered = [];
  const push = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean) return;
    const norm = clean.toLowerCase();
    if (seen.has(norm)) return;
    seen.add(norm);
    ordered.push(clean);
  };

  // 1. Explicit extras (e.g., previous unit vocab on refresh)
  for (const item of extraItems || []) {
    push(typeof item === 'string' ? item : item?.en);
  }
  // 2. All user's saved vocabulary cards
  for (const v of state.vocab || []) {
    push(v?.en);
  }
  // 3. Vocab already generated in any unit
  for (const prog of Object.values(state.unitProgress || {})) {
    for (const v of prog?.generatedContent?.vocab || []) {
      push(v?.en);
    }
  }
  // 4. Curated vocab from units the learner has already touched/opened
  for (const [uid, prog] of Object.entries(state.unitProgress || {})) {
    if (prog && prog.status !== 'new') {
      for (const v of UNIT_VOCAB[Number(uid)] || []) {
        push(v?.en);
      }
    }
  }

  return { set: seen, list: ordered };
}

function dedupeVocabItems(items, usedSet, limit = 5) {
  const localSeen = new Set();
  const out = [];
  for (const item of items || []) {
    const en = String(item?.en || '').trim();
    const ru = String(item?.ru || '').trim();
    if (!en || !ru) continue;
    const norm = en.toLowerCase();
    if (usedSet.has(norm) || localSeen.has(norm)) continue;
    localSeen.add(norm);
    out.push({ en, ru, example: String(item?.example || '').trim() });
    if (out.length >= limit) break;
  }
  return out;
}

function profileContext({ includeActiveVocab = true } = {}) {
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
    .map((e) => `- [${e.tag}] (×${e.count})${e.lastExample ? `: "${e.lastExample}" -> "${e.better}"` : ''}`)
    .join('\n');

  // Recent summaries across lessons so every AI screen shares one continuous memory
  const recentSummaries = allProg
    .filter((u) => u.summary?.summaryRu)
    .map((u) => ({ ts: u.updatedAt || 0, text: `Unit ${u.unitId}: ${u.summary.summaryRu}` }))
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
    includeActiveVocab && activeVocab ? `- Слова/связки в словаре ученика (иногда органично используй их для закрепления): ${activeVocab}.` : '',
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
    "relatedUnit": номер юнита Красного Мёрфи (1–115) по сути этой ошибки, либо null если ошибка чисто лексическая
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
- goalHit (СТРОГО И ЧЕСТНО): ставь goalHit = true ТОЛЬКО если в ЭТОМ сообщении ученик действительно сам применил целевую конструкцию Unit ${unitMeta.id} ("${unitContent.dialogue.goalLabel}") И построил именно её грамматически правильно. Если целевой конструкции в сообщении нет (обычная короткая реплика без правила юнита) ИЛИ именно в грамматике Unit ${unitMeta.id} допущена ошибка — строго goalHit = false! Мелкая ошибка в ДРУГОЙ теме (например, предлог, артикль или выбор слова, если юнит про времена) НЕ отменяет goalHit.
- ОБНОВЛЕНИЕ ОШИБОК (СТРОГО И ЧЕСТНО): добавляй тег в "resolvedErrorTags" ТОЛЬКО если ученик в этом сообщении на деле сам правильно применил именно ту конкретную конструкцию или слово из своего списка ошибок. НЕ списывай ошибки, которые вообще не встречались в этой фразе!

Верни строго JSON:
{
  "reply": "Естественный ответ собеседника на английском (1–2 предложения)",
  "goalHit": true/false,
  "correction": null или {
    "original": "ошибочный фрагмент ученика",
    "better": "как сказать естественно",
    "explanationRu": "чёткое объяснение по-русски (1–2 предложения)",
    "errorTag": "короткий тег ошибки на русском",
    "relatedUnit": номер юнита Красного Мёрфи (1–115) по сути ошибки или null если ошибка чисто лексическая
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
export async function summarizeUnitDialogue(unitMeta, history, goalInfo = {}) {
  const goalLabel = goalInfo.goalLabel || unitMeta.title;
  const goalCount = Number(goalInfo.goalCount || 0);
  const target = Number(goalInfo.target || 3);

  const systemInstruction = `Ты объективный и честный преподаватель английского. Подведи краткий итог диалога ученика по Unit ${unitMeta.id} (${unitMeta.title}).
${profileContext()}

СБАЛАНСИРОВАННЫЕ И ЧЕСТНЫЕ КРИТЕРИИ ВЕРДИКТА (БЕЗ КРАЙНОСТЕЙ):
- Задача диалога: "${goalLabel}" (чистых применений цели: ${goalCount} из ${target}).
- Оценивай именно освоение грамматики Unit ${unitMeta.id} (${unitMeta.title}), а не идеальный английский в целом.
- Ставь "verdict": "mastered" ТОЛЬКО если выполнены ВСЕ 3 условия:
  1) цель диалога выполнена (${goalCount} >= ${target});
  2) ученик сам, осмысленно и разнообразно строил конструкцию Unit ${unitMeta.id} (не односложные ответы вроде "Yes, I do" / "No" и не копипаста одного шаблона);
  3) по самому правилу Unit ${unitMeta.id} нет повторяющихся ошибок (максимум 1 случайная оговорка за весь диалог, после которой ученик дальше писал правильно).
- Ставь "verdict": "review", если:
  - цель не достигнута (${goalCount} < ${target}), ИЛИ
  - в самой конструкции Unit ${unitMeta.id} было 2 и более ошибок / неуверенное применение правила, ИЛИ
  - ответы были слишком короткими и не доказали владение темой.
- НЕ заваливай юнит из-за опечаток или ошибок в ДРУГИХ темах (предлоги, артикли, выбор слова в юните про времена) — их спокойно отметь в summaryRu, но вердикт выноси честно по Unit ${unitMeta.id}.

Без воды и наигранных похвал.
ЧЕСТНОЕ СПИСАНИЕ ОШИБОК: в "resolvedErrorTags" включай СТРОГО те точные теги из списка ошибок ученика, по которым он в ЭТОМ диалоге реально и уверенно показал правильное употребление без сбоев. НЕ списывай остальные ошибки (лексику, предлоги или темы, которые не проверялись в диалоге)!
Верни строго JSON:
{
  "verdict": "mastered" или "review",
  "summaryRu": "2–3 коротких предложения по делу: как применил правило Unit ${unitMeta.id}, что получилось и над чем поработать",
  "resolvedErrorTags": ["точные теги ошибок из профиля, с которыми ученик уже справляется"],
  "grammarLevel": "${CEFR_RULE}",
  "vocabLevel": "${CEFR_RULE}",
  "overallLevel": "${CEFR_RULE}"
}`;

  const transcript = history
    .map((m) => {
      const fix = m.correction ? ` [ошибка: "${m.correction.original}" -> "${m.correction.better}", тема: ${m.correction.errorTag}${m.correction.relatedUnit ? ` (Unit ${m.correction.relatedUnit})` : ''}]` : '';
      return `${m.role === 'user' ? 'Ученик' : 'Собеседник'}: ${m.text}${fix}`;
    })
    .join('\n');

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: transcript }] }],
    jsonMode: true,
    temperature: 0.25,
    tier: 'deep'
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
  const used = collectUsedVocab([...(previousContent?.vocab || []), ...(UNIT_VOCAB[unitMeta.id] || [])]);
  const bannedStr = used.list.slice(0, 160).join(', ');
  const freshThemes = pickFreshThemes(unitMeta.id * 7 + (refresh ? 13 : 0));

  const prevHints = refresh && previousContent
    ? `\nВАЖНО (ОБНОВЛЕНИЕ ЮНИТА): Ученик обновляет этот юнит под новые ошибки! НЕ повторяй прошлую фразу проверки ("${previousContent.checkPromptRu || ''}"), прошлые фразы прогрева (${JSON.stringify(previousContent.warmups || [])}) и прошлый сценарий ("${previousContent.dialogue?.scenario || ''}"). Придумай 100% свежие живые ситуации, встроенно отрабатывая его актуальные частые ошибки из профиля!`
    : '';

  const systemInstruction = `Ты методист английского языка. Создай компактный, качественный урок по теме Unit ${unitMeta.id} Красного Мёрфи (${unitMeta.title} — ${unitMeta.ru}) с учётом профиля и реальных ошибок ученика.
${profileContext({ includeActiveVocab: false })}${prevHints}
Без копирования текстов учебника — только оригинальные современные жизненные примеры (фокус тем для этого урока: ${freshThemes}). Без воды и без кринжа.
${bannedStr ? `СТРОГИЙ ЧЁРНЫЙ СПИСОК ДЛЯ VOCAB (НЕЛЬЗЯ повторять НИ ОДНО из этих уже изученных/использованных слов и фраз): ${bannedStr}.` : ''}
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
      "en": "СОВЕРШЕННО НОВОЕ полезное отдельное слово ИЛИ живая связка/фразовый глагол (A2+–B1), которого НЕТ в чёрном списке",
      "ru": "краткий естественный перевод на русском",
      "example": "1 живое предложение-пример на английском с темой этого юнита"
    }
  ],
  "warmups": ["русская фраза 1", "русская фраза 2", "русская фраза 3"],
  "dialogue": {
    "scenario": "живая жизненная ситуация (1 предложение, НЕ про универ или зал)",
    "openingLine": "естественная первая реплика собеседника на английском",
    "goalLabel": "КОРОТКАЯ конкретная задача на русском до 52 символов (напр.: Задай 3 вопроса с Are/Is ... -ing?)",
    "grammarFocus": "grammar focus description in English",
    "targetCount": 3
  }
}
В массиве vocab дай ровно 6 СВЕЖИХ неповторяющихся пунктов (по темам: ${freshThemes}): 3 полезных отдельных слова (глагол, прилагательное, наречие или существительное A2+–B1) и 3 живые фразы/связки.`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: `${refresh ? 'Обнови заново' : 'Сгенерируй'} Unit ${unitMeta.id}: ${unitMeta.title} (${unitMeta.ru}). Все слова в vocab должны быть 100% новыми.` }] }],
    jsonMode: true,
    temperature: refresh ? 0.82 : 0.72,
    tier: 'fast'
  });
  const data = res.json;
  if (data && Array.isArray(data.vocab)) {
    const uniqueVocab = dedupeVocabItems(data.vocab, used.set, 5);
    data.vocab = uniqueVocab.length > 0 ? uniqueVocab : data.vocab.slice(0, 5);
  }
  return data;
}

// Быстрая генерация подборки из 5 новых слов и живых фраз (A2+–B1) для словаря и карточек
export async function generateVocabPack(existingEnList = []) {
  const used = collectUsedVocab(existingEnList);
  const skip = used.list.slice(0, 160).join(', ');
  const freshThemes = pickFreshThemes(Date.now());

  const systemInstruction = `Ты преподаватель живого современного английского. Подбери 6 СОВЕРШЕННО НОВЫХ полезных единиц уровня A2+ / B1 для расширения активного словаря ученика (темы на этот раз: ${freshThemes}):
- 3 сильных ОТДЕЛЬНЫХ СЛОВА (живые глаголы, прилагательные, наречия или существительные);
- 3 живые разговорные ФРАЗЫ / фразовых глагола / устойчивых связки.
${profileContext({ includeActiveVocab: false })}
Правила:
- Выбирай лексику именно из тем "${freshThemes}" (разнообразная повседневная жизнь — НЕ универ и зал!).
- Учитывай частые лексические пробелы ученика (предлоги, глаголы движения, устойчивые коллокации).
- СТРОГО ЗАПРЕЩЕНО повторять или давать синонимичные дубли этих уже сохранённых/виденных слов и фраз: ${skip || 'пока пусто'}.
Верни строго JSON:
{
  "items": [
    {
      "en": "отдельное слово ИЛИ короткая живая фраза (1–4 слова)",
      "ru": "короткий точный перевод на русском",
      "example": "1 естественное предложение-пример на английском, где точно использовано это слово/фраза"
    }
  ]
}`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: `Собери 6 абсолютно новых английских слов и фраз по темам: ${freshThemes}.` }] }],
    jsonMode: true,
    temperature: 0.88,
    tier: 'fast'
  });
  const raw = res.json?.items || [];
  const filtered = dedupeVocabItems(raw, used.set, 5);
  return filtered.length > 0 ? filtered : raw.slice(0, 5);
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

export async function evaluateVocabSentence(item, userSentence) {
  const systemInstruction = `Ты преподаватель английского. Ученик изучает слово/фразу "${item.en}" (перевод: "${item.ru}") и написал своё предложение на английском, чтобы закрепить её в речи.
${profileContext({ includeActiveVocab: false })}
Проверь честно:
1. Употребил ли ученик именно целевое слово или фразу "${item.en}"? Допускаются любые верные грамматические формы (прошедшее время, -s/-ed/-ing, замена someone/something/one's на конкретное слово, например "made up my mind" для "make up one's mind"). Если целевого слова/фразы нет в предложении или оно написано по-русски — "usedTarget": false, "passed": false.
2. Естественно ли оно употреблено по смыслу и грамматике? Если смысл неверный, слово употреблено не в том контексте или грубая ошибка в конструкции/предлоге — "passed": false. Если целевое слово употреблено верно и фраза понятна (мелкие шероховатости вроде артикля или запятой просто мягко поправь в better) — "passed": true.

Верни строго JSON:
{
  "usedTarget": true/false,
  "passed": true/false,
  "better": "естественный английский вариант предложения ученика (или короткий пример с этим словом, если ученик его не использовал)",
  "feedbackRu": "1–2 коротких ясных предложения на русском: что хорошо и что поправить"
}`;

  const res = await callGemini({
    systemInstruction,
    contents: [{
      role: 'user',
      parts: [{ text: `Целевое слово/фраза: "${item.en}" (${item.ru})\nПредложение ученика: "${userSentence}"` }]
    }],
    jsonMode: true,
    temperature: 0.25,
    tier: 'fast'
  });
  const data = res.json || {};
  const usedTarget = Boolean(data.usedTarget);
  return {
    usedTarget,
    passed: Boolean(data.passed) && usedTarget,
    better: String(data.better || '').trim(),
    feedbackRu: String(data.feedbackRu || '').trim()
  };
}
