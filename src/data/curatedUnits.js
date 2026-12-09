// Выверенный стартовый пул из 18 ключевых юнитов Красного Мёрфи (A1–A2)
// Обновление пула по отчёту пользователя происходит в этом файле (прогресс в IndexedDB не затрагивается)

export const CURATED_UNITS = {
  1: {
    checkPromptRu: 'Он сегодня не на паре, он дома.',
    essence: 'В русском связка «есть» опускается, в английском без am / is / are предложение ломается.',
    formula: 'I am · he/she/it is · you/we/they are',
    contrast: {
      bad: 'He not at the lecture today, he at home.',
      good: "He isn't at the lecture today, he's at home.",
      why: 'Прилагательные, места и состояния всегда требуют форму to be.'
    },
    points: [
      'В живой речи почти всегда используют сокращения: I’m, he’s, it’s, aren’t, isn’t.',
      'С возрастом и состояниями тоже нужен to be: I’m 18, I’m tired, I’m late.'
    ],
    warmups: [
      'Мне 18, я студент первого курса.',
      'Сегодня в аудитории довольно холодно.',
      'Мои одногруппники ещё не готовы к тесту.'
    ],
    dialogue: {
      scenario: 'Знакомство с новым студентом перед парой в коридоре.',
      openingLine: "Hey, are you in the second group too? I'm Alex — is this room 746?",
      goalLabel: 'Использовать am / is / are без пропусков',
      grammarFocus: 'am / is / are (positive, negative, questions)',
      targetCount: 3
    }
  },

  2: {
    checkPromptRu: 'Ты сейчас в кампусе или ещё дома?',
    essence: 'В вопросах с am / is / are глагол просто выносится вперёд. Главное — НЕ использовать Are/Is с глаголами действия (know, go, like).',
    formula: '(Wh-слово) + Am / Is / Are + Подлежащее + ...? (БЕЗ глагола действия!)',
    contrast: {
      bad: 'Are you know what is next a class? / Are your friends on workout?',
      good: 'Is the next class physics? / Are your friends at the gym today?',
      why: 'С know нужен Do (Do you know?), а для «на тренировке» говорят at the gym / at training (не on workout).'
    },
    points: [
      'Если в вопросе есть действие (know, work, go) — это Do/Does (Unit 7), а не Are.',
      'В коротких положительных ответах сокращать нельзя: Yes, I am / Yes, he is (не Yes, I’m).'
    ],
    warmups: [
      'Сколько стоит этот абонемент в зал?',
      'Твой друг сейчас в зале или дома?',
      'Следующая пара — физика или математика?'
    ],
    dialogue: {
      scenario: 'Уточняешь у одногруппника перед парой расписание, аудиторию и планы на вечер.',
      openingLine: "Hey! Are you ready for the physics class, or are you still half asleep?",
      goalLabel: 'Задавать чистые вопросы с am / is / are (без Are you know)',
      grammarFocus: 'am/is/are questions vs avoiding Are + action verb',
      targetCount: 3
    }
  },

  3: {
    checkPromptRu: 'Сейчас еду в метро на математику, скоро буду.',
    essence: 'Present Continuous описывает то, что происходит прямо в момент речи или в текущий временный период.',
    formula: 'am / is / are + V-ing',
    contrast: {
      bad: 'I go on the metro to math class right now.',
      good: "I'm taking the metro to math class right now.",
      why: 'Для действия «прямо сейчас» нужен Continuous, а не Present Simple.'
    },
    points: [
      'Не забывай вспомогательный глагол: не «I working», а «I’m working».',
      'Также подходит для временных процессов: «I’m preparing for finals this week».'
    ],
    warmups: [
      'Я сейчас сижу в библиотеке и делаю химию.',
      'Почему ты не слушаешь? Преподаватель объясняет важную тему.',
      'На этой неделе я готовлюсь к лабораторной.'
    ],
    dialogue: {
      scenario: 'Приятель пишет тебе посреди дня и спрашивает, чем ты занят прямо сейчас.',
      openingLine: "Hey! What are you doing right now? I'm grabbing coffee before my next class.",
      goalLabel: 'Применить Present Continuous в речи',
      grammarFocus: 'Present Continuous (am/is/are + -ing) for current actions',
      targetCount: 3
    }
  },

  5: {
    checkPromptRu: 'Мой сосед по группе обычно ходит в зал вечером, но он не любит бегать.',
    essence: 'Present Simple — для регулярных привычек, расписания и постоянных фактов. Главная ловушка — окончание -s для he/she/it.',
    formula: 'I/you/we/they + V · he/she/it + V-s · don’t / doesn’t',
    contrast: {
      bad: 'My classmate usually go to the gym, but he don’t like running.',
      good: "My classmate usually goes to the gym, but he doesn't like running.",
      why: 'Для третьего лица единственного числа обязательно -s в утверждении и doesn’t в отрицании.'
    },
    points: [
      'После doesn’t окончание -s у основного глагола исчезает: he doesn’t work (не works).',
      'Маркеры: usually, always, often, every week, on Mondays.'
    ],
    warmups: [
      'Первая пара в понедельник начинается в девять.',
      'Он не понимает эту тему, поэтому спрашивает преподавателя.',
      'Я обычно добираюсь до вуза около сорока минут.'
    ],
    dialogue: {
      scenario: 'Обсуждаете со знакомым обычный учебный график и привычки на неделе.',
      openingLine: 'What does your usual weekday look like? Do you wake up early for your classes?',
      goalLabel: 'Чистый Present Simple (включая 3-е лицо и отрицания)',
      grammarFocus: 'Present Simple including 3rd person -s, does/doesn’t, don’t',
      targetCount: 3
    }
  },

  6: {
    checkPromptRu: 'Мой друг обычно не пьёт кофе по утрам и не ходит в зал по понедельникам.',
    essence: 'Отрицание в Present Simple строится строго через don’t / doesn’t + ЧИСТЫЙ глагол (V1). После don’t/doesn’t НИКОГДА не ставится to и нет окончания -s.',
    formula: "I/you/we/they + don't + V1 · he/she/it + doesn't + V1 (БЕЗ to и БЕЗ -s!)",
    contrast: {
      bad: "I don't to go to the gym on Mondays. / He doesn't drinks coffee.",
      good: "I don't go to the gym on Mondays. / He doesn't drink coffee.",
      why: 'После don’t и doesn’t идёт голый глагол в первой форме: без частицы to и без -s.'
    },
    points: [
      '«Ходить в зал» — всегда go to the gym (НЕ visit to the workout).',
      '«Утром / днём / вечером» — in the morning / in the afternoon / in the evening (предлог in, не to).'
    ],
    warmups: [
      'Я обычно не пью кофе вечером.',
      'Она не живёт рядом с университетом.',
      'Он не ходит в зал, когда у него много пар.'
    ],
    dialogue: {
      scenario: 'Обсуждаете привычки, что ты и твои друзья обычно НЕ делаете в учебные дни.',
      openingLine: "I drink way too much coffee before morning lectures. What about you — are there things you never do on weekdays?",
      goalLabel: 'Чистые отрицания don’t / doesn’t + V1 без лишнего to',
      grammarFocus: 'Present Simple negatives (don’t / doesn’t + bare infinitive, no extra to)',
      targetCount: 3
    }
  },

  7: {
    checkPromptRu: 'Ты знаешь, какая у нас следующая пара, и во сколько она начинается?',
    essence: 'Главный переключатель английского: если в вопросе есть действие (know, go, study, play) — начинай с Do / Does, а НЕ с Are / Is.',
    formula: '(Wh-слово) + Do / Does + Подлежащее + V1? (БЕЗ to и БЕЗ -s!)',
    contrast: {
      bad: 'Are you know what is my next a class?',
      good: 'Do you know what our next class is?',
      why: 'know — глагол действия, поэтому вопрос требует Do (не Are). А после my/our артикль a не ставится.'
    },
    points: [
      'Проверяй себя за секунду: есть действие → Do/Does; нет действия (кто/какой/где) → Am/Is/Are.',
      'С he/she/it ставим Does, а глагол остаётся чистым: Does she have classes tomorrow?'
    ],
    warmups: [
      'Ты знаешь, в какой аудитории у нас физика?',
      'Твой друг ходит в тот же зал?',
      'Во сколько ты обычно освобождаешься после пар?'
    ],
    dialogue: {
      scenario: 'Расспрашиваешь нового знакомого из другой группы про его график, зал и учёбу.',
      openingLine: "Hey, I'm in group 1 — ask me anything about our schedule or professors if you want, I'll ask about yours too.",
      goalLabel: 'Задавать вопросы с Do / Does (не путая с Are)',
      grammarFocus: 'Present Simple questions with Do / Does vs Am / Is / Are',
      targetCount: 3
    }
  },

  8: {
    checkPromptRu: 'Обычно я езжу на метро, но сегодня иду пешком.',
    essence: 'Главный контраст настоящего времени: постоянная привычка (Simple) против того, что происходит именно сегодня/сейчас (Continuous).',
    formula: 'Usually I do (факт/привычка) vs Today I’m doing (сейчас/временно)',
    contrast: {
      bad: 'Usually I am taking the metro, but today I walk.',
      good: "Usually I take the metro, but today I'm walking.",
      why: 'Привычка — всегда Simple; разовое исключение сегодня — Continuous.'
    },
    points: [
      'Глаголы состояния (know, want, understand, like, need, believe) почти никогда не ставятся в -ing.',
      'Спрашивай себя: это вообще по жизни (Simple) или конкретно сейчас (Continuous)?'
    ],
    warmups: [
      'Я не пью кофе по вечерам, но сейчас мне нужно закончить проект.',
      'Ты понимаешь, что он сейчас объясняет?',
      'Обычно я тренируюсь три раза в неделю, но на этой неделе отдыхаю.'
    ],
    dialogue: {
      scenario: 'Собеседник спрашивает про твой обычный режим и что на этой неделе идёт не как обычно.',
      openingLine: "How's your week going? Are you following your normal routine, or is something different today?",
      goalLabel: 'Правильно разделять Simple и Continuous',
      grammarFocus: 'Contrast between Present Simple (habits/stative verbs) and Present Continuous (now/temporary)',
      targetCount: 3
    }
  },

  11: {
    checkPromptRu: 'Вчера я не пошёл в зал, потому что было много пар.',
    essence: 'Past Simple — для завершённых событий в прошлом (yesterday, last week). После didn’t и Did глагол всегда чистый V1 — без -ed и БЕЗ частицы to.',
    formula: 'V-ed / V2 · didn’t + V1 (БЕЗ to!) · Did + S + V1?',
    contrast: {
      bad: "Yesterday I didn't to go / didn't visit to the gym, because it was a lot of classes.",
      good: "Yesterday I didn't go to the gym because there were a lot of classes.",
      why: 'После didn’t идёт голый глагол go (без to и без visit to), а «было много пар» — there were a lot of classes.'
    },
    points: [
      'Запомни связку на автомате: go to the gym (куда) / at the gym (где). Слово visit используется без to (visit Moscow).',
      'Если в фразе названо законченное прошлое (yesterday, last Friday) — почти всегда Past Simple.'
    ],
    warmups: [
      'На прошлой неделе мы сдавали первую лабораторную по химии.',
      'Я не успел на первую пару, потому что проспал.',
      'Когда ты в последний раз был в зале?'
    ],
    dialogue: {
      scenario: 'Знакомый расспрашивает, как прошли твои последние выходные или вчерашний день.',
      openingLine: 'Hey, how was your day yesterday? Did you get everything done after classes?',
      goalLabel: 'Уверенно использовать Past Simple',
      grammarFocus: 'Past Simple (regular/irregular V2, didn’t + V1, Did questions)',
      targetCount: 3
    }
  },

  13: {
    checkPromptRu: 'Когда ты позвонил, я как раз разбирался с аналитической геометрией.',
    essence: 'Past Continuous показывает длительный фон в прошлом, на который часто накладывается короткое событие в Past Simple.',
    formula: 'was / were + V-ing',
    contrast: {
      bad: 'When you called, I studied analytical geometry.',
      good: 'When you called, I was studying analytical geometry.',
      why: 'Ты был в процессе учёбы в момент звонка — нужен длительный фон was studying.'
    },
    points: [
      'Короткое действие (прервало) = Past Simple; длинный фон = Past Continuous.',
      'Для описания атмосферы или того, чем был занят в конкретный час: At 8 pm I was training.'
    ],
    warmups: [
      'Вчера в семь вечера я ехал домой и слушал музыку.',
      'Пока мы сидели на лекции, на улице пошёл дождь.',
      'Что ты делал вчера около десяти вечера?'
    ],
    dialogue: {
      scenario: 'Обсуждаете, почему вчера не получилось созвониться или встретиться.',
      openingLine: 'I tried texting you around 6 pm yesterday. What were you doing at that time?',
      goalLabel: 'Применить Past Continuous для фона в прошлом',
      grammarFocus: 'Past Continuous (was/were + -ing) and pairing with Past Simple',
      targetCount: 3
    }
  },

  15: {
    checkPromptRu: 'Я потерял пропуск в универ, не могу пройти через турникет.',
    essence: 'Present Perfect связывает прошлое действие с результатом прямо сейчас. Важно не КОГДА это было, а ЧТО изменилось сейчас.',
    formula: 'have / has + V3',
    contrast: {
      bad: "I lost my university pass, so I can't get in.",
      good: "I've lost my university pass, so I can't get in.",
      why: 'Пропуска нет прямо сейчас — в фокусе текущий результат, а не момент потери.'
    },
    points: [
      'Если важно «что сейчас имеем в итоге» — have/has + V3.',
      'Не ставь с Present Perfect точное время в прошлом (нельзя «I’ve done it yesterday»).'
    ],
    warmups: [
      'Я наконец-то починил ноутбук, теперь он работает быстро.',
      'Она поменяла расписание, так что пара перенеслась.',
      'Мы закончили лабораторную, можем идти.'
    ],
    dialogue: {
      scenario: 'Одногруппник спрашивает о твоём прогрессе по текущим делам и заданиям в семестре.',
      openingLine: "Hey! How's the semester going so far? Have you finished all your labs for this week?",
      goalLabel: 'Применить Present Perfect для результата',
      grammarFocus: 'Present Perfect (have/has + V3) for present result',
      targetCount: 3
    }
  },

  16: {
    checkPromptRu: 'Я ещё не доделал первую часть, но уже посмотрел две лекции.',
    essence: 'Три главных спутника Present Perfect: just (только что), already (уже раньше ожидаемого), yet (ещё не / уже? в отрицании и вопросе).',
    formula: 'have just/already + V3 · haven’t + V3 ... yet · Have you + V3 ... yet?',
    contrast: {
      bad: "I didn't finish the first part yet.",
      good: "I haven't finished the first part yet.",
      why: 'С yet («ещё не») действие тянется к настоящему моменту — стандартно используется Present Perfect.'
    },
    points: [
      'just и already стоят между have и глаголом: I’ve already sent it.',
      'yet почти всегда стоит в самом конце отрицания или вопроса.'
    ],
    warmups: [
      'Я только что вышел из метро, буду через пять минут.',
      'Ты уже подготовился к завтрашней физике?',
      'Нет, я ещё не начинал.'
    ],
    dialogue: {
      scenario: 'Переписываетесь с другом перед контрольной или общими планами на вечер.',
      openingLine: "I've just got home from classes. Have you started preparing for the math test yet?",
      goalLabel: 'Использовать just, already и yet в Present Perfect',
      grammarFocus: 'Present Perfect with just, already, and yet',
      targetCount: 3
    }
  },

  18: {
    checkPromptRu: 'Я учусь в этом университете уже два месяца.',
    essence: 'Если действие началось в прошлом и ВСЁ ЕЩЁ длится сейчас, в английском нельзя использовать Present Simple — нужен Present Perfect.',
    formula: 'have / has + V3 / been + ... + for (период) / since (точка старта)',
    contrast: {
      bad: 'I study at this university for two months already.',
      good: 'I have studied at this university for two months.',
      why: 'Русское «учусь уже...» в английском всегда требует Perfect, если указана длительность.'
    },
    points: [
      'for = отрезок времени (for three weeks, for two years).',
      'since = момент начала (since September, since Monday, since 2024).'
    ],
    warmups: [
      'Я хожу в этот зал уже полгода.',
      'Мы знакомы с ним с первого сентября.',
      'Как давно ты учишь английский?'
    ],
    dialogue: {
      scenario: 'Новый знакомый интересуется твоей учёбой, залом и хобби — как давно ты этим занимаешься.',
      openingLine: "You seem pretty settled in already. How long have you lived in Moscow, and how long have you been at your uni?",
      goalLabel: 'Использовать Present Perfect с for / since',
      grammarFocus: 'Present Perfect with How long, for, and since for ongoing duration',
      targetCount: 3
    }
  },

  20: {
    checkPromptRu: 'На этой неделе я был в зале три раза, а на прошлой неделе вообще не ходил.',
    essence: 'Открытый период (today, this week, ever) — Present Perfect. Закрытый законченный период (yesterday, last week, in 2023) — Past Simple.',
    formula: 'Finished time → Past Simple · Unfinished time / no time → Present Perfect',
    contrast: {
      bad: 'Last week I have been to the gym twice.',
      good: 'Last week I went to the gym twice.',
      why: 'Last week уже закончилась — время закрыто, значит только Past Simple.'
    },
    points: [
      'Неделя ещё не кончилась → This week I’ve trained twice.',
      'Сразу после вопроса Have you ever...? детали («когда, где») переходят в Past Simple.'
    ],
    warmups: [
      'Я никогда не был в Лондоне, но прошлым летом ездил в Питер.',
      'Сегодня я ещё не обедал, хотя позавтракал в восемь.',
      'Когда ты закончил школу?'
    ],
    dialogue: {
      scenario: 'Разговор о поездках, опыте и том, как прошла прошлая неделя в сравнении с текущей.',
      openingLine: "How's your week been so far compared to last week? Have you had more free time?",
      goalLabel: 'Чётко различать Present Perfect и Past Simple',
      grammarFocus: 'Choosing accurately between Present Perfect (unfinished/result) and Past Simple (finished past time)',
      targetCount: 3
    }
  },

  21: {
    checkPromptRu: 'Эту аудиторию обычно закрывают после шести.',
    essence: 'Пассивный залог нужен, когда важнее сам объект или результат, а не кто именно выполняет действие.',
    formula: 'am / is / are / was / were + V3',
    contrast: {
      bad: 'This room usually closes by the staff after six.',
      good: 'This room is usually closed after six.',
      why: 'Комната не закрывает сама себя — действие совершается над ней (be + V3).'
    },
    points: [
      'Русские безличные фразы («говорят», «проводят», «сделали») часто переводятся пассивом.',
      'Исполнитель вводится через by только если он действительно важен.'
    ],
    warmups: [
      'Лабораторные работы проверяют каждую пятницу.',
      'Это здание построили в прошлом веке.',
      'Нас попросили сдать отчёт до понедельника.'
    ],
    dialogue: {
      scenario: 'Рассказываешь знакомому, как устроен учебный процесс, экзамены и правила в твоём вузе.',
      openingLine: 'How are exams and labs usually graded at your university? Is most of the work checked online?',
      goalLabel: 'Применить Passive Voice (present / past)',
      grammarFocus: 'Passive Voice (am/is/are/was/were + V3)',
      targetCount: 3
    }
  },

  26: {
    checkPromptRu: 'После пар я собираюсь пойти в зал, а вечером разберусь с информатикой.',
    essence: 'be going to — для уже принятых планов на ближайшее будущее. Главная ловушка — нельзя забывать am / is / are перед going to!',
    formula: "I'm / he's / we're + going to + V1 (НЕ I going to!)",
    contrast: {
      bad: 'I going to visit to the workout after classes.',
      good: "I'm going to go to the gym after classes.",
      why: 'Перед going to всегда нужен am/is/are (I’m going to), а «пойти на тренировку» — go to the gym (или work out).'
    },
    points: [
      'will оставляй для спонтанных решений прямо в момент речи («Ладно, напишу» → I’ll text you).',
      'Можно говорить короче: I’m going to work out after classes (work out — глагол «тренироваться»).'
    ],
    warmups: [
      'На выходных я собираюсь хорошо выспаться и доделать графику.',
      'Ты собираешься идти на первую пару завтра?',
      'Похоже, контрольная будет сложной.'
    ],
    dialogue: {
      scenario: 'Обсуждаете планы на вечер после пар и на ближайшие выходные.',
      openingLine: "It's almost the end of the day — what are you going to do after your last class?",
      goalLabel: 'Использовать going to для планов и намерений',
      grammarFocus: 'be going to + V1 for plans/intentions vs spontaneous will',
      targetCount: 3
    }
  },

  29: {
    checkPromptRu: 'Может быть, я задержусь в вузе, поэтому не жди меня.',
    essence: 'might — самый естественный и короткий способ сказать «возможно / может быть» вместо тяжёлого «maybe I will».',
    formula: 'subject + might (not) + V1',
    contrast: {
      bad: 'Maybe I will stay late at uni, maybe I will not go to the gym.',
      good: "I might stay late at uni, so I might not go to the gym.",
      why: 'might + V1 сразу звучит живо и по-взрослому, без повторения maybe will.'
    },
    points: [
      'После might никогда не ставится to и нет окончания -s (he might come).',
      'Отрицание: might not (сокращение mightn’t почти не используется).'
    ],
    warmups: [
      'Возможно, завтра пойдёт дождь, возьми куртку.',
      'Он может опоздать из-за пробок.',
      'Я, возможно, не успею сделать это сегодня вечером.'
    ],
    dialogue: {
      scenario: 'Строите гибкие планы на неделю — пока не всё точно известно.',
      openingLine: 'Do you already know what you’re doing this Friday evening, or is it still up in the air?',
      goalLabel: 'Использовать might / might not естественно',
      grammarFocus: 'might / might not + V1 for possibility',
      targetCount: 3
    }
  },

  30: {
    checkPromptRu: 'Я забыл пропуск дома и сейчас не могу зайти в корпус.',
    essence: 'После can / can’t / could ВСЕГДА стоит чистый глагол (V1) — без окончания -ing, без -s и без частицы to.',
    formula: "can / can't / could / couldn't + V1 (БЕЗ -ing и БЕЗ to!)",
    contrast: {
      bad: "I can't visiting now. / Can you to help me?",
      good: "I can't get in right now. / Can you help me?",
      why: 'Модальные глаголы не терпят -ing и to после себя: только чистая базовая форма (get in, go, help, tell).'
    },
    points: [
      '«Расскажи о себе» = Can you tell me about yourself? (с me about).',
      'В прошлом используй could / couldn’t: Yesterday I couldn’t go to the gym.'
    ],
    warmups: [
      'Я не могу найти свой пропуск, ты можешь подождать меня у входа?',
      'Вчера я не смог пойти на тренировку из-за пар.',
      'Можешь рассказать мне немного о себе?'
    ],
    dialogue: {
      scenario: 'Выручаете друг друга с одногруппником в мелких накладках перед парой.',
      openingLine: "Hey, I'm running late — can you save me a seat in the lecture hall?",
      goalLabel: 'Чисто использовать can / can’t / could + V1 без -ing',
      grammarFocus: 'can / can’t / could / couldn’t + bare infinitive (no -ing, no to)',
      targetCount: 3
    }
  },

  31: {
    checkPromptRu: 'Тебе не обязательно приходить к девяти, первая пара отменилась.',
    essence: 'Критическая разница: mustn’t = «строго запрещено», а «не нужно / не обязательно» — это don’t have to / don’t need to.',
    formula: "must / have to (надо) · mustn't (нельзя!) · don't have to / don't need to (не обязательно)",
    contrast: {
      bad: "You mustn't come at nine, the first class was cancelled.",
      good: "You don't have to come at nine, the first class was cancelled.",
      why: 'mustn’t означает запрет, а не отсутствие необходимости.'
    },
    points: [
      'В прошедшем времени вместо must всегда используется had to.',
      'Для внешних правил и расписания в речи чаще говорят have to, чем must.'
    ],
    warmups: [
      'В лаборатории нельзя снимать очки.',
      'Мне не нужно вставать рано в субботу — пар нет.',
      'Вчера мне пришлось переделывать чертёж.'
    ],
    dialogue: {
      scenario: 'Обсуждаете правила сдачи лабораторных и свободу графика в семестре.',
      openingLine: 'Are attendance rules strict in your classes, or are there lectures you don’t really have to attend?',
      goalLabel: 'Точно разделять mustn’t и don’t have to',
      grammarFocus: 'must / have to / mustn’t vs don’t have to / don’t need to',
      targetCount: 3
    }
  },

  38: {
    checkPromptRu: 'Вчера в универе было много пар, а в зале почти не было людей.',
    essence: 'Когда говорим, что где-то что-то БЫЛО или ЕСТЬ (наличие), в английском НЕ говорят «it was a lot of...» — нужна конструкция there was / there were.',
    formula: 'there was + ед.ч. · there were + мн.ч. · Was/Were there...?',
    contrast: {
      bad: 'Yesterday it was a lot of classes at university.',
      good: 'Yesterday there were a lot of classes at university.',
      why: 'Для факта наличия («было много пар / было мало времени») всегда используется there was (ед.ч.) или there were (мн.ч.).'
    },
    points: [
      'Множественное число (classes, people, problems) → строго there were.',
      'Неисчисляемое или одно (a problem, a lot of work, no time) → there was.'
    ],
    warmups: [
      'На лекции было очень много студентов.',
      'Вчера не было времени зайти в зал.',
      'На контрольной были сложные задачи?'
    ],
    dialogue: {
      scenario: 'Делишься впечатлениями о вчерашнем учебном дне и походе в зал.',
      openingLine: 'How was campus yesterday? Was it crowded, or was it a quiet day?',
      goalLabel: 'Использовать there was / there were вместо it was',
      grammarFocus: 'there was / there were (positive, negative, questions) vs it was',
      targetCount: 3
    }
  },

  65: {
    checkPromptRu: 'Он отличный преподаватель и объясняет всё понятно.',
    essence: 'В английском исчисляемое существительное в единственном числе почти никогда не ходит «голым» — перед ним нужен a/an (или my/this/the).',
    formula: 'a + согласный звук · an + гласный звук (an hour, a university!)',
    contrast: {
      bad: 'He is great teacher and explains everything clearly.',
      good: 'He is a great teacher and explains everything clearly.',
      why: 'Профессии, характеристики и любой один предмет из многих требуют a/an.'
    },
    points: [
      'Выбор a/an зависит от ЗВУКА, а не буквы: a university [ju:], an hour [aʊə].',
      'После my / your / his / this артикль a НИКОГДА не ставится: my next class (не my next a class!).'
    ],
    warmups: [
      'Мне нужен новый рюкзак для ноутбука.',
      'Это заняло у меня почти час.',
      'Я учусь в техническом университете.'
    ],
    dialogue: {
      scenario: 'Рассказываешь про свой вуз, любимого преподавателя и то, что недавно купил или хочешь купить.',
      openingLine: 'What kind of university do you go to, and what’s a typical day there like for you?',
      goalLabel: 'Не пропускать артикль a / an перед существительными',
      grammarFocus: 'Indefinite articles a / an (including sound rules and professions)',
      targetCount: 3
    }
  },

  69: {
    checkPromptRu: 'Я купил новую книгу по математике. Книга оказалась очень понятной.',
    essence: 'a/an — любой, один из многих (упоминаем впервые). the — конкретный, о котором оба собеседника точно знают.',
    formula: 'a/an (впервые / любой) → the (конкретный / уже известный / единственный)',
    contrast: {
      bad: 'Can you close a window? And after classes I want to go to gym.',
      good: 'Can you close the window? And after classes I want to go to the gym.',
      why: 'Понятно, о каком окне речь, а с gym в значении «зал» закреплён артикль the.'
    },
    points: [
      'Первый раз называешь предмет → a/an; говоришь про него снова → the.',
      'Устойчивые места: go to the gym, take the metro, at the university / at uni.'
    ],
    warmups: [
      'Преподаватель дал нам сложную задачу, но я решил задачу за десять минут.',
      'После пар я иду в зал рядом с домом.',
      'Закрой, пожалуйста, дверь — в коридоре шумно.'
    ],
    dialogue: {
      scenario: 'Обсуждаете конкретные вещи вокруг: зал, транспорт, аудитории и учебные материалы.',
      openingLine: 'Do you usually go to the gym near your home or close to the university?',
      goalLabel: 'Осознанно выбирать a/an и the',
      grammarFocus: 'Contrast between a/an and the in natural conversation',
      targetCount: 3
    }
  },

  99: {
    checkPromptRu: 'Если я закончу лабу пораньше, я пойду на тренировку.',
    essence: 'Главная ошибка русскоязычных в 1-м условном: после if/when НЕ ставится will, хотя по-русски звучит будущее время.',
    formula: 'If + Present Simple, ... will / can / might + V1',
    contrast: {
      bad: 'If I will finish the lab early, I will go to the gym.',
      good: "If I finish the lab early, I'll go to the gym.",
      why: 'Внутри условия (после if) используется Present Simple, а will остаётся только в результате.'
    },
    points: [
      'То же правило работает с when, before, after, as soon as: When I get home, I’ll text you.',
      'Части можно менять местами: I’ll go to the gym if I finish early (тогда запятая не нужна).'
    ],
    warmups: [
      'Если завтра будет плохая погода, я поеду на метро.',
      'Я напишу тебе, как только выйду с пары.',
      'Если ты не выспишься, на математике будет тяжело.'
    ],
    dialogue: {
      scenario: 'Обсуждаете разные сценарии на эту неделю — что будешь делать, если освободишься раньше или если завалят задачами.',
      openingLine: 'What will you do if your last class gets cancelled tomorrow?',
      goalLabel: 'Строить If-фразы без will после if',
      grammarFocus: 'First Conditional (If + Present Simple, will/might/can + V1)',
      targetCount: 3
    }
  },

  103: {
    checkPromptRu: 'В понедельник у нас пара в девять утра, а сессия будет в январе.',
    essence: 'Пирамида предлогов времени от точного к крупному: at (часы/момент) → on (дни и даты) → in (месяцы, годы, части дня).',
    formula: 'at 9:00 / at night · on Monday / on May 5th · in January / in the morning',
    contrast: {
      bad: 'In Monday we have math at the morning, and exams are on January.',
      good: 'On Monday we have math in the morning, and exams are in January.',
      why: 'Дни недели всегда с on; утро/день/вечер и месяцы — с in; точное время — с at.'
    },
    points: [
      'Исключение: at night, at the weekend (UK) / on the weekend (US).',
      'Перед this / next / last / every предлог НЕ ставится: next Monday (не on next Monday).'
    ],
    warmups: [
      'Мы встречаемся в пятницу в шесть вечера.',
      'Я лучше соображаю утром, а тренируюсь вечером.',
      'В следующем месяце у нас начнётся зачётная неделя.'
    ],
    dialogue: {
      scenario: 'Обсуждаете расписание недели, время пар, сессию и когда тебе удобнее заниматься.',
      openingLine: 'When do you usually have your earliest classes, and what time of day do you focus best?',
      goalLabel: 'Точно использовать at / on / in со временем',
      grammarFocus: 'Time prepositions at / on / in (and no preposition with next/this/last)',
      targetCount: 3
    }
  }
};

export const CURATED_UNIT_IDS = Object.keys(CURATED_UNITS).map(Number).sort((a, b) => a - b);
