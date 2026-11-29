import { sessionDayKey } from './schedule.js?v=3';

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
    if (!id) return null;
    return this._shows.find((show) => show.id === id)
      ?? this._shows.find((show) => show.legacyId === id)
      ?? null;
  }

  /**
   * Возвращает сеансы спектакля с учётом бизнес-правил:
   * - отменённые показы (canceled) всегда скрыты;
   * - sold_out скрываются при активном флаге hideSoldOut.
   */
  getVisibleSessions(show, { hideSoldOut = false, month = 'all', day = null } = {}) {
    if (!show || !Array.isArray(show.sessions)) return [];
    return show.sessions.filter((session) => {
      if (session.status === 'canceled') return false;
      if (hideSoldOut && session.status === 'sold_out') return false;
      if (month !== 'all' && session.month !== month) return false;
      return !day || sessionDayKey(session) === day;
    });
  }

  /**
   * Фильтрация каталога по сцене, возрасту, Пушкинской карте и наличию билетов.
   */
  filterShows({ stage = 'all', age = 'all', pushkaOnly = false, hideSoldOut = false, month = 'all', day = null, query = '' } = {}) {
    const words = searchKey(query).split(/\s+/).filter(Boolean);
    return this._shows.filter((show) => {
      if (stage !== 'all' && show.stage !== stage) return false;
      if (age !== 'all' && show.ageGroup !== age) return false;
      if (pushkaOnly && !show.pushkinCard) return false;
      if (words.length) {
        const title = searchKey(show.title);
        if (!words.every((word) => title.includes(word))) return false;
      }
      const sessions = this.getVisibleSessions(show, { month, hideSoldOut, day });
      if (hideSoldOut || month !== 'all' || day) return sessions.length > 0;
      return true;
    });
  }
}
function searchKey(value) {
  return String(value ?? '').trim().toLocaleLowerCase('ru').replace(/ё/g, 'е');
}
