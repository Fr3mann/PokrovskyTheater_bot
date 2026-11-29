# Покровка.Театр — Telegram Mini App (MVVM)

Лёгкое клиентское веб-приложение на чистом JavaScript (ES Modules) и HTML по архитектуре **MVVM** без тяжёлых сборщиков.

## Архитектура (MVVM)

- **`index.html` + `styles/main.css` + `js/views/`** — **View**: разметка, стили и рендер DOM. Не содержит бизнес-логики, только подписывается на состояние ViewModel и вызывает её команды.
- **`js/viewmodels/appViewModel.js`** — **ViewModel**: реактивное состояние (`stageFilter`, `ageFilter`, `pushkaOnly`, `hideSoldOut`, `view`), вычисляемые списки и команды пользователя (`openShow`, `buyTicket`, `copyActiveDeeplink`).
- **`js/models/repertoireModel.js`** — **Model**: доменная логика фильтрации репертуара, скрытия отменённых (`canceled`) и раскупленных (`sold_out`) показов.
- **`js/services/`** — адаптеры внешних зависимостей (`telegramService.js`, `analyticsService.js`, `repertoireService.js`).
- **`js/app.js`** — точка сборки (Composition Root).

## Быстрый запуск локально

ES-модули (`type="module"`) требуют HTTP-сервера (просто открыть `index.html` через `file://` браузер заблокирует по CORS):

```bash
npx serve .
# или через Python:
python3 -m http.server 8080
```

## Деплой для Telegram BotFather

1. Загрузи папку целиком на **GitHub Pages**, **Netlify Drop** или **Vercel** (нужен HTTPS).
2. В `js/config.js` укажи `BOT_USERNAME` своего бота.
3. В `@BotFather` выполни `/newapp` (или настрой Menu Button) и вставь полученный HTTPS-адрес.

## Аналитика

Витрина отправляет JSON в `POST /api/events/`. По умолчанию
`CONFIG.ANALYTICS_URL` пуст, поэтому отправка отключена. Для включения аналитики
укажите в `js/config.js` полный URL бэкенда, например
`https://api.example.com/api/events/`. Если бэкенд находится на другом домене,
разрешите на сервере CORS для домена витрины. Обычный статический сервер
показывает витрину, но для записи событий нужен этот маршрут на бэкенде.

Поле `initData` с данными `Telegram.WebApp.initData` обязательно в каждом
запросе и проверяется бэкендом. Без `initData` клиент не отправляет событие.

Пример тела запроса:

```json
{
  "type": "click_buy",
  "show_id": "chudo",
  "session_id": "ch-0412",
  "campaign": "december_post",
  "initData": "query_id=...&user=...&auth_date=...&hash=..."
}
```

- `open_app` отправляется один раз при запуске страницы, до загрузки репертуара.
  Оба ID афиши равны `null`.
- `view_show` отправляется при открытии карточки. У него есть `show_id`, а
  `session_id` равен `null`.
- `click_buy` отправляется при нажатии «Билеты» у доступного показа. У него есть
  оба ID.

Метка `campaign` берётся из ссылки вида `?startapp=chudo__december_post` и
равна `null` для запуска без метки. Нажатие «Билеты» измеряет интерес к покупке.
Подтверждение оплаты в этот набор событий не входит.
