/**
 * Адаптер для работы с Telegram WebApp SDK.
 * Изолирует вызовы window.Telegram.WebApp от ViewModel и View.
 */
export class TelegramService {
  constructor() {
    this.tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;
    this.isRealTelegram = Boolean(this.tg && this.tg.initData && this.tg.initData.length > 0);
  }

  init(onBackClick) {
    if (!this.tg) return;
    try {
      this.tg.ready();
      this.tg.expand();
      if (typeof this.tg.setHeaderColor === 'function') {
        this.tg.setHeaderColor('#08080A');
      }
      if (typeof this.tg.setBackgroundColor === 'function') {
        this.tg.setBackgroundColor('#08080A');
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
   * Открывает внешнюю ссылку (Мосбилет) нативно внутри Telegram.
   * Возвращает true, если переход обработан Telegram SDK.
   */
  openExternalLink(url) {
    if (this.isRealTelegram && this.tg && typeof this.tg.openLink === 'function') {
      this.tg.openLink(url);
      return true;
    }
    return false;
  }

  /**
   * Читает start_param из Telegram (?startapp=karenina или karenina__campaign)
   * либо из query-параметров браузера для локального тестирования.
   */
  getStartParam() {
    const tgParam = this.tg?.initDataUnsafe?.start_param || '';
    const urlParams = new URLSearchParams(window.location.search);
    const queryParam = urlParams.get('startapp') || urlParams.get('tgWebAppStartParam') || '';
    const raw = (tgParam || queryParam).trim();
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
