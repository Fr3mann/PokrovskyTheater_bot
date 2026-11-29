export const MONTH_ORDER = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

export const MONTH_NAMES_RU = {
  jan: 'Янв', feb: 'Фев', mar: 'Мар', apr: 'Апр',
  may: 'Май', jun: 'Июн', jul: 'Июл', aug: 'Авг',
  sep: 'Сен', oct: 'Окт', nov: 'Ноя', dec: 'Дек',
};

/**
 * Model: доменные сущности и бизнес-правила репертуара.
 * Не зависит от DOM и Telegram UI.
 */
export class RepertoireModel {
  constructor(shows = []) {
    this._shows = shows;
  }

  setShows(shows) {
    this._shows = Array.isArray(shows) ? shows : [];
  }

  getAllShows() {
    return this._shows;
  }

  getShowById(id) {
    return this._shows.find((show) => show.id === id) || null;
  }

  /**
   * Возвращает сеансы спектакля с учётом бизнес-правил:
   * - отменённые показы (canceled) всегда скрыты;
   * - sold_out скрываются при активном флаге hideSoldOut.
   */
  getVisibleSessions(show, { hideSoldOut = false, month = 'all' } = {}) {
    if (!show || !Array.isArray(show.sessions)) return [];
    return show.sessions.filter((session) => {
      if (session.status === 'canceled') return false;
      if (hideSoldOut && session.status === 'sold_out') return false;
      if (month !== 'all' && session.month !== month) return false;
      return true;
    });
  }

  /**
   * Фильтрация каталога по сцене, Пушкинской карте и наличию билетов.
   */
  filterShows({ stage = 'all', pushkaOnly = false, hideSoldOut = false } = {}) {
    return this._shows.filter((show) => {
      if (stage !== 'all' && show.stage !== stage) return false;
      if (pushkaOnly && !show.pushkinCard) return false;
      if (hideSoldOut) {
        const hasAvailable = show.sessions.some((s) => s.status === 'available');
        if (!hasAvailable) return false;
      }
      return true;
    });
  }

  /**
   * Месяцы, реально присутствующие в сеансах всех спектаклей
   * (для подписи периода и фильтра по месяцам).
   */
  getAvailableMonths() {
    const seen = new Map();
    this._shows.forEach((show) => {
      (show.sessions || []).forEach((session) => {
        if (!session.month) return;
        const key = `${session.year || ''}-${session.month}`;
        if (!seen.has(key)) {
          seen.set(key, { month: session.month, year: session.year || null });
        }
      });
    });
    return [...seen.values()].sort((a, b) =>
      (a.year || 0) - (b.year || 0)
      || MONTH_ORDER.indexOf(a.month) - MONTH_ORDER.indexOf(b.month)
    );
  }
}
