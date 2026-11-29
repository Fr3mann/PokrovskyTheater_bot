import { CONFIG } from '../config.js';

/**
 * События визита и формирование UTM-ссылок для «Мосбилета».
 */
export class AnalyticsService {
  constructor() {
    this.visitId = Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (byte) => byte.toString(16).padStart(2, '0'),
    ).join('');
    this.campaignOverride = null;
  }

  setCampaign(campaign) {
    if (/^[a-zA-Z0-9_-]{1,128}$/.test(campaign || '')) {
      this.campaignOverride = campaign;
    }
  }

  buildMosbiletUrl(baseUrl, showId, sessionId) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const params = new URLSearchParams({
      utm_source: CONFIG.UTM_SOURCE,
      utm_medium: CONFIG.UTM_MEDIUM,
      utm_campaign: this.campaignOverride || CONFIG.UTM_CAMPAIGN,
      utm_content: `${showId}_${sessionId}`,
    });
    return `${baseUrl}${sep}${params.toString()}`;
  }

  track(event, { show_id = null, session_id = null, entry_point } = {}) {
    const entry = {
      event,
      created_at: new Date().toISOString(),
      visit_id: this.visitId,
      show_id,
      session_id,
      campaign: this.campaignOverride,
      entry_point,
    };

    // Отправка в Яндекс.Метрику сработает только если явно задан тестовый/боевой METRIKA_ID
    if (CONFIG.METRIKA_ID && typeof window.ym === 'function') {
      try {
        window.ym(CONFIG.METRIKA_ID, 'reachGoal', event, entry);
      } catch (_) {}
    }

    const initData = window.Telegram?.WebApp?.initData;
    if (CONFIG.ANALYTICS_URL && initData) {
      const body = JSON.stringify({
        type: event,
        show_id,
        session_id,
        campaign: this.campaignOverride || null,
        initData,
      });
      let sent = false;

      if (typeof navigator.sendBeacon === 'function') {
        try {
          sent = navigator.sendBeacon(
            CONFIG.ANALYTICS_URL,
            new Blob([body], { type: 'text/plain;charset=UTF-8' }),
          );
        } catch (_) {}
      }

      if (!sent) {
        fetch(CONFIG.ANALYTICS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    }
  }
}
