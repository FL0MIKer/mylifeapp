// Полная карта 115 юнитов Красного Мёрфи (Essential Grammar in Use, A1–A2)
// Архитектура поддерживает расширение на Синий Мёрфи (courseId: 'murphy-blue')

export const COURSES = [
  { id: 'murphy-red', title: 'Красный Мёрфи', level: 'A1–A2', totalUnits: 115, available: true },
  { id: 'murphy-blue', title: 'Синий Мёрфи', level: 'B1–B2', totalUnits: 145, available: false }
];

export const MURPHY_RED_BLOCKS = [
  {
    id: 'present',
    title: 'Настоящее время',
    units: [
      { id: 1, title: 'am / is / are', ru: 'Глагол to be в настоящем' },
      { id: 2, title: 'am / is / are (questions)', ru: 'Вопросы с to be' },
      { id: 3, title: 'I am doing (Present Continuous)', ru: 'Действие прямо сейчас' },
      { id: 4, title: 'are you doing? (questions)', ru: 'Вопросы в Present Continuous' },
      { id: 5, title: 'I do / work / like (Present Simple)', ru: 'Регулярные действия и факты' },
      { id: 6, title: "I don't ... (Present Simple negative)", ru: 'Отрицания в Present Simple' },
      { id: 7, title: 'Do you ...? (Present Simple questions)', ru: 'Вопросы в Present Simple' },
      { id: 8, title: 'I am doing vs I do', ru: 'Present Continuous и Present Simple' },
      { id: 9, title: 'I have ... / I have got ...', ru: 'Владение и описания' }
    ]
  },
  {
    id: 'past',
    title: 'Прошедшее время',
    units: [
      { id: 10, title: 'was / were', ru: 'Глагол to be в прошлом' },
      { id: 11, title: 'worked / got / went (Past Simple)', ru: 'Завершённые события в прошлом' },
      { id: 12, title: "I didn't ... / Did you ...?", ru: 'Отрицания и вопросы в Past Simple' },
      { id: 13, title: 'I was doing (Past Continuous)', ru: 'Процесс в момент прошлого' },
      { id: 14, title: 'I was doing vs I did', ru: 'Past Continuous и Past Simple' }
    ]
  },
  {
    id: 'present-perfect',
    title: 'Present Perfect',
    units: [
      { id: 15, title: 'I have done (Present Perfect 1)', ru: 'Результат к настоящему моменту' },
      { id: 16, title: "I've just / I've already / I haven't ... yet", ru: 'Just, already, yet' },
      { id: 17, title: 'Have you ever ...? (Present Perfect 3)', ru: 'Жизненный опыт' },
      { id: 18, title: 'How long have you ...?', ru: 'Длительность до настоящего момента' },
      { id: 19, title: 'for / since / ago', ru: 'Предлоги длительности и времени' },
      { id: 20, title: 'I have done vs I did', ru: 'Present Perfect и Past Simple' }
    ]
  },
  {
    id: 'passive-forms',
    title: 'Пассив и формы глаголов',
    units: [
      { id: 21, title: 'is done / was done (Passive 1)', ru: 'Страдательный залог: база' },
      { id: 22, title: 'is being done / has been done', ru: 'Страдательный залог в процессе и результате' },
      { id: 23, title: 'be / have / do in present and past', ru: 'Вспомогательные глаголы' },
      { id: 24, title: 'Regular and irregular verbs', ru: 'Правильные и неправильные глаголы' }
    ]
  },
  {
    id: 'future',
    title: 'Будущее время',
    units: [
      { id: 25, title: 'What are you doing tomorrow?', ru: 'Личные планы (Present Continuous)' },
      { id: 26, title: "I'm going to ...", ru: 'Намерения и прогнозы' },
      { id: 27, title: 'will / shall 1', ru: 'Спонтанные решения и обещания' },
      { id: 28, title: 'will / shall 2', ru: 'Прогнозы, предложения, просьбы' }
    ]
  },
  {
    id: 'modals',
    title: 'Модальные глаголы',
    units: [
      { id: 29, title: 'might', ru: 'Вероятность «может быть»' },
      { id: 30, title: 'can and could', ru: 'Умение, возможность, просьба' },
      { id: 31, title: "must / mustn't / don't need to", ru: 'Необходимость и запрет' },
      { id: 32, title: 'should', ru: 'Советы и рекомендации' },
      { id: 33, title: 'I have to ...', ru: 'Вынужденная обязанность' },
      { id: 34, title: 'Would you like ...? / I would like ...', ru: 'Вежливые желания и предложения' },
      { id: 35, title: "Do this! / Don't do that! / Let's ...", ru: 'Повелительное наклонение' },
      { id: 36, title: 'I used to ...', ru: 'Привычки в прошлом' }
    ]
  },
  {
    id: 'there-it-aux',
    title: 'There, It и краткие ответы',
    units: [
      { id: 37, title: 'there is / there are', ru: 'Наличие чего-то где-то' },
      { id: 38, title: 'there was / were / has been / will be', ru: 'There в разных временах' },
      { id: 39, title: 'It ...', ru: 'Время, погода, расстояния' },
      { id: 40, title: "I am / I don't etc.", ru: 'Краткие ответы и эллипсис' },
      { id: 41, title: 'Have you? / Are you? / Don’t you?', ru: 'Вопросы-реакции и хвостики' },
      { id: 42, title: 'too / either / so am I / neither do I', ru: 'Согласие «я тоже / я тоже нет»' },
      { id: 43, title: "isn't / haven't / don't (negatives)", ru: 'Отрицательные конструкции' }
    ]
  },
  {
    id: 'questions-reported',
    title: 'Вопросы и косвенная речь',
    units: [
      { id: 44, title: 'is it ...? / have you ...? / do they ...?', ru: 'Порядок слов в вопросах' },
      { id: 45, title: 'Who saw you? / Who did you see?', ru: 'Вопросы к подлежащему и дополнению' },
      { id: 46, title: 'Who is she talking to? / What is it like?', ru: 'Предлоги в конце вопроса' },
      { id: 47, title: 'What ...? / Which ...? / How ...?', ru: 'Выбор вопросительного слова' },
      { id: 48, title: 'How long does it take ...?', ru: 'Сколько времени занимает' },
      { id: 49, title: 'Do you know where ...?', ru: 'Косвенные вопросы' },
      { id: 50, title: 'She said that ... / He told me that ...', ru: 'Косвенная речь' }
    ]
  },
  {
    id: 'ing-to',
    title: 'Герундий (-ing) и инфинитив (to)',
    units: [
      { id: 51, title: 'work / working / go / going / do / doing', ru: 'Базовые формы после глаголов' },
      { id: 52, title: 'to ... (I want to do) and -ing (I enjoy doing)', ru: 'Глаголы с to и с -ing' },
      { id: 53, title: 'I want you to ... / I told you to ...', ru: 'Сложное дополнение' },
      { id: 54, title: 'I went to the shop to ...', ru: 'Инфинитив цели' }
    ]
  },
  {
    id: 'common-verbs',
    title: 'Ключевые глаголы: go, get, do, make, have',
    units: [
      { id: 55, title: 'go to ... / go on ... / go for ... / go -ing', ru: 'Устойчивые фразы с go' },
      { id: 56, title: 'get', ru: 'Многозначность глагола get' },
      { id: 57, title: 'do and make', ru: 'Разница между do и make' },
      { id: 58, title: 'have', ru: 'Выражения с have' }
    ]
  },
  {
    id: 'pronouns',
    title: 'Местоимения и притяжательность',
    units: [
      { id: 59, title: 'I / me / he / him / they / them', ru: 'Личные и объектные местоимения' },
      { id: 60, title: 'my / his / their etc.', ru: 'Притяжательные прилагательные' },
      { id: 61, title: 'Whose is this? / It’s mine / yours / hers', ru: 'Абсолютные притяжательные формы' },
      { id: 62, title: 'I / me / my / mine', ru: 'Сводка всех форм' },
      { id: 63, title: 'myself / yourself / themselves', ru: 'Возвратные местоимения' },
      { id: 64, title: "-'s (Kate's camera / my brother's car)", ru: 'Притяжательный падеж' }
    ]
  },
  {
    id: 'articles-nouns',
    title: 'Артикли и существительные',
    units: [
      { id: 65, title: 'a / an', ru: 'Неопределённый артикль' },
      { id: 66, title: 'train(s) / bus(es) (singular and plural)', ru: 'Множественное число' },
      { id: 67, title: 'a bottle / some water (countable / uncountable 1)', ru: 'Исчисляемые и неисчисляемые 1' },
      { id: 68, title: 'a cake / some cake / some cakes', ru: 'Исчисляемые и неисчисляемые 2' },
      { id: 69, title: 'a / an and the', ru: 'Выбор между a/an и the' },
      { id: 70, title: 'the ...', ru: 'Определённый артикль' },
      { id: 71, title: 'go to work / go home / go to the cinema', ru: 'Места с the и без артикля' },
      { id: 72, title: 'I like music / I hate exams', ru: 'Обобщения без артикля' },
      { id: 73, title: 'the ... (names of places)', ru: 'Географические названия' }
    ]
  },
  {
    id: 'determiners',
    title: 'Определители и количество',
    units: [
      { id: 74, title: 'this / that / these / those', ru: 'Указательные местоимения' },
      { id: 75, title: 'one / ones', ru: 'Замена существительного словом one' },
      { id: 76, title: 'some and any', ru: 'Some и any в речи' },
      { id: 77, title: 'not + any / no / none', ru: 'Отрицание количества' },
      { id: 78, title: 'not + anybody / anyone / anything / nobody', ru: 'Неопределённые отрицания' },
      { id: 79, title: 'somebody / anything / nowhere', ru: 'Производные some/any/no' },
      { id: 80, title: 'every and all', ru: 'Разница every и all' },
      { id: 81, title: 'all / most / some / any / no / none', ru: 'Количественные обобщения' },
      { id: 82, title: 'both / either / neither', ru: 'Оба / любой из двух / ни один' },
      { id: 83, title: 'a lot / much / many', ru: 'Много в разных типах фраз' },
      { id: 84, title: '(a) little / (a) few', ru: 'Мало / немного' }
    ]
  },
  {
    id: 'adj-adv',
    title: 'Прилагательные и наречия',
    units: [
      { id: 85, title: 'old / nice / interesting (adjectives)', ru: 'Позиция прилагательных' },
      { id: 86, title: 'quickly / badly / suddenly (adverbs)', ru: 'Наречия образа действия' },
      { id: 87, title: 'old / older / expensive / more expensive', ru: 'Сравнительная степень 1' },
      { id: 88, title: 'older than ... / more expensive than ...', ru: 'Сравнения с than' },
      { id: 89, title: 'not as ... as', ru: 'Сравнение равенства' },
      { id: 90, title: 'the oldest / the most expensive', ru: 'Превосходная степень' },
      { id: 91, title: 'enough', ru: 'Достаточно (порядок слов)' },
      { id: 92, title: 'too', ru: 'Слишком' }
    ]
  },
  {
    id: 'word-order-clauses',
    title: 'Порядок слов, союзы и условные',
    units: [
      { id: 93, title: 'Word order 1 (verb + object, place and time)', ru: 'Базовый порядок слов' },
      { id: 94, title: 'always / usually / often (Word order 2)', ru: 'Место наречий частотности' },
      { id: 95, title: 'still / yet / already', ru: 'Всё ещё / уже / ещё не' },
      { id: 96, title: 'Give me that book! / Give it to me!', ru: 'Два дополнения' },
      { id: 97, title: 'and / but / or / so / because', ru: 'Базовые союзы' },
      { id: 98, title: 'When ...', ru: 'Придаточные времени' },
      { id: 99, title: 'If we go ... / If you see ...', ru: 'Условные предложения 1 типа' },
      { id: 100, title: 'If I had ... / If we went ...', ru: 'Условные предложения 2 типа' },
      { id: 101, title: 'a person who ... / a thing that / which ...', ru: 'Относительные придаточные 1' },
      { id: 102, title: 'the people we met / the hotel you stayed at', ru: 'Относительные придаточные 2' }
    ]
  },
  {
    id: 'prepositions-phrasal',
    title: 'Предлоги и фразовые глаголы',
    units: [
      { id: 103, title: 'at 8 o’clock / on Monday / in April', ru: 'Предлоги времени at / on / in' },
      { id: 104, title: 'from ... to / until / since / for', ru: 'Интервалы времени' },
      { id: 105, title: 'before / after / during / while', ru: 'Последовательность событий' },
      { id: 106, title: 'in / at / on (places 1)', ru: 'Предлоги места 1' },
      { id: 107, title: 'in / at / on (places 2)', ru: 'Предлоги места 2' },
      { id: 108, title: 'to / in / at (places 3)', ru: 'Направление и местонахождение' },
      { id: 109, title: 'under / behind / opposite etc.', ru: 'Пространственные предлоги' },
      { id: 110, title: 'up / over / through etc.', ru: 'Предлоги движения' },
      { id: 111, title: 'on / at / by / with / about', ru: 'Устойчивые предлоги' },
      { id: 112, title: 'afraid of / good at / interested in', ru: 'Прилагательное + предлог' },
      { id: 113, title: 'listen to / look at / wait for', ru: 'Глагол + предлог' },
      { id: 114, title: 'go in / fall off / run away (Phrasal verbs 1)', ru: 'Фразовые глаголы 1' },
      { id: 115, title: 'put on your shoes / put your shoes on', ru: 'Фразовые глаголы 2' }
    ]
  }
];

export const ALL_MURPHY_RED_UNITS = MURPHY_RED_BLOCKS.flatMap((block) =>
  block.units.map((u) => ({ ...u, blockId: block.id, blockTitle: block.title, courseId: 'murphy-red' }))
);

export function getUnitMeta(unitId) {
  return ALL_MURPHY_RED_UNITS.find((u) => u.id === Number(unitId)) || null;
}
