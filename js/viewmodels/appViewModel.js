import { CONFIG } from '../config.js';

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

    this.state = {
      view: 'catalog',       // 'catalog' | 'detail'
      activeShowId: null,
      activeShowEntryPoint: null,
      stageFilter: 'all',    // 'all' | 'main' | 'small'
      ageFilter: 'all',      // 'all' | 'adult' | 'kids'
      pushkaOnly: false,
      hideSoldOut: false,
      activeMonth: 'all',    // 'all' | 'dec' | 'jan'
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
    const filteredShows = this.model.filterShows({
      stage: this.state.stageFilter,
      age: this.state.ageFilter,
      pushkaOnly: this.state.pushkaOnly,
      hideSoldOut: this.state.hideSoldOut,
    });

    const activeShow = this.state.activeShowId
      ? this.model.getShowById(this.state.activeShowId)
      : null;

    const activeShowSessions = activeShow
      ? this.model.getVisibleSessions(activeShow, {
          hideSoldOut: this.state.hideSoldOut,
          month: this.state.activeMonth,
        })
      : [];

    return {
      ...this.state,
      filteredShows,
      activeShow,
      activeShowSessions,
      getCardSessions: (show) =>
        this.model.getVisibleSessions(show, { hideSoldOut: this.state.hideSoldOut }).slice(0, 3),
      getTicketUrl: (showId, session) =>
        this.analytics.buildMosbiletUrl(session.ticketUrl, showId, session.id),
    };
  }

  // --- Команды (Actions) ---

  setStageFilter(stage) {
    this.tg.haptic('light');
    this.state.stageFilter = stage;
    this._notify();
  }

  setAgeFilter(age) {
    this.tg.haptic('light');
    this.state.ageFilter = age;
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
    this.state.pushkaOnly = false;
    this.state.hideSoldOut = false;
    this._notify();
  }

  openShow(showId, entryPoint = 'catalog') {
    const show = this.model.getShowById(showId);
    if (!show) return;
    this.tg.haptic('light');
    this.state.view = 'detail';
    this.state.activeShowId = showId;
    this.state.activeShowEntryPoint = entryPoint;
    this.state.activeMonth = 'all';
    this.tg.setBackButtonVisible(true);
    this.analytics.track('view_show', { show_id: showId, entry_point: entryPoint });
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
    this.tg.haptic('light');
    this.state.activeMonth = month;
    this._notify();
  }

  /**
   * Обработка клика «Билеты».
   * Возвращает true, если ссылка открыта через Telegram SDK (нужно вызвать e.preventDefault()).
   */
  buyTicket(sessionId) {
    const show = this.model.getShowById(this.state.activeShowId);
    if (!show) return false;
    const session = show.sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== 'available') return false;

    this.tg.haptic('medium');
    const finalUrl = this.analytics.buildMosbiletUrl(session.ticketUrl, show.id, session.id);
    this.analytics.track('click_buy_ticket', {
      show_id: show.id,
      session_id: session.id,
      entry_point: this.state.activeShowEntryPoint,
    });

    return this.tg.openExternalLink(finalUrl);
  }

  copyActiveDeeplink() {
    if (!this.state.activeShowId) return;
    const link = `https://t.me/${CONFIG.BOT_USERNAME}?startapp=${this.state.activeShowId}`;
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
