import { callGemini } from './gemini.js';
import { state, isVocabSimilar, normalizeVocabCore } from '../state/store.js';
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
  const ordered = [];
  const push = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean) return;
    if (ordered.some((existing) => isVocabSimilar(existing, clean))) return;
    ordered.push(clean);
  };

  // 1. Explicit extras (e.g., previous unit vocab on refresh/replace)
  for (const item of extraItems || []) {
    push(typeof item === 'string' ? item : item?.en);
  }
  // 2. ALL user's saved vocabulary cards + words picked into any unit's chat
  for (const v of state.vocab || []) {
    push(v?.en);
  }
  for (const prog of Object.values(state.unitProgress || {})) {
    for (const v of prog?.chatVocab || []) {
      push(v?.en);
    }
  }
  // 3. Vocab from only the 3 most recently updated units (prevents adjacent unit duplicates without forever banning unpicked words)
  const recentUnits = Object.values(state.unitProgress || {})
    .sort((a, b) => (b?.updatedAt || 0) - (a?.updatedAt || 0))
    .slice(0, 3);
  for (const prog of recentUnits) {
    for (const v of prog?.customVocab || []) {
      push(v?.en);
    }
    for (const v of prog?.generatedContent?.vocab || []) {
      push(v?.en);
    }
  }
  // 4. ALL 23 curated units so generated units NEVER collide with untouched curated units later
  for (const list of Object.values(UNIT_VOCAB)) {
    for (const v of list || []) {
      push(v?.en);
    }
  }

  return { list: ordered };
}

function dedupeVocabItems(items, usedList, limit = 5) {
  const out = [];
  for (const item of items || []) {
    const en = String(item?.en || '').trim();
    const ru = String(item?.ru || '').trim();
    if (!en || !ru) continue;
    if (usedList.some((u) => isVocabSimilar(en, u))) continue;
    if (out.some((u) => isVocabSimilar(en, u.en))) continue;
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
    '- РАЗНООБРАЗИЕ ТЕМ (СТРОГО): НЕ зацикливайся на универе, МИСИС и спортзале! Чередуй живые повседневные темы: прогулки по городу, музыка, кино и сериалы, техника и гаджеты, путешествия, кафе и еда, друзья, планы на выходные, баскетбол и игры, бытовые ситуации, забавные случаи.',
    includeActiveVocab && activeVocab ? `- Слова/связки в словаре ученика (иногда органично используй их для закрепления): ${activeVocab}.` : '',
    errs ? `- Реальные частые ошибки ученика (учитывай и мягко отрабатывай):\n${errs}` : '- Частые ошибки пока собираются.',
    recentSummaries ? `- Недавние итоги занятий:\n${recentSummaries}` : ''
  ].filter(Boolean).join('\n');
}

const CEFR_RULE = 'СТРОГО краткий код CEFR (2–3 символа: A1, A1+, A2-, A2, A2+, B1-, B1, B1+, B2) — НИКОГДА не пиши туда предложение!';

const RED_MURPHY_SCOPE_RULE = `СТРОГИЕ ГРАНИЦЫ КУРСА (КРАСНЫЙ МЁРФИ — ESSENTIAL GRAMMAR IN USE):
- В Красном Мёрфи (A1–A2) НЕТ тем Present Perfect Continuous (have been doing), Past Perfect (had done), Future Continuous, 2-го/3-го условного.
- НИКОГДА не требуй от ученика грамматику, которой нет в Красном Мёрфи или которая идёт ПОЗЖЕ текущего юнита!
- В юнитах 15–20 (Present Perfect, just/already/yet, ever/never, how long, for/since/ago) используй и принимай ТОЛЬКО Present Perfect Simple (have/has + V3 / have been) и Past Simple (для ago / yesterday / last ...). НЕ заваливай верный Present Perfect Simple ради Present Perfect Continuous!
- НИКОГДА не выдумывай номера юнитов Мёрфи из головы (например, Unit 11 — это Past Simple, а НЕ Present Perfect Continuous!). Если не уверен в точном номере юнита — не называй номер.`;

