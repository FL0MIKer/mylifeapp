// Выверенный стартовый пул из 23 ключевых юнитов Красного Мёрфи (A1–A2)
// Обновление пула по отчёту пользователя происходит в этом файле (прогресс в IndexedDB не затрагивается)

export const CURATED_UNITS = {
  1: {
    essence: 'В русском связка «есть» опускается, в английском без am / is / are предложение ломается.',
    formula: 'I am · he/she/it is · you/we/they are',
    builders: [
      {
        sign: '+',
        pattern: "I'm / he's / she's / it's / we're / they're + кто / какой / где",
        en: "I'm ready, and my phone is on the desk.",
        ru: 'Я готов, а мой телефон на столе.'
      },
      {
        sign: '−',
        pattern: "I'm not · isn't · aren't + ...",
        en: "He isn't busy right now.",
        ru: 'Он сейчас не занят.'
      },
      {
        sign: '?',
        pattern: 'Am / Is / Are + подлежащее + ...?',
        en: 'Are you tired after the workout?',
        ru: 'Ты устал после тренировки?'
      }
    ],
    examples: [
      {
        en: "The coffee shop isn't open yet.",
        ru: 'Кофейня ещё не открыта.',
        note: 'состояние объекта — нужно is / isn’t'
      },
      {
        en: "We're late for the movie, let's hurry.",
        ru: 'Мы опаздываем в кино, давай быстрее.',
        note: '«опаздывать» = be late'
      },
      {
        en: "It's pretty cold outside today.",
        ru: 'Сегодня на улице довольно холодно.',
        note: 'о погоде всегда It is'
      },
      {
        en: 'My headphones are in my backpack.',
        ru: 'Мои наушники в рюкзаке.',
        note: 'место предмета — are для мн.ч.'
      }
    ],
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
    essence: 'В вопросах с am / is / are глагол просто выносится вперёд. Главное — НЕ использовать Are/Is с глаголами действия (know, go, like).',
    formula: '(Wh-слово) + Am / Is / Are + Подлежащее + ...? (БЕЗ глагола действия!)',
    builders: [
      {
        sign: '?',
        pattern: 'Am / Is / Are + подлежащее + какой / где?',
        en: 'Is your laptop heavy?',
        ru: 'Твой ноутбук тяжёлый?'
      },
      {
        sign: 'Wh?',
        pattern: 'Where / Why / How / What + is / are + подлежащее?',
        en: 'Where is the nearest metro station?',
        ru: 'Где ближайшая станция метро?'
      },
      {
        sign: '!',
        pattern: 'Короткий ответ: Yes, I am · No, he isn’t (НЕ Yes, I’m!)',
        en: 'Are you free? — Yes, I am.',
        ru: 'Ты свободен? — Да.'
      }
    ],
    examples: [
      {
        en: 'How much is a monthly gym pass?',
        ru: 'Сколько стоит месячный абонемент в зал?',
        note: 'вопрос о цене через is'
      },
      {
        en: 'Why are the streets so empty today?',
        ru: 'Почему улицы сегодня такие пустые?',
        note: 'прилагательное empty — значит are'
      },
      {
        en: 'Are your friends at the cafe already?',
        ru: 'Твои друзья уже в кафе?',
        note: 'вопрос о месте без действия'
      }
    ],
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
    essence: 'Present Continuous описывает то, что происходит прямо в момент речи или в текущий временный период.',
    formula: 'am / is / are + V-ing',
    builders: [
      {
        sign: '+',
        pattern: "I'm / he's / we're + V-ing",
        en: "I'm walking home right now.",
        ru: 'Я сейчас иду домой пешком.'
      },
      {
        sign: '−',
        pattern: "I'm not / isn't / aren't + V-ing",
        en: "She isn't working today.",
        ru: 'Она сегодня не работает.'
      },
      {
        sign: '?',
        pattern: '(Wh-) + am / is / are + кто + V-ing?',
        en: 'What are you listening to?',
        ru: 'Что ты слушаешь?'
      }
    ],
    examples: [
      {
        en: "Wait a second, I'm putting on my jacket.",
        ru: 'Подожди секунду, я надеваю куртку.',
        note: 'действие прямо сейчас'
      },
      {
        en: "I'm reading a great sci-fi book this week.",
        ru: 'На этой неделе я читаю классную фантастику.',
        note: 'временный процесс сейчас'
      },
      {
        en: "Why aren't you eating? Are you okay?",
        ru: 'Почему ты не ешь? Всё нормально?',
        note: 'отрицательный вопрос сейчас'
      },
      {
        en: "They're fixing the road near my house.",
        ru: 'Они чинят дорогу рядом с моим домом.',
        note: 'идёт ремонт в эти дни'
      }
    ],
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
    essence: 'Present Simple — для регулярных привычек, расписания и постоянных фактов. Главная ловушка — окончание -s для he/she/it.',
    formula: 'I/you/we/they + V · he/she/it + V-s · don’t / doesn’t',
    builders: [
      {
        sign: '+',
        pattern: 'I/you/we/they + V1 · he/she/it + V-s/-es',
        en: 'He wakes up at seven on weekdays.',
        ru: 'По будням он просыпается в семь.'
      },
      {
        sign: '−',
        pattern: "don't / doesn't + чистый глагол V1 (без -s!)",
        en: "She doesn't drink sweet tea.",
        ru: 'Она не пьёт сладкий чай.'
      },
      {
        sign: '?',
        pattern: 'Do / Does + кто + чистый глагол V1?',
        en: 'Does the bus stop near your street?',
        ru: 'Автобус останавливается рядом с твоей улицей?'
      }
    ],
    examples: [
      {
        en: 'I usually check my messages in the morning.',
        ru: 'Обычно я проверяю сообщения утром.',
        note: 'привычка, маркер usually'
      },
      {
        en: 'This laptop runs very fast even in games.',
        ru: 'Этот ноутбук работает очень быстро даже в играх.',
        note: 'it → окончание -s'
      },
      {
        en: 'The train leaves at 8:15 every morning.',
        ru: 'Поезд отходит в 8:15 каждое утро.',
        note: 'постоянное расписание'
      }
    ],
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
    essence: 'Отрицание в Present Simple строится строго через don’t / doesn’t + ЧИСТЫЙ глагол (V1). После don’t/doesn’t НИКОГДА не ставится to и нет окончания -s.',
    formula: "I/you/we/they + don't + V1 · he/she/it + doesn't + V1 (БЕЗ to и БЕЗ -s!)",
    builders: [
      {
        sign: 'I/we/they',
        pattern: "подлежащее + don't + V1 (голый глагол)",
        en: "I don't play video games late at night.",
        ru: 'Я не играю в видеоигры поздно ночью.'
      },
      {
        sign: 'he/she/it',
        pattern: "he/she/it + doesn't + V1 (буква -s ушла в doesn't!)",
        en: "My brother doesn't eat spicy food.",
        ru: 'Мой брат не ест острую еду.'
      },
      {
        sign: 'Ловушка',
        pattern: "После don't / doesn't — БЕЗ частицы to!",
        en: "We don't need to rush today.",
        ru: 'Нам не нужно сегодня спешить (to стоит только ПЕРЕД вторым глаголом rush).'
      }
    ],
    examples: [
      {
        en: "I don't drink coffee after 5 pm.",
        ru: 'Я не пью кофе после пяти вечера.',
        note: 'сразу don’t drink, без to'
      },
      {
        en: "He doesn't drive — he prefers the metro.",
        ru: 'Он не водит машину — предпочитает метро.',
        note: 'doesn’t + чистый drive'
      },
      {
        en: "This cafe doesn't accept cash, only cards.",
        ru: 'Это кафе не принимает наличные, только карты.',
        note: 'ед.ч. (it) → doesn’t'
      }
    ],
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
    essence: 'Главный переключатель английского: если в вопросе есть действие (know, go, study, play) — начинай с Do / Does, а НЕ с Are / Is.',
    formula: '(Wh-слово) + Do / Does + Подлежащее + V1? (БЕЗ to и БЕЗ -s!)',
    builders: [
      {
        sign: 'Do',
        pattern: 'Do + I/you/we/they + V1?',
        en: 'Do you live far from the center?',
        ru: 'Ты далеко живёшь от центра?'
      },
      {
        sign: 'Does',
        pattern: 'Does + he/she/it + V1 (чистый глагол!)?',
        en: 'Does your friend work on Saturdays?',
        ru: 'Твой друг работает по субботам?'
      },
      {
        sign: 'Wh?',
        pattern: 'What / Where / When / How often + do / does + кто + V1?',
        en: 'How often do you watch movies?',
        ru: 'Как часто ты смотришь фильмы?'
      }
    ],
    examples: [
      {
        en: 'Do you know this song?',
        ru: 'Ты знаешь эту песню?',
        note: 'know — действие → строго Do (не Are!)'
      },
      {
        en: 'What time does the supermarket close?',
        ru: 'Во сколько закрывается супермаркет?',
        note: 'супермаркет = it → does + close'
      },
      {
        en: 'Where do you usually buy headphones?',
        ru: 'Где ты обычно покупаешь наушники?',
        note: 'слово Where перед do'
      }
    ],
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
    essence: 'Главный контраст настоящего времени: постоянная привычка (Simple) против того, что происходит именно сегодня/сейчас (Continuous).',
    formula: 'Usually I do (факт/привычка) vs Today I’m doing (сейчас/временно)',
    builders: [
      {
        sign: 'Привычка',
        pattern: 'I do / he does (usually, always, every day)',
        en: 'Usually I cook dinner at home.',
        ru: 'Обычно я готовлю ужин дома.'
      },
      {
        sign: 'Сейчас',
        pattern: "I'm doing / he's doing (now, today, this week)",
        en: "Today I'm ordering pizza instead.",
        ru: 'Но сегодня я заказываю пиццу.'
      },
      {
        sign: 'Исключения',
        pattern: 'know, want, need, understand, like — БЕЗ -ing!',
        en: "I understand what you're saying now.",
        ru: 'Я понимаю, что ты сейчас говоришь.'
      }
    ],
    examples: [
      {
        en: "Normally she wears glasses, but today she's wearing contacts.",
        ru: 'Обычно она носит очки, но сегодня она в линзах.',
        note: 'контраст: обычно vs сегодня'
      },
      {
        en: "Do you want coffee, or are you drinking tea right now?",
        ru: 'Хочешь кофе, или ты сейчас пьёшь чай?',
        note: 'want без -ing, drink в процессе'
      },
      {
        en: "I work in an office, but this month I'm working from home.",
        ru: 'Я работаю в офисе, но в этом месяце работаю из дома.',
        note: 'временная перемена this month'
      }
    ],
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
    essence: 'Past Simple — для завершённых событий в прошлом (yesterday, last week). После didn’t и Did глагол всегда чистый V1 — без -ed и БЕЗ частицы to.',
    formula: 'V-ed / V2 · didn’t + V1 (БЕЗ to!) · Did + S + V1?',
    builders: [
      {
        sign: '+',
        pattern: 'Подлежащее + V-ed (правильные) или V2 (неправильные)',
        en: 'We watched a new series and went to sleep late.',
        ru: 'Мы посмотрели новый сериал и поздно легли спать.'
      },
      {
        sign: '−',
        pattern: "Подлежащее + didn't + V1 (голый глагол, БЕЗ -ed и БЕЗ to)",
        en: "I didn't buy new sneakers yesterday.",
        ru: 'Вчера я не купил новые кроссовки.'
      },
      {
        sign: '?',
        pattern: '(Wh-) + Did + подлежащее + V1?',
        en: 'What did you do on Sunday?',
        ru: 'Что ты делал в воскресенье?'
      }
    ],
    examples: [
      {
        en: 'I missed the bus and arrived ten minutes late.',
        ru: 'Я пропустил автобус и приехал на 10 минут позже.',
        note: 'правильные глаголы с -ed'
      },
      {
        en: 'She gave me her old charger because mine broke.',
        ru: 'Она отдала мне свою старую зарядку, потому что моя сломалась.',
        note: 'неправильные V2: give→gave, break→broke'
      },
      {
        en: "They didn't have enough time to finish the game.",
        ru: 'У них не хватило времени доиграть матч.',
        note: 'после didn’t → have (не had!)'
      }
    ],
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
    essence: 'Past Continuous показывает длительный фон в прошлом, на который часто накладывается короткое событие в Past Simple.',
    formula: 'was / were + V-ing',
    builders: [
      {
        sign: '+',
        pattern: 'I/he/she/it was + V-ing · you/we/they were + V-ing',
        en: 'At 8 pm I was making dinner.',
        ru: 'В 8 вечера я готовил ужин.'
      },
      {
        sign: '−',
        pattern: "wasn't / weren't + V-ing",
        en: "We weren't sleeping when you knocked.",
        ru: 'Мы не спали, когда ты постучал.'
      },
      {
        sign: 'Фон + факт',
        pattern: 'was/were + V-ing (долго) + when + V2 (коротко)',
        en: 'I was walking home when it started to rain.',
        ru: 'Я шёл домой, когда пошёл дождь.'
      }
    ],
    examples: [
      {
        en: 'Sorry I missed your call — I was taking a shower.',
        ru: 'Извини, что пропустил звонок — я был в душе.',
        note: 'фон в момент звонка'
      },
      {
        en: 'What were you doing around 10 pm yesterday?',
        ru: 'Что ты делал вчера около десяти вечера?',
        note: 'процесс в точный час в прошлом'
      },
      {
        en: 'While my friend was driving, I was picking the music.',
        ru: 'Пока друг вёл машину, я выбирал музыку.',
        note: 'два длительных процесса вместе'
      }
    ],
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
    essence: 'Present Perfect связывает прошлое действие с результатом прямо сейчас. Важно не КОГДА это случилось, а ЧТО изменилось к этому моменту.',
    formula: "have / has + V3 (3-я форма глагола)",
    builders: [
      {
        sign: '+',
        pattern: "I/you/we/they + have ('ve) + V3 · he/she/it + has ('s) + V3",
        en: "I've fixed my headphones, so they work now.",
        ru: 'Я починил наушники, теперь они работают (вот результат сейчас).'
      },
      {
        sign: '−',
        pattern: "haven't / hasn't + V3",
        en: "He hasn't replied to my message.",
        ru: 'Он пока не ответил на моё сообщение.'
      },
      {
        sign: '?',
        pattern: '(Wh-) + Have / Has + подлежащее + V3?',
        en: 'Have you seen my charger anywhere?',
        ru: 'Ты нигде не видел мою зарядку?'
      }
    ],
    examples: [
      {
        en: "I've cleaned my room, so now I can relax.",
        ru: 'Я убрался в комнате, так что теперь могу отдохнуть.',
        note: 'правильный глагол clean + -ed; важен результат'
      },
      {
        en: "Look, someone has broken the glass on this door.",
        ru: 'Смотри, кто-то разбил стекло в этой двери.',
        note: 'break → broke → broken (V3); видим итог сейчас'
      },
      {
        en: "My friend has bought a new bike — let's check it out.",
        ru: 'Мой друг купил новый велосипед — пошли посмотрим.',
        note: 'he = has; buy → bought (V3)'
      },
      {
        en: "We haven't decided where to eat tonight.",
        ru: 'Мы ещё не решили, где поедим сегодня вечером.',
        note: 'отрицание haven’t + decided'
      }
    ],
    contrast: {
      bad: "I lost my university pass, so I can't get in.",
      good: "I've lost my university pass, so I can't get in.",
      why: 'Пропуска нет прямо сейчас — в фокусе текущий результат, а не момент потери.'
    },
    points: [
      'Что такое V3: у правильных глаголов просто -ed (finish → finished, clean → cleaned), а у неправильных берём 3-ю форму (do → done, see → seen, lose → lost, go → gone, eat → eaten, break → broken).',
      'Если важен результат сейчас («починил, потерял, уже сделал») — have/has + V3.',
      'С Present Perfect НЕ ставь точное закрытое время в прошлом (нельзя «I’ve done it yesterday» — со словом yesterday нужен Past Simple: I did it yesterday).'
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
    essence: 'Три главных слова-спутника Present Perfect показывают свежий результат: just (только что), already (уже), yet (ещё не / уже? в конце фразы).',
    formula: "have/has + just / already + V3 · haven't + V3 ... yet · Have you + V3 ... yet?",
    builders: [
      {
        sign: 'just',
        pattern: "have / has + just + V3 (just стоит ПЕРЕД V3)",
        en: "I've just arrived home.",
        ru: 'Я только что пришёл домой.'
      },
      {
        sign: 'already',
        pattern: "have / has + already + V3 (уже, раньше чем думали)",
        en: "She's already watched that movie twice.",
        ru: 'Она уже дважды смотрела этот фильм.'
      },
      {
        sign: 'yet',
        pattern: "haven't/hasn't + V3 ... yet · Have/Has + кто + V3 ... yet? (всегда В КОНЦЕ)",
        en: "Have you ordered the food yet? — No, I haven't chosen yet.",
        ru: 'Ты уже заказал еду? — Нет, ещё не выбрал.'
      }
    ],
    examples: [
      {
        en: "Don't worry, I've already sent the file.",
        ru: 'Не переживай, я уже отправил файл.',
        note: 'утверждение → already перед sent'
      },
      {
        en: "Wait a minute, he's just stepped outside.",
        ru: 'Подожди минутку, он только что вышел на улицу.',
        note: 'he’s = he has (just)'
      },
      {
        en: "I haven't checked my email yet today.",
        ru: 'Я сегодня ещё не проверял почту.',
        note: 'отрицание + yet ближе к концу'
      },
      {
        en: 'Has the match started yet?',
        ru: 'Матч уже начался?',
        note: 'в вопросе «уже?» = yet в конце'
      }
    ],
    contrast: {
      bad: "I didn't finish the first part yet.",
      good: "I haven't finished the first part yet.",
      why: 'С yet («ещё не») действие тянется к настоящему моменту — стандартно используется Present Perfect.'
    },
    points: [
      'just и already стоят посередине — между have/has и V3: I’ve already sent it.',
      'yet работает только в «−» («ещё не») и в «?» («уже?»), и ставится в конце предложения.'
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
    essence: 'Если действие началось в прошлом и ВСЁ ЕЩЁ продолжается сейчас, в английском НЕ используют Present Simple — нужен Present Perfect (have/has + V3 / been).',
    formula: 'have / has + V3 / been + ... + for (сколько по времени) / since (с какого момента)',
    builders: [
      {
        sign: 'for',
        pattern: 'have / has + V3 + ... + for + ОТРЕЗОК времени',
        en: "I've lived in Moscow for two months.",
        ru: 'Я живу в Москве уже два месяца (и всё ещё живу!).'
      },
      {
        sign: 'since',
        pattern: 'have / has + V3 + ... + since + ТОЧКА старта в прошлом',
        en: "We've known each other since September.",
        ru: 'Мы знакомы с сентября (знакомство началось в сентябре).'
      },
      {
        sign: 'How long?',
        pattern: 'How long + have / has + подлежащее + V3 / been...?',
        en: 'How long have you had this phone?',
        ru: 'Как давно у тебя этот телефон?'
      }
    ],
    examples: [
      {
        en: "She's worked at this company for three years.",
        ru: 'Она работает в этой компании уже три года.',
        note: '3 года — отрезок → for'
      },
      {
        en: "I haven't seen Max since last Friday.",
        ru: 'Я не видел Макса с прошлой пятницы.',
        note: 'прошлая пятница — старт → since'
      },
      {
        en: "They've been best friends since school.",
        ru: 'Они лучшие друзья со школы.',
        note: 'для глагола be ставим been'
      },
      {
        en: 'How long have you been in the gym today?',
        ru: 'Сколько ты уже в зале сегодня?',
        note: 'вопрос про длительность до сейчас'
      }
    ],
    contrast: {
      bad: 'I study at this university for two months already.',
      good: 'I have studied at this university for two months.',
      why: 'Русское «учусь уже...» в английском всегда требует Perfect, если указана длительность до настоящего момента.'
    },
    points: [
      'for = сколько времени прошло (for 10 minutes, for two weeks, for a long time).',
      'since = с какой точки всё началось (since Monday, since September, since 2024).'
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
    essence: 'Главное правило выбора времени: открытый период или сам факт опыта (без точного «когда») — Present Perfect; закрытый период в прошлом (yesterday, last week) — Past Simple.',
    formula: 'Закрытое время → Past Simple (V2/did) · Открытое время / опыт → Present Perfect (have/has + V3)',
    builders: [
      {
        sign: 'Открыто',
        pattern: 'today / this week / recently / ever / never → have/has + V3',
        en: "I've been to the gym twice this week.",
        ru: 'На этой неделе я был в зале дважды (неделя ещё идёт!).'
      },
      {
        sign: 'Закрыто',
        pattern: 'yesterday / last week / in 2023 / two days ago → V2 / didn’t + V1',
        en: 'Last week I went to the gym three times.',
        ru: 'На прошлой неделе я сходил в зал трижды (неделя уже закрыта).'
      },
      {
        sign: 'Диалог',
        pattern: 'Вопрос про опыт: Have you ever...? → детали: When/Where did you...?',
        en: 'Have you ever been to Sochi? — Yes, I went there in 2022.',
        ru: 'Ты когда-нибудь был в Сочи? — Да, я ездил туда в 2022.'
      }
    ],
    examples: [
      {
        en: "Have you seen the new Batman movie? — Yes, I saw it last weekend.",
        ru: 'Видел нового Бэтмена? — Да, я посмотрел его на прошлых выходных.',
        note: 'опыт → PP; точное время → PS'
      },
      {
        en: "I haven't drunk any coffee today.",
        ru: 'Сегодня я ещё не пил кофе.',
        note: 'сегодня ещё не закончилось → PP'
      },
      {
        en: 'When did you buy those headphones?',
        ru: 'Когда ты купил эти наушники?',
        note: 'вопрос When всегда про момент → Past Simple'
      },
      {
        en: "He broke his phone last month, so he's bought a new one.",
        ru: 'В прошлом месяце он разбил телефон, поэтому купил новый.',
        note: 'last month (PS) → результат сейчас (PP)'
      }
    ],
    contrast: {
      bad: 'Last week I have been to the gym twice.',
      good: 'Last week I went to the gym twice.',
      why: 'Last week уже закончилась — время закрыто, значит только Past Simple.'
    },
    points: [
      'С вопросом When...? и словами yesterday / last ... / ... ago всегда используй Past Simple.',
      'Слова today, this morning, this week требуют Perfect, если этот период ещё не закончился.'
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
    essence: 'Пассивный залог нужен, когда важнее сам предмет или результат, а не кто именно выполняет действие.',
    formula: 'am / is / are (сейчас) или was / were (в прошлом) + V3',
    builders: [
      {
        sign: 'Наст.',
        pattern: 'предмет + am / is / are + V3',
        en: 'This room is cleaned every evening.',
        ru: 'Эту комнату убирают каждый вечер.'
      },
      {
        sign: 'Прошл.',
        pattern: 'предмет + was / were + V3',
        en: 'My bike was stolen last summer.',
        ru: 'Мой велосипед украли прошлым летом.'
      },
      {
        sign: '− / ?',
        pattern: "isn't / wasn't + V3 · Is / Was / Were + предмет + V3?",
        en: 'When was this bridge built?',
        ru: 'Когда построили этот мост?'
      }
    ],
    examples: [
      {
        en: 'English is spoken in a lot of countries.',
        ru: 'На английском говорят во многих странах.',
        note: 'регулярный факт сейчас — is + V3'
      },
      {
        en: 'These shoes were made in Italy.',
        ru: 'Эти ботинки были сделаны в Италии.',
        note: 'shoes (мн.ч.) + прошлое → were made'
      },
      {
        en: "We weren't invited to that party.",
        ru: 'Нас не пригласили на ту вечеринку.',
        note: '«нас пригласили» = we were invited'
      },
      {
        en: 'Is breakfast included in the hotel price?',
        ru: 'Завтрак включён в стоимость отеля?',
        note: 'вопрос в пассиве'
      }
    ],
    contrast: {
      bad: 'This room usually closes by the staff after six.',
      good: 'This room is usually closed after six.',
      why: 'Комната не закрывает сама себя — действие совершается над ней (be + V3).'
    },
    points: [
      'Русские безличные фразы («говорят», «проводят», «сделали») часто переводятся пассивом.',
      'Исполнитель вводится через by только если он действительно важен (was written by Pushkin).'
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
    essence: 'be going to — для уже принятых планов на ближайшее будущее. Главная ловушка — нельзя забывать am / is / are перед going to!',
    formula: "I'm / he's / we're + going to + V1 (НЕ I going to!)",
    builders: [
      {
        sign: '+',
        pattern: "I'm / he's / she's / we're / they're + going to + V1",
        en: "I'm going to watch a game tonight.",
        ru: 'Сегодня вечером я собираюсь посмотреть матч.'
      },
      {
        sign: '−',
        pattern: "I'm not / isn't / aren't + going to + V1",
        en: "I'm not going to stay up too late.",
        ru: 'Я не собираюсь засиживаться допоздна.'
      },
      {
        sign: '?',
        pattern: '(Wh-) + am / is / are + кто + going to + V1?',
        en: 'What are you going to do this weekend?',
        ru: 'Что ты собираешься делать на этих выходных?'
      }
    ],
    examples: [
      {
        en: "We're going to meet near the cafe at seven.",
        ru: 'Мы собираемся встретиться у кафе в семь.',
        note: 'запланированная встреча'
      },
      {
        en: 'Look at those dark clouds — it’s going to rain.',
        ru: 'Посмотри на эти тучи — сейчас пойдёт дождь.',
        note: 'очевидный прогноз по признакам'
      },
      {
        en: "Are you going to buy that new keyboard?",
        ru: 'Ты собираешься покупать ту новую клавиатуру?',
        note: 'вопрос о намерении'
      }
    ],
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
    essence: 'might — самый естественный и короткий способ сказать «возможно / может быть» вместо тяжёлого «maybe I will».',
    formula: 'подлежащее + might (not) + V1',
    builders: [
      {
        sign: '+',
        pattern: 'подлежащее + might + чистый глагол V1',
        en: 'I might order sushi tonight.',
        ru: 'Возможно, закажу сегодня роллы.'
      },
      {
        sign: '−',
        pattern: 'подлежащее + might not + V1',
        en: 'He might not come to the party.',
        ru: 'Он, возможно, не придёт на вечеринку.'
      },
      {
        sign: 'Важно',
        pattern: 'БЕЗ to и БЕЗ -s после might (для любого лица одинаково!)',
        en: 'She might call us after six.',
        ru: 'Она, может быть, позвонит нам после шести.'
      }
    ],
    examples: [
      {
        en: 'Take an umbrella — it might rain later.',
        ru: 'Возьми зонт — позже может пойти дождь.',
        note: 'вероятность 50/50'
      },
      {
        en: 'We might go to the cinema tomorrow if everyone is free.',
        ru: 'Мы, может быть, сходим завтра в кино, если все свободны.',
        note: 'гибкие планы'
      },
      {
        en: "I might not have enough time to finish this today.",
        ru: 'Я, возможно, не успею закончить это сегодня.',
        note: 'отрицание might not'
      }
    ],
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
    essence: 'После can / can’t / could ВСЕГДА стоит чистый глагол (V1) — без окончания -ing, без -s и без частицы to.',
    formula: "can / can't / could / couldn't + V1 (БЕЗ -ing и БЕЗ to!)",
    builders: [
      {
        sign: 'Наст.',
        pattern: "can / can't + V1 (для всех лиц одинаково)",
        en: "I can fix this, but I can't do it without a screwdriver.",
        ru: 'Я могу это починить, но не могу без отвёртки.'
      },
      {
        sign: 'Прошл.',
        pattern: "could / couldn't + V1 (умел / смог в прошлом)",
        en: "Yesterday I couldn't sleep until 2 am.",
        ru: 'Вчера я не мог уснуть до двух ночи.'
      },
      {
        sign: 'Просьба',
        pattern: 'Can you + V1? / Could you + V1?',
        en: 'Could you send me the link?',
        ru: 'Можешь скинуть мне ссылку?'
      }
    ],
    examples: [
      {
        en: 'Can you speak a bit slower, please?',
        ru: 'Можешь говорить чуть помедленнее, пожалуйста?',
        note: 'чистый speak без to'
      },
      {
        en: "I can't hear you well, the music is too loud.",
        ru: 'Я плохо тебя слышу, музыка слишком громкая.',
        note: 'can’t + V1'
      },
      {
        en: 'When I was ten, I could swim really fast.',
        ru: 'Когда мне было десять, я умел очень быстро плавать.',
        note: 'умение в прошлом → could'
      }
    ],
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
    essence: 'Критическая разница: mustn’t = «строго запрещено», а «не нужно / не обязательно» — это don’t have to / don’t need to.',
    formula: "must / have to (надо) · mustn't (нельзя!) · don't have to / don't need to (не обязательно)",
    builders: [
      {
        sign: 'Надо',
        pattern: 'have to / has to / must + V1',
        en: 'I have to wake up at 7 am tomorrow.',
        ru: 'Мне нужно встать завтра в 7 утра.'
      },
      {
        sign: 'Запрет',
        pattern: "mustn't + V1 (= нельзя, запрещено)",
        en: "You mustn't park here — it's forbidden.",
        ru: 'Здесь нельзя парковаться — это запрещено.'
      },
      {
        sign: 'Не обяз.',
        pattern: "don't have to / don't need to + V1 (можно, но не обязательно)",
        en: "You don't have to wear a suit.",
        ru: 'Тебе не обязательно надевать костюм.'
      }
    ],
    examples: [
      {
        en: "We don't have to buy tickets online, we can pay at the door.",
        ru: 'Нам не обязательно покупать билеты онлайн, можно оплатить на входе.',
        note: 'нет необходимости → don’t have to'
      },
      {
        en: "You mustn't tell anyone about this surprise.",
        ru: 'Тебе нельзя никому рассказывать об этом сюрпризе.',
        note: 'запрет → mustn’t'
      },
      {
        en: 'Yesterday I had to wait for the courier for an hour.',
        ru: 'Вчера мне пришлось целый час ждать курьера.',
        note: 'прошлое время → had to'
      }
    ],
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
    essence: 'Когда говорим, что где-то что-то БЫЛО или ЕСТЬ (наличие), в английском НЕ говорят «it was a lot of...» — нужна конструкция there was / there were.',
    formula: 'there was + ед.ч. · there were + мн.ч. · Was/Were there...?',
    builders: [
      {
        sign: 'Ед.ч.',
        pattern: "there is (there's) · there was + 1 предмет / неисчисляемое",
        en: 'There was a huge traffic jam this morning.',
        ru: 'Сегодня утром была огромная пробка.'
      },
      {
        sign: 'Мн.ч.',
        pattern: 'there are · there were + много предметов (людей, дел)',
        en: 'There were only five people in the cafe.',
        ru: 'В кафе было всего пять человек.'
      },
      {
        sign: '− / ?',
        pattern: "there wasn't / weren't · Was / Were there...?",
        en: 'Were there any good seats left?',
        ru: 'Остались какие-нибудь хорошие места?'
      }
    ],
    examples: [
      {
        en: "There wasn't enough time to watch the whole movie.",
        ru: 'Не было времени досмотреть весь фильм.',
        note: 'time неисчисляемое → wasn’t'
      },
      {
        en: 'There are three nice coffee shops on this street.',
        ru: 'На этой улице есть три хороших кофейни.',
        note: 'мн.ч. сейчас → there are'
      },
      {
        en: 'Is there a good burger place near your house?',
        ru: 'Рядом с твоим домом есть хорошая бургерная?',
        note: 'вопрос о наличии → Is there?'
      }
    ],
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
    essence: 'В английском исчисляемое существительное в единственном числе почти никогда не ходит «голым» — перед ним нужен a/an (или my/this/the).',
    formula: 'a + согласный звук · an + гласный звук (an hour, a university!)',
    builders: [
      {
        sign: 'a / an',
        pattern: 'a + согласный звук · an + гласный звук',
        en: "I bought a jacket and an umbrella.",
        ru: 'Я купил куртку и зонт.'
      },
      {
        sign: 'Профессии',
        pattern: "Перед профессией или описанием человека ВСЕГДА ставь a / an",
        en: "He's a coach, and his sister is an engineer.",
        ru: 'Он тренер, а его сестра — инженер.'
      },
      {
        sign: 'my / this',
        pattern: 'После my, your, his, this, next артикль НЕ ставится',
        en: 'My new phone works great (НЕ my a new phone!).',
        ru: 'Мой новый телефон отлично работает.'
      }
    ],
    examples: [
      {
        en: 'Wait for me, I just need an hour to rest.',
        ru: 'Подожди меня, мне нужен всего час на отдых.',
        note: 'hour читается [auə] с гласной → an'
      },
      {
        en: 'She goes to a technical university.',
        ru: 'Она учится в техническом университете.',
        note: 'читается [ju:] (звук й) → a'
      },
      {
        en: 'Do you have a spare pen?',
        ru: 'У тебя есть запасная ручка?',
        note: 'любая одна ручка → a'
      }
    ],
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
    essence: 'a/an — любой, один из многих (упоминаем впервые). the — конкретный, о котором оба собеседника точно знают.',
    formula: 'a/an (впервые / любой) → the (конкретный / уже известный / единственный)',
    builders: [
      {
        sign: 'a → the',
        pattern: 'Назвали впервые (a/an) → упомянули снова (the)',
        en: 'I found a cafe. The coffee there is amazing.',
        ru: 'Я нашёл кофейню. Кофе там потрясающий.'
      },
      {
        sign: 'the',
        pattern: 'Оба понимают, о каком предмете речь прямо сейчас',
        en: 'Turn off the light and close the window.',
        ru: 'Выключи свет и закрой окно.'
      },
      {
        sign: 'Связки',
        pattern: 'go to the gym · take the metro · on the bus · at the cinema',
        en: "I'm taking the metro to the city center.",
        ru: 'Я еду на метро в центр города.'
      }
    ],
    examples: [
      {
        en: 'Can you pass me the charger on the table?',
        ru: 'Передай, пожалуйста, зарядку со стола.',
        note: 'конкретная зарядка на виду → the'
      },
      {
        en: 'I want to buy a new mouse because the old one is glitching.',
        ru: 'Хочу купить новую мышку, потому что старая глючит.',
        note: 'любую новую (a) / конкретную старую (the)'
      },
      {
        en: "Where's the nearest supermarket around here?",
        ru: 'Где здесь ближайший супермаркет?',
        note: 'ближайший один (the nearest)'
      }
    ],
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
    essence: 'Главная ошибка русскоязычных в 1-м условном: после if/when НЕ ставится will, хотя по-русски звучит будущее время.',
    formula: 'If + Present Simple, ... will / can / might + V1',
    builders: [
      {
        sign: 'If',
        pattern: 'If + подлежащее + V1/V-s (БЕЗ will!), результат с will / can',
        en: "If we leave now, we'll catch the train.",
        ru: 'Если выйдем сейчас, мы успеем на поезд.'
      },
      {
        sign: 'When',
        pattern: 'When / As soon as + Present Simple (БЕЗ will!), результат с will',
        en: "When I get home, I'll text you.",
        ru: 'Когда приду домой, я тебе напишу.'
      },
      {
        sign: 'Местами',
        pattern: 'Результат (will) + if + условие (Present Simple) — без запятой',
        en: "I'll join you if I finish work early.",
        ru: 'Я присоединюсь, если закончу работу пораньше.'
      }
    ],
    examples: [
      {
        en: "If it rains tomorrow, we'll stay at home and play games.",
        ru: 'Если завтра пойдёт дождь, останемся дома играть.',
        note: 'it rains (Present Simple, без will)'
      },
      {
        en: "If you don't hurry, we might miss the start.",
        ru: 'Если не поторопишься, можем опоздать к началу.',
        note: 'отрицание в условии через don’t'
      },
      {
        en: 'Call me as soon as you arrive at the station.',
        ru: 'Позвони мне, как только приедешь на станцию.',
        note: 'после as soon as тоже без will'
      }
    ],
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
    essence: 'Пирамида предлогов времени от точного к крупному: at (часы/момент) → on (дни и даты) → in (месяцы, годы, части дня).',
    formula: 'at 9:00 / at night · on Monday / on May 5th · in January / in the morning',
    builders: [
      {
        sign: 'at',
        pattern: 'at + точное время (at 8:30, at midnight, at night, at the weekend)',
        en: 'The movie starts at 7:45 pm.',
        ru: 'Фильм начинается в 7:45 вечера.'
      },
      {
        sign: 'on',
        pattern: 'on + день недели или дата (on Friday, on July 10)',
        en: 'Let’s meet on Saturday evening.',
        ru: 'Давай встретимся в субботу вечером.'
      },
      {
        sign: 'in',
        pattern: 'in + часть дня / месяц / сезон / год (in the morning, in June, in 2026)',
        en: 'I usually work out in the evening.',
        ru: 'Обычно я тренируюсь вечером.'
      }
    ],
    examples: [
      {
        en: 'I focus much better at night than early in the morning.',
        ru: 'Я гораздо лучше соображаю ночью, чем рано утром.',
        note: 'исключение at night vs in the morning'
      },
      {
        en: 'My birthday is on October 12th.',
        ru: 'Мой день рождения 12 октября.',
        note: 'конкретная дата → on'
      },
      {
        en: "We're going to Sochi next month (БЕЗ предлога перед next!).",
        ru: 'Мы едем в Сочи в следующем месяце.',
        note: 'с next/this/last/every предлог не ставится'
      }
    ],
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
