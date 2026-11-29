/**
 * Конфигурация приложения «Покровка.Театр» Mini App.
 */
export const CONFIG = Object.freeze({
  BOT_USERNAME: 'PokrovkaTheater_bot',
  DATA_URL: '',                       // HTTPS-адрес API /api/shows/ (ngrok или боевой домен)
  ANALYTICS_URL: '',                  // HTTPS-адрес API /api/events/ (тот же хост)
  METRIKA_ID: '',                     // тестовый ID Яндекс.Метрики (не боевой ID театра)
  UTM_SOURCE: 'tg_miniapp',
  UTM_MEDIUM: 'telegram',
  UTM_CAMPAIGN: 'pokrovka_afisha',
});
