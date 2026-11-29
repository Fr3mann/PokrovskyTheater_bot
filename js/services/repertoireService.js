import { CONFIG } from '../config.js?v=6';
import { prepareSessions } from '../models/schedule.js?v=3';
import { castNameKey, theaterCast } from '../models/theaterCast.js?v=2';

// Снимок афиши театра за декабрь 2026 и январь 2027.
// https://pokrovka-teatr.ru/afisha
const YANDEX_CLIENT_KEY = '9e57245b-13e0-46ba-b269-f3594fa31d03';

function yandex(id, day, time, sessionKey, status = 'available') {
  return {
    id,
    startsAt: `${day}T${time}:00+03:00`,
    status,
    ticketUrl: `https://widget.afisha.yandex.ru/w/sessions/${sessionKey}?clientKey=${YANDEX_CLIENT_KEY}`,
  };
}

function mosbilet(id, day, time, performanceId) {
  return {
    id,
    startsAt: `${day}T${time}:00+03:00`,
    status: 'available',
    ticketUrl: `https://tickets-external.mos.ru/widget/wv2/ticket-selection?eventId=157763&performanceId=${performanceId}&agentId=museum249_notmos`,
  };
}

const FALLBACK_SHOWS = [
  {
    id: 'karenina',
    title: 'Анна Каренина',
    genre: 'Драма',
    author: 'Лев Толстой',
    director: 'Дмитрий Бикбаев',
    stage: 'main',
    ageRating: '16+',
    duration: '2 ч 45 мин • 1 антракт',
    productionTeam: [
      { role: 'Автор', name: 'Лев Толстой' },
      { role: 'Драматург', name: 'Андрей Горбатый-мл.' },
      { role: 'Режиссёр-постановщик', name: 'Дмитрий Бикбаев' },
      { role: 'Художники-постановщики', name: 'Мария Гуткова, Андрей Черкасов' },
      { role: 'Художник по костюмам', name: 'Вадим Мерлис' },
      { role: 'Мультимедиа-художник', name: 'Мария Гуткова' },
      { role: 'Программирование голографического оформления', name: 'Надежда Скорик' },
      { role: 'Графическое оформление', name: 'Димитрий Папиж' },
      { role: 'Композитор', name: 'Арам Мирзоянц' },
      { role: 'Художник по гриму', name: 'Анастасия Шилова' },
      { role: 'Хореограф-постановщик', name: 'Ирина Левакова' },
    ],
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Премьера сезона',
    description: 'История любви, выбора и прощения по роману Толстого. Судьба Анны разворачивается в камерном зале, где пространство создают свет, проекции и генеративная графика.',
    image: 'https://static.tildacdn.com/tild6539-3532-4365-a561-666635376130/_19201080.jpg',
    imageFallback: './assets/posters/karenina.webp',
    portrait: './assets/posters/karenina-portrait.jpg',
    sessions: [
      yandex('ak-1912', '2026-12-19', '19:00', 'MzEwNXw4MjE4OTl8MTQ0NzY0NzJ8MTc5NzY5NjAwMDAwMA=='),
      yandex('ak-2012', '2026-12-20', '19:00', 'MzEwNXw4MjE4OTl8MTQ0NzY0NzJ8MTc5Nzc4MjQwMDAwMA=='),
      yandex('ak-0901', '2027-01-09', '19:00', 'MzEwNXw4MjE4OTl8MTQ0NzY0NzJ8MTc5OTUxMDQwMDAwMA=='),
      yandex('ak-1001', '2027-01-10', '19:00', 'MzEwNXw4MjE4OTl8MTQ0NzY0NzJ8MTc5OTU5NjgwMDAwMA=='),
    ],
  },
  {
    id: 'chudo',
    title: 'Обыкновенное чудо',
    genre: 'Музыкальный спектакль',
    author: 'Евгений Шварц',
    director: 'Ася Желвакова',
    stage: 'main',
    ageRating: '16+',
    duration: '2 ч • с антрактом',
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Премьера',
    description: 'Волшебник сочиняет сказку, но теряет власть над героями, когда они влюбляются. Пьеса Шварца звучит как музыкальный спектакль с авторскими песнями и танцами, а зрители сидят за столиками, как в кабаре.',
    image: 'https://optim.tildacdn.com/tila6130-3234-4737-b235-626661623264/-/resize/800x/-/format/webp/obyknovennoe-chudo.jpg.webp',
    imageFallback: './assets/posters/stage-chamber.webp',
    sessions: [
      mosbilet('ch-0412', '2026-12-04', '19:30', '62637255'),
      mosbilet('ch-0512', '2026-12-05', '19:30', '62629029'),
      yandex('ch-1201', '2027-01-12', '19:00', 'MzEwNXw5MjE1NTV8MTUzNzA5MTV8MTc5OTc2OTYwMDAwMA=='),
      yandex('ch-1301', '2027-01-13', '19:00', 'MzEwNXw5MjE1NTV8MTUzNzA5MTV8MTc5OTg1NjAwMDAwMA=='),
    ],
  },
  {
    id: 'konyok',
    title: 'Конёк-горбунок',
    genre: 'Сказка',
    author: 'Пётр Ершов',
    director: 'Евгений Булдаков',
    stage: 'small',
    ageGroup: 'kids',
    ageRating: '5+',
    duration: '1 ч 5 мин • без антракта',
    badgeText: 'Для всей семьи',
    description: 'Иванушка и его находчивый друг Конёк отправляются за Жар-птицей и встречают Царь-девицу. В постановке по Ершову фольклор соседствует с джазом, а балалайка и саксофон звучат вживую.',
    image: 'https://static.tildacdn.com/tild3864-3937-4161-a234-383361313137/photo_2026-10-21_13-.jpg',
    imageFallback: './assets/posters/konyok.webp',
    sessions: [
      yandex('kg-0612', '2026-12-06', '12:00', 'MzEwNXwzNTQ5NzB8MTM0NDE0ODZ8MTc5NjU0NzYwMDAwMA=='),
      yandex('kg-0612b', '2026-12-06', '15:00', 'MzEwNXwzNTQ5NzB8MTM0NDE0ODZ8MTc5NjU1ODQwMDAwMA=='),
    ],
  },
  {
    id: 'stanislavsky',
    title: 'Станиславский / Чехов',
    genre: 'Философская комедия',
    author: 'Амина Жаман',
    director: 'Амина Жаман',
    stage: 'main',
    ageRating: '12+',
    duration: '1 ч 15 мин • без антракта',
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Мировая премьера',
    description: 'Берлин, 1928 год. Константин Станиславский встречается в кафе с Михаилом Чеховым. Разговор о театре и возвращении в Москву раскрывает творческий спор учителя и ученика.',
    image: 'https://optim.tildacdn.com/tild3632-3233-4234-a630-316161343861/-/resize/800x/-/format/webp/photo.jpg.webp',
    imageFallback: './assets/posters/stage-chamber.webp',
    sessions: [
      yandex('sc-0612', '2026-12-06', '19:00', 'MzEwNXw5MDEzMjF8MTQ4Mjk0NTZ8MTc5NjU3MjgwMDAwMA=='),
      yandex('sc-1701', '2027-01-17', '19:00', 'MzEwNXw5MDEzMjF8MTQ4Mjk0NTZ8MTgwMDIwMTYwMDAwMA=='),
    ],
  },
  {
    id: 'twilight',
    title: 'Москва. Сумерки',
    genre: 'Готический водевиль',
    author: 'Алексей Толстой',
    director: 'Дмитрий Бикбаев',
    stage: 'main',
    ageRating: '12+',
    duration: '1 ч 40 мин • без антракта',
    badgeText: 'Хит сезона',
    description: 'Влюбившись в Дашу, Руневский узнаёт о проклятии её семьи. Вместе с Рыбаренко он ищет способ спасти её от вампирши Сугробиной.',
    image: 'https://static.tildacdn.com/tild6164-6239-4638-a537-653565613438/TW_afisha_GOR_3000_1.png',
    sessions: [
      yandex('tw-0812', '2026-12-08', '19:00', 'MzEwNXw3MjU0MTh8MTI2MjQ5MDR8MTc5Njc0NTYwMDAwMA=='),
    ],
  },
  {
    id: 'molitva',
    title: 'Поминальная молитва',
    genre: 'Драма, притча',
    author: 'Григорий Горин',
    director: 'Геннадий Шапошников',
    stage: 'main',
    ageRating: '12+',
    duration: '2 ч 15 мин • 1 антракт',
    badgeText: 'Хит театра',
    description: 'История молочника Тевье и его семьи по пьесе Григория Горина. Решения дочерей заставляют Тевье заново осмыслить веру и семейные традиции.',
    image: 'https://static.tildacdn.com/tild6664-3133-4338-b563-616233313364/IMG_1461_resized.jpg',
    sessions: [
      yandex('pm-0912', '2026-12-09', '19:00', 'MzEwNXwzNTQ5NTh8MTAzMDQ5OTl8MTc5NjgzMjAwMDAwMA==', 'sold_out'),
    ],
  },
  {
    id: 'talanty',
    title: 'Таланты и поклонники',
    genre: 'Лирическая комедия',
    author: 'Александр Островский',
    director: 'Степан Даниловых',
    stage: 'main',
    ageRating: '16+',
    duration: '2 ч • 1 антракт',
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Премьера',
    description: 'Молодая актриса Александра Негина пытается удержаться на сцене провинциального театра. Ей предстоит выбирать между любовью, независимостью и помощью влиятельного поклонника.',
    image: 'https://static.tildacdn.com/tild6563-6536-4938-b365-616135383362/ref.png',
    sessions: [
      yandex('tp-1012', '2026-12-10', '19:00', 'MzEwNXw4ODU0Nzd8MTEyMTk3NTN8MTc5NjkxODQwMDAwMA=='),
      yandex('tp-2201', '2027-01-22', '19:00', 'MzEwNXw4ODU0Nzd8MTEyMTk3NTN8MTgwMDYzMzYwMDAwMA=='),
    ],
  },
  {
    id: 'dostoevsky',
    title: 'Человек есть тайна',
    genre: 'Медиаарт-исследование',
    author: 'Мария Гуткова',
    stage: 'small',
    ageRating: '16+',
    duration: '45 мин • без антракта',
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Премьера',
    description: 'Медиахудожница Настасья создаёт цифрового собеседника на основе наследия Достоевского. Разговор с его голографическим образом становится спектаклем о близости и одиночестве.',
    image: 'https://static.tildacdn.com/tila6362-3065-4263-b333-323234613661/_169.jpeg',
    sessions: [
      yandex('dt-1112', '2026-12-11', '19:00', 'MzEwNXw5MTI2OTR8MTUxMTQ5NDN8MTc5NzAwNDgwMDAwMA=='),
    ],
  },
  {
    id: 'dubrovsky',
    title: 'Дубровский',
    genre: 'Драма',
    author: 'Александр Пушкин',
    director: 'Сергей Посельский',
    stage: 'main',
    ageRating: '12+',
    duration: '2 ч 10 мин • без антракта',
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Премьера',
    description: 'После ссоры двух помещиков Владимир Дубровский теряет отчий дом. План мести осложняется, когда он влюбляется в дочь Троекурова.',
    image: 'https://static.tildacdn.com/tild6233-6463-4565-a631-343763626638/compressed_IMG_5304.JPG',
    sessions: [
      yandex('db-1212', '2026-12-12', '19:00', 'MzEwNXw3NzgxNjh8MTAzMDQ5OTl8MTc5NzA5MTIwMDAwMA==', 'sold_out'),
      yandex('db-1312', '2026-12-13', '19:00', 'MzEwNXw3NzgxNjh8MTAzMDQ5OTl8MTc5NzE3NzYwMDAwMA==', 'sold_out'),
      yandex('db-1901', '2027-01-19', '19:00', 'MzEwNXw3NzgxNjh8MTAzMDQ5OTl8MTgwMDM3NDQwMDAwMA=='),
      yandex('db-2001', '2027-01-20', '19:00', 'MzEwNXw3NzgxNjh8MTAzMDQ5OTl8MTgwMDQ2MDgwMDAwMA=='),
    ],
  },
  {
    id: 'durochka',
    title: 'Дурочка',
    genre: 'Комедия',
    author: 'Лопе де Вега',
    director: 'Пётр Орлов',
    stage: 'main',
    ageRating: '12+',
    duration: '1 ч 45 мин • 1 антракт',
    badgeText: 'Мультимедиа',
    description: 'Испанский дворянин собирается выдать замуж дочерей Нису и Финею. Ум, приданое и внезапная влюблённость меняют планы сестёр и их женихов.',
    image: 'https://static.tildacdn.com/tild6430-6338-4231-a336-396366383561/compressed_IMG_8446.jpg',
    sessions: [
      yandex('du-1612', '2026-12-16', '19:00', 'MzEwNXw4Nzk4NHwxMDMwNDk5OXwxNzk3NDM2ODAwMDAw'),
      yandex('du-1712', '2026-12-17', '19:00', 'MzEwNXw4Nzk4NHwxMDMwNDk5OXwxNzk3NTIzMjAwMDAw'),
      yandex('du-2801', '2027-01-28', '19:00', 'MzEwNXw4Nzk4NHwxMDMwNDk5OXwxODAxMTUyMDAwMDAw'),
    ],
  },
  {
    id: 'portrait',
    title: 'Портрет женщины',
    genre: 'Спектакль-артперформанс',
    author: 'Александра Халипская',
    stage: 'small',
    ageRating: '12+',
    duration: '1 ч 15 мин • без антракта',
    isPremiere: true,
    tags: ['важный'],
    badgeText: 'Премьера',
    description: 'Александра Халипская пишет портрет Фаины Раневской прямо на сцене. Разговор со зрителями и история актрисы становятся частью картины.',
    image: 'https://static.tildacdn.com/tila6339-6238-4864-b836-373833393764/IMG_8492_1.jpg',
    sessions: [
      yandex('pw-1812', '2026-12-18', '19:00', 'MzEwNXw5MTI2ODF8MTUxMTQ5NDN8MTc5NzYwOTYwMDAwMA=='),
    ],
  },
  {
    id: 'goreotuma',
    title: 'Горе от ума',
    genre: 'Комедия',
    author: 'Александр Грибоедов',
    director: 'Сергей Арцибашев',
    stage: 'main',
    ageRating: '12+',
    duration: '2 ч • 1 антракт',
    badgeText: 'Хит театра',
    description: 'Чацкий возвращается в Москву и надеется встретить прежнюю Софью. Столкновение с фамусовским обществом превращает визит в спор о взглядах, выгоде и репутации.',
    image: 'https://static.tildacdn.com/tild6238-3235-4237-b661-313962323362/compressed_IMG_9680j.webp',
    sessions: [
      yandex('gu-2301', '2027-01-23', '19:00', 'MzEwNXwzMzIxNXwxMTIxOTc1M3wxODAwNzIwMDAwMDAw'),
    ],
  },
];

