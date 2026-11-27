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
   * Фильтрация каталога по сцене, возрасту, Пушкинской карте и наличию билетов.
   */
  filterShows({ stage = 'all', age = 'all', pushkaOnly = false, hideSoldOut = false } = {}) {
    return this._shows.filter((show) => {
      if (stage !== 'all' && show.stage !== stage) return false;
      if (age !== 'all' && show.ageGroup !== age) return false;
      if (pushkaOnly && !show.pushkinCard) return false;
      if (hideSoldOut) {
        const hasAvailable = show.sessions.some((s) => s.status === 'available');
        if (!hasAvailable) return false;
      }
      return true;
    });
  }
}
