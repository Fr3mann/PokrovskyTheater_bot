import { CONFIG } from '../config.js';

/**
 * Локальные данные репертуара (фоллбэк, если DATA_URL ещё не подключён).
 * Все ссылки ведут напрямую в «Мосбилет» без перехода на сайт театра.
 */
const FALLBACK_SHOWS = [
  {
    id: 'karenina',
    title: 'Анна Каренина',
    author: 'Лев Толстой',
    director: 'Дмитрий Бикбаев',
    stage: 'main',
    stageLabel: 'Основная сцена',
    ageGroup: 'adult',
    ageRating: '16+',
    duration: '2 ч 45 мин • 1 антракт',
    isPremiere: true,
    pushkinCard: true,
    rating: '9.9',
    badgeText: 'Премьера сезона',
    shortHook: 'Первый в России драматический мультимедиа-спектакль без единой аналоговой декорации.',
    description: 'История страсти и выбора в пространстве видеопроекций, генеративной графики, света и голограмм. Камерный зал на 100 мест создаёт эффект полного погружения.',
    highlightNote: 'Мультимедийная сценография без аналоговых декораций — видно и слышно с любого ряда.',
    image: './assets/posters/karenina.webp',
    sessions: [
      { id: 'ak-1912', month: 'dec', dateLabel: '19 дек, сб', time: '19:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/event/584183257/' },
      { id: 'ak-2012', month: 'dec', dateLabel: '20 дек, вс', time: '19:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/event/584183257/' },
      { id: 'ak-2612', month: 'dec', dateLabel: '26 дек, сб', time: '19:00', status: 'sold_out', ticketUrl: 'https://bilet.mos.ru/event/584183257/' },
      { id: 'ak-2912', month: 'dec', dateLabel: '29 дек, вт', time: '19:00', status: 'canceled', ticketUrl: 'https://bilet.mos.ru/event/584183257/' },
      { id: 'ak-0401', month: 'jan', dateLabel: '4 янв, пн', time: '19:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/event/584183257/' },
    ],
  },
  {
    id: 'chudo',
    title: 'Обыкновенное чудо',
    author: 'Евгений Шварц',
    director: 'Покровка.Театр',
    stage: 'main',
    stageLabel: 'Основная сцена',
    ageGroup: 'adult',
    ageRating: '16+',
    duration: 'Музыкальный спектакль',
    isPremiere: true,
    pushkinCard: true,
    rating: null,
    badgeText: 'Премьера',
    shortHook: 'Музыкальный спектакль с прямым переходом в виджет выбора мест «Мосбилета» v2.',
    description: 'Современное прочтение знаменитой сказки-притчи о любви и чуде. Билеты открываются напрямую в виджете выбора мест Мосбилета без посредников.',
    highlightNote: 'Прямые ссылки на виджет выбора мест tickets-external.mos.ru (agentId=museum249_notmos).',
    image: './assets/posters/stage-chamber.webp',
    sessions: [
      { id: 'ch-0412', month: 'dec', dateLabel: '4 дек, пт', time: '19:30', status: 'available', ticketUrl: 'https://tickets-external.mos.ru/widget/wv2/ticket-selection?eventId=157763&performanceId=62637255&agentId=museum249_notmos' },
      { id: 'ch-0512', month: 'dec', dateLabel: '5 дек, сб', time: '19:30', status: 'available', ticketUrl: 'https://tickets-external.mos.ru/widget/wv2/ticket-selection?eventId=157763&performanceId=62629029&agentId=museum249_notmos' },
    ],
  },
  {
    id: 'stanislavsky',
    title: 'Станиславский / Чехов',
    author: 'Амина Жаман',
    director: 'Мировая премьера',
    stage: 'small',
    stageLabel: 'Малая сцена',
    ageGroup: 'adult',
    ageRating: '16+',
    duration: 'Философская комедия',
    isPremiere: true,
    pushkinCard: true,
    rating: null,
    badgeText: 'Мировая премьера',
    shortHook: 'Авторский спектакль о диалоге двух гениев русского театра в камерном пространстве.',
    description: 'Тонкая философская комедия о том, как рождается театр и почему споры Станиславского и Чехова до сих пор отзываются в каждом зрителе.',
    highlightNote: 'Прямая карточка мероприятия в Мосбилете (event/730807257).',
    image: './assets/posters/stage-chamber.webp',
    sessions: [
      { id: 'sc-0612', month: 'dec', dateLabel: '6 дек, вс', time: '19:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/event/730807257/' },
      { id: 'sc-2212', month: 'dec', dateLabel: '22 дек, вт', time: '19:00', status: 'sold_out', ticketUrl: 'https://bilet.mos.ru/event/730807257/' },
      { id: 'sc-0601', month: 'jan', dateLabel: '6 янв, ср', time: '19:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/event/730807257/' },
    ],
  },
  {
    id: 'konyok',
    title: 'Конёк-Горбунок',
    author: 'Пётр Ершов',
    director: 'Евгений Булдаков',
    stage: 'small',
    stageLabel: 'Малая сцена • 20 мест',
    ageGroup: 'kids',
    ageRating: '5+',
    duration: '1 ч 5 мин • без антракта',
    isPremiere: true,
    pushkinCard: false,
    rating: null,
    badgeText: 'Для всей семьи',
    shortHook: 'Интерактивная сказка на Малой сцене: мультимедийный декор, живая балалайка и саксофон.',
    description: 'Формат «Выходные в театре всей семьёй» без барьера между сценой и залом: дети сидят совсем близко к происходящему, а гостей ждут сладкие угощения.',
    highlightNote: 'Всего 20 мест на Малой сцене — билеты на выходные разбирают заранее.',
    image: './assets/posters/konyok.webp',
    sessions: [
      { id: 'kg-0612', month: 'dec', dateLabel: '6 дек, вс', time: '12:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
      { id: 'kg-2712', month: 'dec', dateLabel: '27 дек, вс', time: '11:00', status: 'sold_out', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
      { id: 'kg-2712b', month: 'dec', dateLabel: '27 дек, вс', time: '14:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
      { id: 'kg-0301', month: 'jan', dateLabel: '3 янв, вс', time: '12:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
    ],
  },
  {
    id: 'saltan',
    title: 'Сказка о царе Салтане',
    author: 'Александр Пушкин',
    director: 'Арина Бессергенева',
    stage: 'main',
    stageLabel: 'Основная сцена',
    ageGroup: 'kids',
    ageRating: '6+',
    duration: '1 ч 30 мин • без антракта',
    isPremiere: false,
    pushkinCard: true,
    rating: '10',
    badgeText: 'Хит театра',
    shortHook: 'Волшебная пушкинская история с цирковыми трюками, клоунскими номерами и превращениями.',
    description: 'Яркий спектакль для всей семьи: князь Гвидон, Царевна-Лебедь, 33 богатыря и три путешествия через море. Интересно и детям, и взрослым.',
    highlightNote: '«И взрослым, и детям было одинаково интересно. Очень хотим прийти ещё.» — Яндекс.Афиша',
    image: './assets/posters/saltan.webp',
    sessions: [
      { id: 'cs-2012', month: 'dec', dateLabel: '20 дек, вс', time: '12:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
      { id: 'cs-2812', month: 'dec', dateLabel: '28 дек, пн', time: '12:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
      { id: 'cs-0201', month: 'jan', dateLabel: '2 янв, сб', time: '12:00', status: 'sold_out', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
      { id: 'cs-0501', month: 'jan', dateLabel: '5 янв, вт', time: '12:00', status: 'available', ticketUrl: 'https://bilet.mos.ru/venues/97211/' },
    ],
  },
];

/**
 * Сервис загрузки репертуара: поддерживает внешний JSON (Google Таблицы) с фоллбэком.
 */
export class RepertoireService {
  async loadShows() {
    if (!CONFIG.DATA_URL) {
      return FALLBACK_SHOWS;
    }
    try {
      const res = await fetch(CONFIG.DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return Array.isArray(data?.shows) ? data.shows : FALLBACK_SHOWS;
    } catch (_) {
      return FALLBACK_SHOWS;
    }
  }
}
