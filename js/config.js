/**
 * Конфигурация приложения «Покровка.Театр» Mini App.
 */
// HTTPS-origin опубликованного Django без завершающего слеша.
// Пустое значение подходит, когда фронт и Django работают на одном домене.
const PUBLISHED_API_ORIGIN = 'https://replies-athens-gsm-maryland.trycloudflare.com';
const localHost = globalThis.location?.hostname;
const apiOrigin = localHost === 'localhost' || localHost === '127.0.0.1'
  ? `http://${localHost}:8000` : PUBLISHED_API_ORIGIN;

export const CONFIG = Object.freeze({
  BOT_USERNAME: 'PokrovkaTheater_bot',
  MINI_APP_SHORT_NAME: '', // Пусто для Main Mini App. Иначе short name из BotFather.
  DATA_URL: `${apiOrigin}/api/shows/`,
  ANALYTICS_URL: `${apiOrigin}/api/events/`,
  METRIKA_ID: '',                     // тестовый ID Яндекс.Метрики (не боевой ID театра)
  UTM_SOURCE: 'tg_miniapp',
  UTM_MEDIUM: 'telegram',
  UTM_CAMPAIGN: 'pokrovka_afisha',
});