// Шаг 2: проверка фразы в активном прогреве (перевод с нуля)
export async function evaluateWarmupAnswer(unitMeta, russianPrompt, userAnswer) {
  const systemInstruction = `Ты преподаватель английского. Оцени перевод ученика на теме Unit ${unitMeta.id} (${unitMeta.title}).
${profileContext()}
${RED_MURPHY_SCOPE_RULE}
- Не пиши шаблонных похвал вроде "Отличная работа, Миша!". Пиши кратко и по делу.
- Обязательно сверяй точный смысл слов (например, дни недели вроде "среда = Wednesday, а не Tuesday", числа, предлоги времени и естественный порядок вроде "was 40 minutes late"). При неточности смысла или дня недели — ставь passed: false и дай краткую правку.
- Если ученик верно применил правило Unit ${unitMeta.id} в рамках Красного Мёрфи (например, Present Perfect Simple + for/since в Unit 18–19), НЕ требуй Present Perfect Continuous и не снижай оценку из-за него!
- К мелким опечаткам или удачным синонимам не придирайся.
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

// Шаг 4: один ход живого диалога в юните (ответ + оценка цели + вплетение прошлых слов + трекинг новых слов)
export async function runUnitDialogueTurn(unitMeta, unitContent, history, userMessage, chatVocab = [], aiReinforceVocab = [], audioInput = null) {
  const unusedVocab = (chatVocab || []).filter((v) => v && v.en && !v.used);
  const vocabBlock = unusedVocab.length > 0
    ? `\nЦЕЛЕВЫЕ СЛОВА УЧЕНИКА В ЭТОМ ДИАЛОГЕ:\n${unusedVocab.map((v) => `- "${v.en}" (${v.ru})${v.isReview ? ' [повтор]' : ''}`).join('\n')}\nЕстественно создавай в разговоре живой повод, чтобы ученик мог употребить эти слова сам (не звучи как учебник и не перечисляй их в лоб).`
    : '';

  const pastAiText = (history || [])
    .filter((m) => m.role === 'ai' && m.text)
    .map((m) => String(m.text).toLowerCase())
    .join(' ');
  const freshReinforce = (aiReinforceVocab || []).filter((v) => {
    const raw = String(v?.en || '').trim().toLowerCase();
    const core = normalizeVocabCore(v?.en || '');
    if (!raw) return false;
    if (pastAiText.includes(raw)) return false;
    if (core && core.length >= 4 && pastAiText.includes(core)) return false;
    return true;
  });
  const userTurnsCount = (history || []).filter((m) => m.role === 'user').length;
  const reinforceBlock = userTurnsCount % 2 === 1 && freshReinforce.length > 0
    ? `\nПОВТОР В ТВОЁМ ОТВЕТЕ (НЕНАВЯЗЧИВО):\nМожешь органично вплести **максимум ОДНО** из этих прошлых слов в свой "reply", но ТОЛЬКО если оно идеально ложится по смыслу (если не подходит — пропусти):\n${freshReinforce.map((v) => `- "${v.en}" (${v.ru})`).join('\n')}\nВсе остальные слова в ответе при этом обязательно оставляй простыми уровня A1–A2 (без скобок и переводов), чтобы ученик легко понял это слово из контекста.`
    : '';

  const audioBlock = audioInput
    ? `\nГОЛОСОВОЙ ВВОД (РЕАЛЬНАЯ АУДИОЗАПИСЬ УЧЕНИКА):
- Ученик отвечает голосом. Прослушай именно аудиозапись (интонацию, ударения, произношение и реальные слова).
- В поле "transcript" напиши чистую, аккуратную расшифровку того, что ученик сказал по-английски: УБЕРИ слова-паразиты и шум ("uh", "um", "er", "ну", "эм", запинки и ложные старты), но СОХРАНИ реальную грамматику и выбор слов ученика (не исправляй грамматику внутри transcript, чтобы правка в correction была честной!). Если запись пустая или неразборчивая — верни "transcript": "" и в "reply" дружелюбно попроси повторить.
- В поле "pronunciation" верни null ИЛИ { "word": "конкретное слово или короткая фраза", "tipRu": "1 короткий практичный совет по произношению, ударению или интонации по-русски" }. Заполняй pronunciation ТОЛЬКО если реально слышна заметная ошибка в звуке/ударении или неестественная интонация вопроса (не придирайся к лёгкому акценту).`
    : '';

  const systemInstruction = `Ты реальный, адекватный англоязычный собеседник (ровесник / друг / знакомый).
Общайся естественно, коротко и по-человечески (1–2 живых предложения).

УРОВЕНЬ РЕЧИ СОБЕСЕДНИКА (СТРОГО A2):
- Пиши на естественном, но **понятном и чистом уровне A2**: обычные повседневные слова, короткие ясные фразы (не как робот из учебника, но без тяжелой лексики B2/C1 и без скопления редких идиом вроде "accommodation", "pretty much", "run out of patience", "figure out", "disaster").
- НИКОГДА не ставь в один ответ больше **1** нового или повторяемого слова — все остальные слова в твоём сообщении должны быть на 100% знакомыми и понятными для ученика уровня A2, чтобы незнакомое слово легко угадывалось по смыслу.

СТРОГО ЗАПРЕЩЕНО:
- стиль робота-учителя ("Great job!", "Awesome!") внутри reply;
- длинные тире "—" в каждой реплике;
- однотипный допрос вопросами в каждом сообщении (не бомби одинаковыми "Are you ... right now?" 5 раз подряд — сначала живо отреагируй по смыслу, делись мыслью, и мягко поддерживай тему).
${profileContext({ includeActiveVocab: false })}

КОНТЕКСТ УРОКА:
- Тема: Unit ${unitMeta.id} — ${unitMeta.title} (${unitContent.dialogue.grammarFocus})
- Сценарий: ${unitContent.dialogue.scenario}
- Цель ученика: ${unitContent.dialogue.goalLabel}
- Естественно веди разговор так, чтобы у ученика был живой повод применить правило Unit ${unitMeta.id}.${vocabBlock}${reinforceBlock}${audioBlock}

ПРАВИЛА ПРАВКИ И ЗАЧЁТА ЦЕЛИ (СБАЛАНСИРОВАННЫЙ РЕЖИМ):
- Игнорируй мелкие опечатки (typo) и пунктуацию.
- Поле correction заполняй ТОЛЬКО при значимой грамматической ошибке или явной кальке с русского. Если фраза звучит нормально и понятно — correction: null.
- НЕ ставь автоматом "relatedUnit": ${unitMeta.id} на любую ошибку в чате! Указывай "relatedUnit": ${unitMeta.id} ТОЛЬКО если ошибка действительно по правилу Unit ${unitMeta.id} (${unitMeta.title}); для лексики, предлогов или артиклей ставь их настоящий юнит или null.
- goalHit / usedUnitGrammar и goalHits (ЧЕСТНО, БЕЗ ЗАНИЖЕНИЯ):
  - Если "correction": null, то "unitRuleError" ВСЕГДА false!
  - Ставь "usedUnitGrammar": true, "goalHit": true (и "goalHits": 1, либо 2 если ученик в одном сообщении построил 2 разных верных фразы с этим правилом), как только ученик сам употребил грамматику Unit ${unitMeta.id} (${unitMeta.title}) (например, для Past Simple — "I got...", "I watched...", "I went...", "I made...") И сама форма правила Unit ${unitMeta.id} построена верно!
  - ВАЖНО: ошибка в ДРУГОЙ теме (артикль "a/the", предлог, орфография вроде "receip") НЕ отменяет goalHit! Поправь её в "correction", но обязательно поставь "usedUnitGrammar": true, "goalHit": true, "unitRuleError": false.
  - Ставь "unitRuleError": true и "goalHit": false ТОЛЬКО если ошибка сломала ИМЕННО правило Unit ${unitMeta.id} (например, "was take" вместо "took" в Unit 11 или "was you" вместо "were you" в Unit 10). Если ученик вообще не использовал правило Unit ${unitMeta.id} — "usedUnitGrammar": false, "goalHit": false, "goalHits": 0, "unitRuleError": false.
- ОТСЛЕЖИВАНИЕ ЦЕЛЕВЫХ СЛОВ ("usedVocab"): включай в "usedVocab" точный ключ "en" из списка целевых слов выше сразу, как только ученик сам употребил это слово/фразу **в правильном смысле** в ЭТОМ сообщении (в любой грамматической форме) — даже если рядом допущена мелкая грамматическая оговорка (например, пропущен глагол to be вроде "I will overjoyed", артикль или предлог; грамматику поправь в correction, но само слово обязательно засчитай).
- ОБНОВЛЕНИЕ ОШИБОК (СТРОГО И ЧЕСТНО): добавляй тег в "resolvedErrorTags" ТОЛЬКО если ученик в этом сообщении на деле сам правильно применил именно ту конкретную конструкцию или слово из своего списка ошибок. НЕ списывай ошибки, которые вообще не встречались в этой фразе!

Верни строго JSON:
{${audioInput ? `
  "transcript": "чистая расшифровка речи ученика на английском без междометий и шума",
  "pronunciation": null или {
    "word": "конкретное слово или фраза на английском",
    "tipRu": "1 короткий совет по произношению, ударению или интонации по-русски"
  },` : ''}
  "usedUnitGrammar": true/false,
  "goalHit": true/false,
  "goalHits": 0 или 1 или 2,
  "unitRuleError": true/false,
  "reply": "Естественный ответ собеседника на английском (1–2 предложения)",
  "usedVocab": ["точное 'en' из списка целевых слов, которое ученик реально употребил в этом сообщении"],
  "correction": null или {
    "original": "полная фраза ученика с ошибкой (если ошибок несколько в разных предложениях — включи ВСЮ фразу целиком, не обрезая до одного предложения)",
    "better": "как естественно и правильно сказать ВСЮ эту фразу целиком",
    "explanationRu": "чёткое объяснение по-русски всех правок в этой фразе (1–2 предложения)",
    "errorTag": "краткий тег ошибки СТРОГО НА РУССКОМ (2–4 слова, НИКОГДА на английском)",
    "relatedUnit": номер юнита Красного Мёрфи (1–115) по сути ошибки или null если ошибка чисто лексическая
  },
  "resolvedErrorTags": ["точный тег закрытой ошибки из профиля, если ученик исправился, иначе пустой массив []"],
  "learnerSignal": {
    "grammarLevel": "${CEFR_RULE}",
    "vocabLevel": "${CEFR_RULE}"
  }
}`;

  const lastUserTurn = audioInput
    ? {
        role: 'user',
        parts: [
          { inlineData: { mimeType: audioInput.mimeType, data: audioInput.base64 } },
          { text: 'Прослушай голосовое сообщение ученика, аккуратно расшифруй без слов-паразитов и ответь строго в формате JSON.' }
        ]
      }
    : { role: 'user', parts: [{ text: userMessage }] };

  const contents = [
    ...history.slice(-12).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    })),
    lastUserTurn
  ];

  const res = await callGemini({
    systemInstruction,
    contents,
    jsonMode: true,
    temperature: 0.45,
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
- Проверь освоение грамматики Unit ${unitMeta.id} (${unitMeta.title}) НАПРЯМУЮ ПО ЖИВОЙ ПЕРЕПИСКЕ НИЖЕ (не заваливай слепо из-за счётчика ${goalCount}/${target}, если в самой переписке видно, что ученик реально применял правило Unit ${unitMeta.id} >= ${target} раз!).
- Суди по **прогрессу и итоговому владению**: если в первых 1–2 репликах была ошибка по правилу Unit ${unitMeta.id}, но ученик принял правку и дальше в диалоге сам правильно строил конструкцию Unit ${unitMeta.id} 3+ раза — это уверенный "verdict": "mastered"!
- Ставь "verdict": "mastered" если:
  1) в переписке (или по счётчику ${goalCount}/${target}) есть >= ${target} осмысленных применений конструкции Unit ${unitMeta.id} учеником (не односложные "Yes" / "No");
  2) к концу диалога ученик понимает и правильно применяет правило Unit ${unitMeta.id}.
- Ставь "verdict": "review" ТОЛЬКО если:
  - ученик почти не применял правило Unit ${unitMeta.id} в переписке (< 3 реальных фраз с этим правилом), ИЛИ
  - ошибался в самом правиле Unit ${unitMeta.id} до самого конца диалога без исправления.
- НЕ заваливай юнит из-за опечаток или ошибок в ДРУГИХ темах (предлоги, артикли a/the, лексика) — их спокойно отметь в summaryRu, но вердикт выноси честно по Unit ${unitMeta.id}.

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
${RED_MURPHY_SCOPE_RULE}
Отвечай на русском ясно, структурно и по делу, без вступлений и лишней вежливости. Учитывай профиль и частые ошибки ученика, если это помогает объяснить точнее.
ВАЖНО:
- Если ученик просит перевести реплику собеседника или объяснить правку ИИ — ВСЕГДА разбирай ВСЮ фразу целиком от первого до последнего слова и предложения (НИКОГДА не обрывай разбор на одном последнем предложении!).
- Если в фразе или правке 2–3 предложения или несколько исправлений — переведи/объясни КАЖДОЕ по порядку (можно короткими пунктами).
- Если ученик просит объяснить правило или дать примеры — давай простые, живые предложения уровня A2 с переводом на русский и ясной схемой построения.
- Если задание или правка ошибочно потребовали слишком сложную тему (например, Present Perfect Continuous в Красном Мёрфи) — честно признай это, не спорь и не выдумывай несуществующие юниты!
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

function pickVocabMix3(items = []) {
  const singles = items.filter((x) => !/\s/.test(x.en));
  const phrases = items.filter((x) => /\s/.test(x.en));
  const picked = [...singles.slice(0, 2)];
  if (phrases.length > 0) picked.push(phrases[0]);
  for (const item of items) {
    if (picked.length >= 3) break;
    if (!picked.includes(item)) picked.push(item);
  }
  return picked.slice(0, 3);
}

// Генерация гарантированно новых слов и фраз (A2+–B1) строго под грамматику конкретного юнита (~70% слова, ~30% фразы)
export async function generateFreshUnitVocab(unitMeta, { count = 3, excludeItems = [], formula = '' } = {}) {
  const used = collectUsedVocab(excludeItems);
  const need = Math.max(1, Number(count || 3));
  let collected = [];

  for (let attempt = 0; attempt < 2 && collected.length < need; attempt++) {
    const remaining = need - collected.length;
    const askCount = Math.min(8, remaining + 4);
    const bannedAll = [...collected.map((x) => x.en), ...used.list];
    const bannedStr = bannedAll.slice(0, 260).join(', ');
    const freshThemes = pickFreshThemes((unitMeta?.id || 1) * 11 + Date.now() + attempt * 7);

    const systemInstruction = `Ты преподаватель живого современного английского. Подбери ${askCount} СОВЕРШЕННО НОВЫХ полезных единиц уровня A2+ / B1 специально для живого разговора по грамматике Unit ${unitMeta?.id || ''} (${unitMeta?.title || ''} — ${unitMeta?.ru || ''})${formula ? `, формула: ${formula}` : ''}.
- ~70% — живые повседневные ОТДЕЛЬНЫЕ СЛОВА (глаголы, прилагательные, наречия или частые существительные, которые студент реально говорит в обычном разговоре; БЕЗ книжной или пафосной/драматичной лексики вроде overjoyed, furious, astonished, delighted, dreadful), ~30% — живые разговорные ФРАЗЫ / фразовые глаголы.
- Слова должны естественно вставать в обычный диалог по правилу Unit ${unitMeta?.id || ''}.
- Темы на этот раз: ${freshThemes} (повседневная жизнь, НЕ повторяй универ и зал).
- СТРОГО ЗАПРЕЩЕНО повторять, перефразировать или давать варианты ЛЮБОГО слова из чёрного списка: ${bannedStr || 'пока пусто'}.
Верни строго JSON:
{
  "items": [
    {
      "en": "новое слово или короткая живая фраза (1–3 слова)",
      "ru": "краткий точный перевод на русском",
      "example": "1 живое предложение на английском, где использовано и это слово, и правило Unit ${unitMeta?.id || ''}"
    }
  ]
}`;

    const res = await callGemini({
      systemInstruction,
      contents: [{ role: 'user', parts: [{ text: `Дай ${askCount} абсолютно новых повседневных слов (больше отдельных слов + 1–2 фразы) под Unit ${unitMeta?.id || ''} (${unitMeta?.title || ''}) по темам: ${freshThemes}.` }] }],
      jsonMode: true,
      temperature: attempt === 0 ? 0.85 : 0.95,
      tier: 'fast'
    });

    const fresh = dedupeVocabItems(res.json?.items || [], bannedAll, remaining + 2);
    collected = [...collected, ...fresh];
  }

  return need === 3 ? pickVocabMix3(collected) : collected.slice(0, need);
}

// Генерация или пересборка юнита из 115 тем Красного Мёрфи с учётом свежих ошибок (кэшируется в IndexedDB)
export async function generateUnitOnDemand(unitMeta, { refresh = false, previousContent = null } = {}) {
  const used = collectUsedVocab([...(previousContent?.vocab || [])]);
  const bannedStr = used.list.slice(0, 260).join(', ');
  const freshThemes = pickFreshThemes(unitMeta.id * 7 + (refresh ? 13 : 0) + Date.now() % 19);

  const prevHints = refresh && previousContent
    ? `\nВАЖНО (ОБНОВЛЕНИЕ ЮНИТА): Ученик обновляет этот юнит под новые ошибки! НЕ повторяй прошлые фразы прогрева (${JSON.stringify(previousContent.warmups || [])}) и прошлый сценарий ("${previousContent.dialogue?.scenario || ''}"). Придумай 100% свежие живые ситуации, встроенно отрабатывая его актуальные частые ошибки из профиля!`
    : '';

  const systemInstruction = `Ты методист английского языка. Создай компактный, но очень понятный и практичный урок по теме Unit ${unitMeta.id} Красного Мёрфи (${unitMeta.title} — ${unitMeta.ru}) с учётом профиля и реальных ошибок ученика.
${profileContext({ includeActiveVocab: false })}${prevHints}
${RED_MURPHY_SCOPE_RULE}
- ВСЕ 3 фразы в "warmups", примеры и диалог ДОЛЖНЫ решаться строго грамматикой Unit ${unitMeta.id} (и уже пройденных тем Красного Мёрфи). Например, для Unit 18–19 (for/since/ago) давай фразы на состояния и факты с Present Perfect Simple (live, know, have, be, work) или законченное прошлое с ago (Past Simple), НИКОГДА не давай длительные физические процессы вроде "настраивает камеру 10 минут", которые требуют Present Perfect Continuous!
Без копирования текстов учебника — только оригинальные современные жизненные примеры (фокус тем для этого урока: ${freshThemes}). Без воды и без кринжа.
${bannedStr ? `СТРОГИЙ ЧЁРНЫЙ СПИСОК ДЛЯ VOCAB (НЕЛЬЗЯ повторять или варьировать НИ ОДНО из этих уже использованных слов и фраз): ${bannedStr}.` : ''}
Верни строго JSON:
{
  "essence": "суть правила в 1–2 простых и чётких предложениях на русском (как оно работает в реальной жизни)",
  "formula": "краткая базовая формула/схема",
  "builders": [
    {
      "sign": "+ (или краткий ярлык: −, ?, a/an, at и т.п.)",
      "pattern": "чёткая формула построения с местоимениями (напр.: I/you/we/they + have + V3 · he/she/it + has + V3)",
      "en": "короткий понятный пример уровня A2 по этой схеме",
      "ru": "точный перевод на русский"
    }
  ],
  "examples": [
    {
      "en": "живое понятное предложение уровня A2 с этим правилом",
      "ru": "перевод на русский",
      "note": "очень короткое пояснение (2–5 слов, почему именно эта форма)"
    }
  ],
  "contrast": {
    "bad": "типичная калька с русского на английском",
    "good": "как говорят естественно",
    "why": "1 предложение почему"
  },
  "points": ["короткий практичный нюанс 1", "короткий нюанс 2", "если есть формы V2/V3 или порядок слов — краткая памятка 3"],
  "vocab": [
    {
      "en": "СОВЕРШЕННО НОВОЕ повседневное отдельное слово ИЛИ живая связка/фразовый глагол (A2+–B1), которого НЕТ в чёрном списке",
      "ru": "краткий естественный перевод на русском",
      "example": "1 живое предложение-пример на английском с этим словом и правилом Unit ${unitMeta.id}"
    }
  ],
  "warmups": ["русская фраза 1", "русская фраза 2", "русская фраза 3"],
  "dialogue": {
    "scenario": "живая жизненная ситуация (1 предложение, НЕ про универ или зал)",
    "openingLine": "естественная первая реплика собеседника на простом и живом английском уровня A2 (1–2 коротких понятных предложения, без сложных слов уровня B2)",
    "goalLabel": "КОРОТКАЯ конкретная задача на русском до 52 символов (напр.: Задай 3 вопроса с Are/Is ... -ing?)",
    "grammarFocus": "grammar focus description in English",
    "targetCount": 3
  }
}
Дай ровно 3 объекта в builders (обычно +, −, ? или 3 ключевых случая), 4 живых понятных примера уровня A2 в examples, 2–3 практичных пункта в points, и 6 СВЕЖИХ неповторяющихся пунктов в vocab (по темам: ${freshThemes}, 4 повседневных отдельных слова уровня A2+–B1 БЕЗ книжной/пафосной лексики вроде overjoyed, furious, astonished, delighted, dreadful и 2 разговорные фразы).`;

  const res = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: `${refresh ? 'Обнови заново' : 'Сгенерируй'} Unit ${unitMeta.id}: ${unitMeta.title} (${unitMeta.ru}). Все 6 позиций в vocab должны быть 100% новыми и подходить для диалога по этому юниту.` }] }],
    jsonMode: true,
    temperature: refresh ? 0.85 : 0.78,
    tier: 'fast'
  });
  const data = res.json;
  if (data) {
    let uniqueVocab = dedupeVocabItems(data.vocab || [], used.list, 6);
    if (uniqueVocab.length < 3) {
      try {
        const extra = await generateFreshUnitVocab(unitMeta, {
          count: 3 - uniqueVocab.length,
          excludeItems: [...(previousContent?.vocab || []), ...uniqueVocab],
          formula: data.formula || ''
        });
        uniqueVocab = [...uniqueVocab, ...extra];
      } catch {
        // Keep whatever unique items we already got
      }
    }
    data.vocab = pickVocabMix3(uniqueVocab);
  }
  return data;
}

// Быстрая генерация подборки из 5 новых слов и живых фраз (A2+–B1) для словаря и карточек
export async function generateVocabPack(existingEnList = []) {
  const used = collectUsedVocab(existingEnList);
  const skip = used.list.slice(0, 260).join(', ');
  const freshThemes = pickFreshThemes(Date.now());

  const systemInstruction = `Ты преподаватель живого современного английского. Подбери 8 СОВЕРШЕННО НОВЫХ полезных единиц уровня A2+ / B1 для расширения активного словаря ученика (темы на этот раз: ${freshThemes}):
- 4 сильных ОТДЕЛЬНЫХ СЛОВА (живые глаголы, прилагательные, наречия или существительные);
- 4 живые разговорные ФРАЗЫ / фразовых глагола / устойчивых связки.
${profileContext({ includeActiveVocab: false })}
Правила:
- Выбирай лексику именно из тем "${freshThemes}" (разнообразная повседневная жизнь — НЕ универ и зал!).
- Учитывай частые лексические пробелы ученика (предлоги, глаголы движения, устойчивые коллокации).
- СТРОГО ЗАПРЕЩЕНО повторять или давать варианты/синонимы этих уже сохранённых/виденных слов и фраз: ${skip || 'пока пусто'}.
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
    contents: [{ role: 'user', parts: [{ text: `Собери 8 абсолютно новых английских слов и фраз по темам: ${freshThemes}.` }] }],
    jsonMode: true,
    temperature: 0.9,
    tier: 'fast'
  });
  const raw = res.json?.items || [];
  return dedupeVocabItems(raw, used.list, 5);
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

