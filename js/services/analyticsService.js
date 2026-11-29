import { CONFIG } from '../config.js?v=6';

/**
 * События визита и формирование UTM-ссылок для «Мосбилета».
 */
export class AnalyticsService {
  constructor({ enabled = true } = {}) {
    this.enabled = enabled;
    this.visitId = Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, '0'),
    ).join('');
    this.campaignOverride = null;
    this.initData = null;
    this.pending = [];
  }

  setCampaign(campaign) {
    if (/^[a-zA-Z0-9_-]{1,128}$/.test(campaign || '')) {
      this.campaignOverride = campaign;
    }
  }

  buildMosbiletUrl(baseUrl, showId, sessionId) {
    const url = new URL(baseUrl);
    url.searchParams.set('utm_source', CONFIG.UTM_SOURCE);
    url.searchParams.set('utm_medium', CONFIG.UTM_MEDIUM);
    url.searchParams.set('utm_campaign', this.campaignOverride || CONFIG.UTM_CAMPAIGN);
    url.searchParams.set('utm_content', `${showId}_${sessionId}`);
    return url.href;
  }

  setTelegramInitData(initData) {
    this.initData = initData || '';
    if (this.initData) {
      for (const entry of this.pending) this.send(entry);
    }
    this.pending = [];
  }

  send({ event, show_id, session_id, campaign }) {
    const body = JSON.stringify({
      type: event,
      show_id,
      session_id,
      campaign: campaign ?? this.campaignOverride,
      initData: this.initData,
    });
    // Django принимает JSON в text/plain, чтобы Beacon мог отправить его на отдельный origin.
    try {
      if (navigator.sendBeacon?.(CONFIG.ANALYTICS_URL, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return;
    } catch (_) {}

    void fetch(CONFIG.ANALYTICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body,
      keepalive: true,
    }).catch(() => {});
  }

  track(event, { show_id = null, session_id = null, entry_point, sendToBackend = true } = {}) {
    if (!this.enabled) return;
    const entry = {
      event,
      created_at: new Date().toISOString(),
      visit_id: this.visitId,
      show_id,
      session_id,
      campaign: this.campaignOverride,
      entry_point,
    };

    if (sendToBackend && CONFIG.ANALYTICS_URL) {
      if (this.initData) this.send(entry);
      else if (this.initData === null && this.pending.length < 20) this.pending.push(entry);
    }

    // Отправка в Яндекс.Метрику сработает только если явно задан тестовый/боевой METRIKA_ID
    if (CONFIG.METRIKA_ID && typeof window.ym === 'function') {
      try {
        window.ym(CONFIG.METRIKA_ID, 'reachGoal', event, entry);
      } catch (_) {}
    }
  }
}
