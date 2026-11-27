import { CONFIG } from '../config.js';

/**
 * Сервис сквозной аналитики и формирования UTM-ссылок для «Мосбилета».
 */
export class AnalyticsService {
  constructor() {
    this.events = [];
    this.campaignOverride = null;
  }

  setCampaign(campaign) {
    if (campaign) this.campaignOverride = campaign;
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

  track(eventName, payload = {}) {
    const entry = {
      event: eventName,
      ts: new Date().toISOString(),
      ...payload,
    };
    this.events.push(entry);

    // Отправка в Яндекс.Метрику сработает только если явно задан тестовый/боевой METRIKA_ID
    if (CONFIG.METRIKA_ID && typeof window.ym === 'function') {
      try {
        window.ym(CONFIG.METRIKA_ID, 'reachGoal', eventName, payload);
      } catch (_) {}
    }
  }
}
