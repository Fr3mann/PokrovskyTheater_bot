import { monthKey, prepareSessions } from './schedule.js?v=2';

const TITLES = [
  'Белые ночи', 'Сад в сумерках', 'Последний трамвай', 'Город на воде', 'Письма из дома',
  'Снежная сказка', 'За кулисами', 'Четыре окна', 'Чайка над рекой', 'Дом с секретом',
  'Кукольный лес', 'Урок музыки', 'Три разговора', 'Долгая дорога', 'Ночь перед премьерой',
  'Двенадцать дверей', 'Шум за стеной', 'Гости в полночь', 'Пятое письмо', 'Тайна фонаря',
];

const FORMATS = ['Спектакль', 'Сценическое чтение', 'Театральная встреча', 'Камерный вечер', 'Мастер-класс'];
const POSTERS = ['karenina', 'stage-chamber', 'konyok', 'saltan'];

export function makeStressRepertoire() {
  const [year, month] = monthKey(new Date()).split('-').map(Number);

  return Array.from({ length: 100 }, (_, index) => {
    const date = new Date(Date.UTC(year, month + index % 3, 1));
    const period = date.toISOString().slice(0, 7);
    const day = String(1 + Math.floor(index / 3) % 27).padStart(2, '0');
    const kids = index % 5 < 2;
    const time = kids ? '12:00' : (index % 2 ? '19:30' : '19:00');

    return {
      id: `demo-${index + 1}`,
      title: `${FORMATS[Math.floor(index / TITLES.length)]} «${TITLES[index % TITLES.length]}»`,
      genre: FORMATS[Math.floor(index / TITLES.length)],
      stage: index % 2 ? 'main' : 'small',
      ageGroup: kids ? 'kids' : 'adult',
      ageRating: kids ? '6+' : '16+',
      pushkinCard: index % 3 !== 0,
      tags: index % 17 === 0 ? ['важный'] : [],
      duration: kids ? '50 мин' : '1 ч 30 мин',
      image: `./assets/posters/${POSTERS[index % POSTERS.length]}.webp`,
      sessions: prepareSessions([{
        id: `demo-session-${index + 1}`,
        startsAt: `${period}-${day}T${time}:00+03:00`,
        status: index % 7 === 0 ? 'sold_out' : 'unavailable',
        demo: true,
      }]),
    };
  });
}
