import { CONFIG } from '../config.js?v=5';
import { sessionDayKey } from '../models/schedule.js?v=3';

/**
 * ViewModel: хранит реактивное состояние интерфейса, вычисляемые свойства и команды.
 * Ничего не знает о DOM — общается с View через паттерн подписки (Observer).
 */
export class AppViewModel {
  constructor({ model, telegramService, analyticsService }) {
    this.model = model;
    this.tg = telegramService;
    this.analytics = analyticsService;
    this._listeners = new Set();
    const catalogMonths = [...new Set(model.getAllShows().flatMap((show) =>
      model.getVisibleSessions(show).map((session) => session.month)
    ).filter(Boolean))].sort();
    this.catalogMonths = catalogMonths;

    this.state = {
      view: 'catalog',       // 'catalog' | 'detail'
      activeShowId: null,
      activeShowEntryPoint: null,
      stageFilter: 'all',    // 'all' | 'main' | 'small'
      ageFilter: 'all',      // 'all' | 'adult' | 'kids'
      query: '',
      pushkaOnly: false,
      hideSoldOut: false,
      catalogMonth: 'all',
      catalogDay: null,
      activeMonth: 'all',
      activeDay: null,
      activeHideSoldOut: false,
      toastMessage: null,
    };
  }

  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _notify() {
    const snapshot = this.getSnapshot();
    this._listeners.forEach((listener) => listener(snapshot));
  }

  /**
   * Возвращает готовый срез состояния и вычисляемых данных для View.
   */
  getSnapshot() {
    const filters = {
      stage: this.state.stageFilter,
      age: this.state.ageFilter,
      pushkaOnly: this.state.pushkaOnly,
      hideSoldOut: this.state.hideSoldOut,
      query: this.state.query,
    };
    const filteredShows = this.model.filterShows({
      ...filters, month: this.state.catalogMonth, day: this.state.catalogDay,
    });
    const calendarDays = new Map();
    for (const show of this.model.filterShows(filters)) {
      for (const session of this.model.getVisibleSessions(show, filters)) {
        const day = sessionDayKey(session);
        if (!day) continue;
        const hasTickets = session.status === 'available' && !session.demo;
        calendarDays.set(day, Boolean(calendarDays.get(day) || hasTickets));
      }
    }

    const activeShow = this.state.activeShowId
      ? this.model.getShowById(this.state.activeShowId)
      : null;

    const allShowSessions = activeShow ? this.model.getVisibleSessions(activeShow) : [];
    const activeShowSessions = activeShow
      ? this.model.getVisibleSessions(activeShow, {
          hideSoldOut: this.state.activeHideSoldOut,
          month: this.state.activeMonth,
          day: this.state.activeDay,
        })
      : [];

    return {
      ...this.state,
      filteredShows,
      catalogSize: this.model.getAllShows().length,
      catalogMonths: this.catalogMonths,
      calendarDays,
      activeShow,
      activeShowSessions,
      nextShowSession: allShowSessions[0],
      activeShowMonths: [...new Set(allShowSessions
        .filter((session) => !this.state.activeHideSoldOut || session.status !== 'sold_out')
        .map((session) => session.month))],
      getCardSessions: (show) =>
        this.model.getVisibleSessions(show, {
          hideSoldOut: this.state.hideSoldOut,
          month: this.state.view === 'catalog' ? this.state.catalogMonth : 'all',
          day: this.state.view === 'catalog' ? this.state.catalogDay : null,
        }),
      getTicketUrl: (showId, session) => this.getTicketUrl(showId, session),
    };
  }

  // --- Команды (Actions) ---

  setStageFilter(stage) {
    if (this.state.stageFilter === stage) return;
    this.tg.haptic('light');
    this.state.stageFilter = stage;
    this._notify();
  }

  setCatalogMonth(month) {
    if ((!this.state.catalogDay && this.state.catalogMonth === month)
      || (month !== 'all' && !this.catalogMonths.includes(month))) return;
    this.tg.haptic('light');
    this.state.catalogMonth = month;
    this.state.catalogDay = null;
    this._notify();
  }

  setCatalogDay(day) {
    if (this.state.catalogDay === day || !this.getSnapshot().calendarDays.has(day)) return;
    this.tg.haptic('light');
    this.state.catalogDay = day;
    this.state.catalogMonth = day.slice(0, 7);
    this._notify();
  }

