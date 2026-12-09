// Расписание МИСИС — группа БЭН-26-6-2
// week: 'both' | 'upper' (верхняя / нечётная) | 'lower' (нижняя / чётная)
// day: 1 = Пн, 2 = Вт, 3 = Ср, 4 = Чт, 5 = Пт, 6 = Сб

export const SCHEDULE_GROUP = 'БЭН-26-6-2';

export const DAY_NAMES = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
  0: 'Воскресенье'
};

export const DAY_SHORT = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
  6: 'Сб',
  0: 'Вс'
};

export const DEFAULT_SCHEDULE = [
  // Понедельник
  { id: 'mon-1', day: 1, week: 'both', start: '09:00', end: '10:35', title: 'Математика', kind: 'Лекция', room: 'Л-746' },
  { id: 'mon-2', day: 1, week: 'both', start: '10:50', end: '12:25', title: 'Иностранный язык', kind: 'Практика', room: 'Каф. ИЯКТ' },
  { id: 'mon-3u', day: 1, week: 'upper', start: '12:40', end: '14:15', title: 'Химия', kind: 'Практика', room: 'К-519' },
  { id: 'mon-4u', day: 1, week: 'upper', start: '14:30', end: '16:05', title: 'Информатика и основы ИИ', kind: 'Лекция', room: 'Л-518' },

  // Вторник
  { id: 'tue-1', day: 2, week: 'both', start: '08:30', end: '10:00', title: 'Физическая культура', kind: 'Практика', room: 'СК Беляево' },
  { id: 'tue-2u', day: 2, week: 'upper', start: '10:50', end: '12:25', title: 'Физика', kind: 'Лекция', room: 'Л-556' },
  { id: 'tue-2l', day: 2, week: 'lower', start: '10:50', end: '12:25', title: 'Информатика и основы ИИ', kind: 'Практика', room: 'Г-529-УВЦ' },
  { id: 'tue-3u', day: 2, week: 'upper', start: '12:40', end: '14:15', title: 'Основы рос. государственности', kind: 'Лекция', room: 'Л-512' },
  { id: 'tue-3l', day: 2, week: 'lower', start: '12:40', end: '14:15', title: 'История России', kind: 'Лекция', room: 'Л-512' },
  { id: 'tue-4', day: 2, week: 'both', start: '14:30', end: '16:05', title: 'Математика', kind: 'Практика', room: 'Л-613' },

  // Среда
  { id: 'wed-2u', day: 3, week: 'upper', start: '10:50', end: '12:25', title: 'Иностранный язык', kind: 'Практика', room: 'Каф. ИЯКТ' },
  { id: 'wed-3', day: 3, week: 'both', start: '12:40', end: '14:15', title: 'Аналитическая геометрия', kind: 'Лекция', room: 'Л-746' },
  { id: 'wed-4', day: 3, week: 'both', start: '14:30', end: '16:05', title: 'Аналитическая геометрия', kind: 'Практика', room: 'Л-613' },
  { id: 'wed-5', day: 3, week: 'both', start: '16:20', end: '17:55', title: 'Основы рос. государственности', kind: 'Практика', room: 'А-515' },

  // Четверг
  { id: 'thu-2', day: 4, week: 'both', start: '10:50', end: '12:25', title: 'Химия', kind: 'Лекция', room: 'К-212' },
  { id: 'thu-3', day: 4, week: 'both', start: '12:40', end: '14:15', title: 'Математика', kind: 'Практика', room: 'Л-609' },
  { id: 'thu-4', day: 4, week: 'both', start: '14:30', end: '16:05', title: 'Химия', kind: 'Лабораторная', room: '1 п.г. К-531 · 2 п.г. К-529б' },
  { id: 'thu-5u', day: 4, week: 'upper', start: '16:20', end: '17:55', title: 'Инженерная и комп. графика', kind: 'Практика', room: 'Г-510а-УВЦ' },
  { id: 'thu-5l', day: 4, week: 'lower', start: '16:20', end: '17:55', title: 'Инженерная и комп. графика', kind: 'Практика', room: 'Г-514-УВЦ' },

  // Пятница
  { id: 'fri-2', day: 5, week: 'both', start: '10:50', end: '12:25', title: 'История России', kind: 'Лекция', room: 'Л-512' },
  { id: 'fri-3', day: 5, week: 'both', start: '12:40', end: '14:15', title: 'Физика', kind: 'Практика', room: 'Л-645' },
  { id: 'fri-4u', day: 5, week: 'upper', start: '14:30', end: '16:05', title: 'Информатика и основы ИИ', kind: 'Лабораторная', room: 'Л-652-УВЦ' },
  { id: 'fri-4l', day: 5, week: 'lower', start: '14:30', end: '16:05', title: 'История России', kind: 'Практика', room: 'А-515' },
  { id: 'fri-5u', day: 5, week: 'upper', start: '16:20', end: '17:55', title: 'Информатика и основы ИИ', kind: 'Лабораторная', room: 'Л-652-УВЦ' },
  { id: 'fri-5l', day: 5, week: 'lower', start: '16:20', end: '17:55', title: 'Информатика и основы ИИ', kind: 'Лабораторная', room: 'Л-810-УВЦ' }
];