export async function evaluateVocabSentence(item, userSentence, unitRule = null) {
  const ruleBlock = unitRule
    ? `\n2. Применил ли ученик в этом предложении правило Unit ${unitRule.id} (${unitRule.title}${unitRule.ru ? ` — ${unitRule.ru}` : ''}${unitRule.formula ? `; формула: ${unitRule.formula}` : ''})? Если ученик написал предложение вообще в другой грамматической конструкции и не применил правило юнита — "usedRule": false, "passed": false, и в "better" покажи естественный вариант его же мысли именно по правилу Unit ${unitRule.id}.`
    : '';

  const systemInstruction = `Ты преподаватель английского. Ученик изучает слово/фразу "${item.en}" (перевод: "${item.ru}") и сам составил с ней предложение на английском.${unitRule ? ` Это слово из Unit ${unitRule.id} (${unitRule.title}), поэтому нужно одновременно отработать и это слово, и правило юнита.` : ''}
${profileContext({ includeActiveVocab: false })}
Проверь честно:
1. Употребил ли ученик именно целевое слово или фразу "${item.en}"? Допускаются любые верные грамматические формы (прошедшее время, -s/-ed/-ing, замена someone/something/one's на конкретное слово, например "made up my mind" для "make up one's mind"). Если целевого слова/фразы нет в предложении или оно написано по-русски — "usedTarget": false, "passed": false.${ruleBlock}
${unitRule ? '3' : '2'}. Естественно ли оно употреблено по смыслу и грамматике? Если смысл неверный или грубая ошибка в конструкции/предлоге — "passed": false. Если целевое слово${unitRule ? ' и правило юнита' : ''} применены верно и фраза понятна (мелкие шероховатости вроде артикля или запятой мягко поправь в better) — "passed": true.

Верни строго JSON:
{
  "usedTarget": true/false,
  "usedRule": true/false,
  "passed": true/false,
  "better": "естественный английский вариант предложения ученика${unitRule ? ` по правилу Unit ${unitRule.id}` : ''} (или короткий пример с этим словом, если оно не использовано)",
  "feedbackRu": "1–2 коротких ясных предложения на русском: что хорошо и что поправить"
}`;

  const res = await callGemini({
    systemInstruction,
    contents: [{
      role: 'user',
      parts: [{
        text: `Целевое слово/фраза: "${item.en}" (${item.ru})${unitRule ? `\nПравило юнита: Unit ${unitRule.id} · ${unitRule.title}${unitRule.formula ? ` (${unitRule.formula})` : ''}` : ''}\nПредложение ученика: "${userSentence}"`
      }]
    }],
    jsonMode: true,
    temperature: 0.25,
    tier: 'fast'
  });
  const data = res.json || {};
  const usedTarget = Boolean(data.usedTarget);
  const usedRule = unitRule ? (data.usedRule !== false) : true;
  return {
    usedTarget,
    usedRule,
    passed: Boolean(data.passed) && usedTarget && usedRule,
    better: String(data.better || '').trim(),
    feedbackRu: String(data.feedbackRu || '').trim()
  };
}
