/**
 * Адаптер для работы с Telegram WebApp SDK.
 * Изолирует вызовы window.Telegram.WebApp от ViewModel и View.
 */
export class TelegramService {
  constructor() {
    this.tg = window.Telegram?.WebApp ?? null;
  }

  get isRealTelegram() {
    return Boolean(this.tg?.initData);
  }

  init(onBackClick) {
    this.tg = window.Telegram?.WebApp ?? null;
    if (!this.tg) return;
    try {
      this.tg.ready();
      this.tg.expand();
      if (typeof this.tg.setHeaderColor === 'function') {
        this.tg.setHeaderColor('#222222');
      }
      if (typeof this.tg.setBackgroundColor === 'function') {
        this.tg.setBackgroundColor('#222222');
      }
      if (this.tg.BackButton && typeof onBackClick === 'function') {
        this.tg.BackButton.onClick(onBackClick);
      }
    } catch (_) {
      // Безопасный fallback вне Telegram
    }
  }

  setBackButtonVisible(visible) {
    if (!this.tg || !this.tg.BackButton) return;
    try {
      if (visible) this.tg.BackButton.show();
      else this.tg.BackButton.hide();
    } catch (_) {}
  }

  haptic(style = 'light') {
    try {
      if (this.tg && this.tg.HapticFeedback) {
        this.tg.HapticFeedback.impactOccurred(style);
      }
    } catch (_) {}
  }

  /**
   * Открывает ссылку билетного сервиса через Telegram.
   * Возвращает true, если переход обработан Telegram SDK.
   */
  openExternalLink(url) {
    if (!this.isRealTelegram || typeof this.tg?.openLink !== 'function') return false;
    try {
      this.tg.openLink(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Читает start_param из Telegram (?startapp=karenina или karenina__campaign)
   * либо из query-параметров браузера для локального тестирования.
   */
  getStartParam() {
    const tgParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param || '';
    const urlParams = new URLSearchParams(window.location.search);
    const launchParams = new URLSearchParams(window.location.hash?.slice(1));
    const queryParam = urlParams.get('startapp') || urlParams.get('tgWebAppStartParam');
    const initParam = new URLSearchParams(launchParams.get('tgWebAppData') || '').get('start_param');
    const raw = (tgParam || queryParam || launchParams.get('tgWebAppStartParam') || initParam || '').trim();
    if (!raw) return { slug: null, campaign: null };

    const [slug, campaign] = raw.split('__');
    return { slug: slug || null, campaign: campaign || null };
  }

  copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => this._fallbackCopy(text));
    }
    this._fallbackCopy(text);
    return Promise.resolve();
  }

  _fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
  }
}