  setAgeFilter(age) {
    if (this.state.ageFilter === age) return;
    this.tg.haptic('light');
    this.state.ageFilter = age;
    this._notify();
  }

  setQuery(query) {
    if (query === this.state.query) return;
    this.state.query = query;
    this._notify();
  }

  togglePushkaOnly() {
    this.tg.haptic('light');
    this.state.pushkaOnly = !this.state.pushkaOnly;
    this._notify();
  }

  toggleHideSoldOut() {
    this.tg.haptic('light');
    this.state.hideSoldOut = !this.state.hideSoldOut;
    this._notify();
  }

  resetFilters() {
    this.tg.haptic('light');
    this.state.stageFilter = 'all';
    this.state.ageFilter = 'all';
    this.state.query = '';
    this.state.pushkaOnly = false;
    this.state.hideSoldOut = false;
    this.state.catalogMonth = 'all';
    this.state.catalogDay = null;
    this._notify();
  }

  openShow(showId, entryPoint = 'catalog', month = 'all') {
    const show = this.model.getShowById(showId);
    if (!show) return;
    this.tg.haptic('light');
    this.state.view = 'detail';
    this.state.activeShowId = show.id;
    this.state.activeShowEntryPoint = entryPoint;
    this.state.activeMonth = month;
    this.state.activeDay = entryPoint === 'catalog' ? this.state.catalogDay : null;
    this.state.activeHideSoldOut = this.state.hideSoldOut;
    this.tg.setBackButtonVisible(true);
    this.analytics.track('view_show', {
      show_id: show.id,
      entry_point: entryPoint,
      sendToBackend: !show.fromSnapshot,
    });
    this._notify();
  }

  goToCatalog() {
    this.tg.haptic('light');
    this.state.view = 'catalog';
    this.state.activeShowId = null;
    this.state.activeShowEntryPoint = null;
    this.tg.setBackButtonVisible(false);
    this._notify();
  }

  setActiveMonth(month) {
    if (this.state.activeMonth === month && !this.state.activeDay) return;
    this.tg.haptic('light');
    this.state.activeMonth = month;
    this.state.activeDay = null;
    this._notify();
  }

  resetScheduleFilters() {
    this.tg.haptic('light');
    this.state.activeMonth = 'all';
    this.state.activeDay = null;
    this.state.activeHideSoldOut = false;
    this._notify();
  }

  getTicketUrl(showId, session) {
    if (session?.status !== 'available' || session.ticketMode === 'box_office' || !session.ticketUrl) return null;

    try {
      const url = new URL(session.ticketUrl);
      if (url.protocol !== 'https:' || url.username || url.password) return null;
      if (url.origin === 'https://widget.afisha.yandex.ru'
        && /^\/w\/sessions\/[A-Za-z0-9_+%=-]+\/?$/.test(url.pathname)
        && url.searchParams.get('clientKey')) return url.href;
      if (url.hostname !== 'bilet.mos.ru' && url.hostname !== 'tickets-external.mos.ru') return null;
      return this.analytics.buildMosbiletUrl(url.href, showId, session.id);
    } catch {
      return null;
    }
  }

  buyTicket(sessionId) {
    const show = this.model.getShowById(this.state.activeShowId);
    if (!show) return null;
    const session = show.sessions.find((s) => s.id === sessionId);
    const ticketUrl = this.getTicketUrl(show.id, session);
    if (!ticketUrl) return null;

    this.tg.haptic('medium');
    this.analytics.track('click_buy', {
      show_id: show.id,
      session_id: session.id,
      entry_point: this.state.activeShowEntryPoint,
      sendToBackend: !show.fromSnapshot,
    });

    return ticketUrl;
  }

  copyActiveDeeplink() {
    if (!this.state.activeShowId) return;
    const appPath = [CONFIG.BOT_USERNAME, CONFIG.MINI_APP_SHORT_NAME].filter(Boolean).join('/');
    const link = `https://t.me/${appPath}?startapp=${encodeURIComponent(this.state.activeShowId)}`;
    this.tg.copyToClipboard(link).then(() => {
      this.tg.haptic('light');
      this.showToast(`Диплинк скопирован: ?startapp=${this.state.activeShowId}`);
    });
  }

  showToast(message) {
    this.state.toastMessage = message;
    this._notify();
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.state.toastMessage = null;
      this._notify();
    }, 2400);
  }
}
