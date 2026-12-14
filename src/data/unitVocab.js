// Полезные отдельные слова (A2+–B1) и живая фраза для каждого из 23 кураторских юнитов
// Формат: 3 сильных отдельных слова + 1 живая разговорная фраза на выбор (в чат берётся 2–3)

export const UNIT_VOCAB = {
  1: [
    { en: 'exhausted', ru: 'вымотанный / без сил', example: "I'm completely exhausted after walking around the city all day." },
    { en: 'reliable', ru: 'надёжный', example: 'That old laptop is still surprisingly reliable.' },
    { en: 'curious', ru: 'любознательный / интересно', example: "I'm really curious about how that app works." },
    { en: 'be worth it', ru: 'стоить того', example: "The concert tickets are pricey, but it's worth it." }
  ],
  2: [
    { en: 'familiar', ru: 'знакомый (с чем-то)', example: 'Are you familiar with this area of Moscow?' },
    { en: 'crowded', ru: 'переполненный / людный', example: 'Is the café usually crowded on Saturday mornings?' },
    { en: 'available', ru: 'свободный / доступный', example: 'Are these seats available for the evening show?' },
    { en: 'be up for something', ru: 'быть не против / готов к чему-то', example: 'Are you up for a late-night walk?' }
  ],
  3: [
    { en: 'concentrate', ru: 'сосредоточиться', example: "Give me a second, I'm trying to concentrate on this track." },
    { en: 'browse', ru: 'листать / просматривать', example: "I'm just browsing some new sneakers online right now." },
    { en: 'pretend', ru: 'притворяться / делать вид', example: "Why are you pretending you didn't hear me?" },
    { en: 'get dressed', ru: 'одеваться (целиком)', example: "Give me five minutes, I'm getting dressed right now." }
  ],
  5: [
    { en: 'commute', ru: 'ездить на учёбу/работу', example: 'He commutes to the city center by metro every day.' },
    { en: 'avoid', ru: 'избегать', example: 'She usually avoids drinking coffee late in the evening.' },
    { en: 'skip', ru: 'пропускать', example: 'I rarely skip breakfast even on busy mornings.' },
    { en: 'hang out with', ru: 'проводить время / тусоваться с', example: 'We often hang out with friends after movies.' }
  ],
  6: [
    { en: 'bother', ru: 'беспокоить / напрягать', example: "Loud music doesn't bother me when I'm working." },
    { en: 'afford', ru: 'позволить себе (финансово)', example: "I don't buy flagship phones because I can't afford them yet." },
    { en: 'complain', ru: 'жаловаться', example: "He doesn't complain even when the schedule gets tough." },
    { en: 'make sense', ru: 'иметь смысл / быть понятным', example: "That explanation doesn't make sense to me." }
  ],
  7: [
    { en: 'recommend', ru: 'советовать / рекомендовать', example: 'Do you recommend any quiet cafés nearby?' },
    { en: 'prefer', ru: 'предпочитать', example: 'Do you prefer watching movies at home or at the cinema?' },
    { en: 'trust', ru: 'доверять', example: 'Do you usually trust online reviews before buying?' },
    { en: 'get along with', ru: 'ладить с кем-то', example: 'Do you get along well with your neighbors?' }
  ],
  8: [
    { en: 'currently', ru: 'в данный момент / сейчас', example: "I'm currently reading a really gripping sci-fi novel." },
    { en: 'rarely', ru: 'редко', example: "I rarely eat fast food, but I'm grabbing a burger today." },
    { en: 'temporarily', ru: 'временно', example: "I'm temporarily working from a café while they fix our Wi-Fi." },
    { en: 'for a change', ru: 'для разнообразия', example: "I usually cook pasta, but I'm ordering sushi today for a change." }
  ],
  11: [
    { en: 'eventually', ru: 'в конце концов / в итоге', example: 'We got lost in the old town, but eventually found the station.' },
    { en: 'notice', ru: 'заметить', example: 'Did you notice how quiet the streets were yesterday?' },
    { en: 'apologize', ru: 'извиниться', example: 'He apologized right away when he realized he was late.' },
    { en: 'end up doing', ru: 'в итоге оказаться / сделать', example: 'We walked for an hour and ended up finding a great ramen spot.' }
  ],
  13: [
    { en: 'suddenly', ru: 'внезапно / вдруг', example: 'We were walking home when it suddenly started pouring.' },
    { en: 'interrupt', ru: 'перебить / прервать', example: 'Sorry, I was explaining the route when a call interrupted me.' },
    { en: 'pour', ru: 'лить (как из ведра) / наливать', example: 'It was pouring outside while we were waiting for the taxi.' },
    { en: 'catch up on', ru: 'наверстать (сон, дела, сериал)', example: 'I was catching up on sleep all Sunday morning.' }
  ],
  15: [
    { en: 'realize', ru: 'осознать / понять', example: "I've just realized I left my charger at home." },
    { en: 'improve', ru: 'улучшить(ся)', example: 'His English has really improved over the last few months.' },
    { en: 'solve', ru: 'решить (проблему/задачу)', example: "We've finally solved that annoying bug." },
    { en: 'run out of', ru: 'закончиться (о запасе)', example: 'My phone has run out of battery again.' }
  ],
  16: [
    { en: 'reply', ru: 'ответить (на сообщение)', example: "He hasn't replied to my message yet." },
    { en: 'release', ru: 'выпустить (альбом, фильм, обнову)', example: "They've just released a new track on streaming." },
    { en: 'confirm', ru: 'подтвердить', example: "They haven't confirmed our table reservation yet." },
    { en: 'make up one’s mind', ru: 'принять решение / определиться', example: "I haven't made up my mind about the gift yet." }
  ],
  18: [
    { en: 'local', ru: 'местный', example: "We've been visiting that local bakery for two years." },
    { en: 'regular', ru: 'постоянный клиент / регулярный', example: "I've been a regular at this coffee shop since autumn." },
    { en: 'loyal', ru: 'верный / постоянный', example: "He's been a loyal fan of that club since middle school." },
    { en: 'get used to', ru: 'привыкнуть к чему-то', example: "I've lived here for a year and finally got used to the noise." }
  ],
  20: [
    { en: 'recent', ru: 'недавний', example: 'Have you seen any recent movies worth recommending?' },
    { en: 'rough', ru: 'тяжёлый / непростой', example: 'Yesterday I had a rough day, so I went to bed early.' },
    { en: 'unexpected', ru: 'неожиданный', example: 'We ran into some unexpected trouble on the road yesterday.' },
    { en: 'save up for', ru: 'копить на что-то', example: "I've saved up enough for new headphones." }
  ],
  21: [
    { en: 'waterproof', ru: 'водонепроницаемый', example: 'This jacket is made of waterproof fabric.' },
    { en: 'authentic', ru: 'настоящий / аутентичный', example: 'The sauce is made from an authentic Italian recipe.' },
    { en: 'damaged', ru: 'повреждённый', example: 'The package was damaged before it arrived.' },
    { en: 'be based on', ru: 'быть основанным на', example: 'The movie is based on a true story.' }
  ],
  26: [
    { en: 'postpone', ru: 'отложить / перенести', example: "We're going to postpone the trip until next weekend." },
    { en: 'explore', ru: 'исследовать / погулять по месту', example: "We're going to explore a new district tomorrow." },
    { en: 'compare', ru: 'сравнить', example: "I'm going to compare a few laptops before buying one." },
    { en: 'book in advance', ru: 'бронировать заранее', example: "We're going to book the train tickets in advance." }
  ],
  29: [
    { en: 'hesitate', ru: 'сомневаться / колебаться', example: 'I might hesitate at first, but I usually agree in the end.' },
    { en: 'cancel', ru: 'отменить', example: 'They might cancel the outdoor match because of the wind.' },
    { en: 'switch', ru: 'поменять / переключиться', example: 'We might switch to another café if this one is noisy.' },
    { en: 'drop by', ru: 'заскочить ненадолго', example: 'I might drop by your place later if I finish early.' }
  ],
  30: [
    { en: 'manage', ru: 'справиться / суметь', example: 'Even on a busy week, I can usually manage my schedule.' },
    { en: 'fluent', ru: 'свободный / беглый (о языке)', example: 'With regular practice, you can become really fluent.' },
    { en: 'handle', ru: 'справиться / уладить', example: "Don't worry, I can handle the tickets myself." },
    { en: 'pull it off', ru: 'справиться / провернуть сложное', example: "It's a tight deadline, but we can pull it off." }
  ],
  31: [
    { en: 'strict', ru: 'строгий', example: 'The rules at the entrance are pretty strict, so you must bring ID.' },
    { en: 'casual', ru: 'повседневный / неформальный', example: "It's a casual dinner, so you don't have to wear a suit." },
    { en: 'optional', ru: 'необязательный', example: 'Attendance at that talk is optional, so you do not need to come.' },
    { en: 'dress up', ru: 'наряжаться (официально)', example: "You don't have to dress up — just wear something comfortable." }
  ],
  38: [
    { en: 'convenient', ru: 'удобный (по месту/времени)', example: "There's a very convenient bus stop right outside." },
    { en: 'queue', ru: 'очередь', example: 'There was a huge queue at the entrance to the exhibition.' },
    { en: 'spacious', ru: 'просторный', example: "There's a spacious lounge on the second floor." },
    { en: 'plenty of time', ru: 'полно времени', example: "Don't worry, there's plenty of time before the show." }
  ],
  65: [
    { en: 'luggage', ru: 'багаж (неисчисл.)', example: 'How much luggage are you taking for a three-day trip?' },
    { en: 'equipment', ru: 'оборудование / снаряжение (неисчисл.)', example: 'Good audio equipment makes a huge difference.' },
    { en: 'furniture', ru: 'мебель (неисчисл.)', example: "There isn't much furniture in the living room yet." },
    { en: 'a piece of advice', ru: 'один совет (исчисл. форма)', example: 'Let me give you a piece of advice about buying a laptop.' }
  ],
  69: [
    { en: 'ordinary', ru: 'обычный / рядовой', example: 'It started like an ordinary Tuesday, then everything changed.' },
    { en: 'atmosphere', ru: 'атмосфера / обстановка', example: 'The atmosphere in that little jazz bar is incredible.' },
    { en: 'shortcut', ru: 'короткий путь / срез', example: 'I found a quick shortcut through the park.' },
    { en: 'on the way', ru: 'по дороге', example: "Let's grab something cold on the way to the park." }
  ],
  99: [
    { en: 'remind', ru: 'напомнить', example: 'If I forget about the tickets, remind me tonight.' },
    { en: 'definitely', ru: 'точно / определённо', example: "If the weather stays warm, we'll definitely go to the park." },
    { en: 'ruin', ru: 'испортить', example: "If we don't hurry, the rain will ruin our picnic." },
    { en: 'let someone know', ru: 'дать знать / написать', example: "If my plans change, I'll let you know right away." }
  ],
  103: [
    { en: 'midnight', ru: 'полночь', example: 'The new season drops on streaming at midnight.' },
    { en: 'sunrise', ru: 'рассвет', example: 'We got up at sunrise to catch the early train.' },
    { en: 'deadline', ru: 'крайний срок / дедлайн', example: 'We have to send the draft on Friday before the deadline.' },
    { en: 'in the morning', ru: 'утром', example: 'I prefer running in the morning when the streets are empty.' }
  ]
};