function normalizeApiShow(show) {
  if (typeof show?.id !== 'string' || typeof show.title !== 'string'
    || !Array.isArray(show.sessions)) throw new TypeError('Некорректная карточка афиши');

  const local = FALLBACK_SHOWS.find(({ id, title }) => id === show.id || castNameKey(title) === castNameKey(show.title));
  const localCast = local ? theaterCast[local.id] : [];
  const roles = new Map(localCast.map(([name, role]) => [castNameKey(name), role]));
  const actors = show.cast ?? show.actors;
  const cast = Array.isArray(actors) ? actors
    .filter((actor) => typeof actor?.name === 'string')
    .map((actor) => ({ ...actor, role: actor.role ?? roles.get(castNameKey(actor.name)) }))
    : localCast.map(([name, role]) => ({ name, role }));

  return {
    ageGroup: local?.ageGroup ?? (parseInt(show.ageRating, 10) <= 6 ? 'kids' : 'adult'),
    genre: local?.genre,
    duration: local?.duration,
    productionTeam: show.author === undefined && show.director === undefined
      ? local?.productionTeam : undefined,
    imageFallback: local?.imageFallback,
    portrait: local?.portrait,
    tags: show.isPremiere ? local?.tags ?? ['важный'] : [],
    ...show,
    image: show.image || local?.image,
    legacyId: local?.id,
    cast,
    sessions: prepareSessions(show.sessions),
  };
}

/** Загружает опубликованный репертуар Django или последний снимок афиши. */
export class RepertoireService {
  async loadShows() {
    if (CONFIG.DATA_URL) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(CONFIG.DATA_URL, { cache: 'no-cache', signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data?.shows)) {
          return data.shows.map(normalizeApiShow);
        }
      } catch (_) {
        // Статический запуск и недоступный API используют встроенную афишу.
      } finally {
        clearTimeout(timeout);
      }
    }

    return FALLBACK_SHOWS.map((show) => ({
      ageGroup: 'adult',
      ...show,
      fromSnapshot: true,
      legacyId: show.id === 'karenina' ? 'anna-karenina' : undefined,
      cast: theaterCast[show.id].map(([name, role]) => ({ name, role })),
      sessions: prepareSessions(show.sessions),
    }));
  }
}
