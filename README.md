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
3. В `@BotFather` настрой Main Mini App и укажи HTTPS-адрес витрины. Если используешь
   отдельное именованное приложение, впиши его короткое имя в `MINI_APP_SHORT_NAME`.

Для постов в Telegram используй ссылку `https://t.me/<bot>?startapp` на всю афишу
или `https://t.me/<bot>?startapp=chudo__december_post` на спектакль с меткой поста.
Для именованного приложения добавь `/<short_name>` после имени бота.

## Подключение к Django

Инструкция запуска API и админки есть в [README Django](https://github.com/Fr3mann/PokrovskyTheater_adminpanel#быстрый-запуск-в-docker).
На `localhost` и `127.0.0.1` витрина по умолчанию ищет Django на порту 8000.
Добавьте полный origin витрины, например `http://localhost:8080`, в
`CORS_ALLOWED_ORIGINS` в `.env` Django. В опубликованной версии по умолчанию
витрина обращается к своему домену. Если Django опубликован отдельно, укажите
его HTTPS-origin в `PUBLISHED_API_ORIGIN` в `js/config.js`. Для GitHub Pages
добавьте `https://fr3mann.github.io` в `CORS_ALLOWED_ORIGINS` Django.

Афиша загружается через `GET /api/shows/`. Ответ `{"shows":[]}` даёт пустую афишу.
При недоступном API приложение показывает встроенный снимок расписания.

## Аналитика

Mini App отправляет JSON в `POST /api/events/` с типом содержимого `text/plain`.
Django проверяет подпись `initData` Telegram. В обычном браузере и в деморежиме
события на сервер не отправляются.

Тело запроса при переходе к покупке выглядит так.

```json
{
  "type": "click_buy",
  "show_id": "anna-karenina",
  "session_id": "anna-karenina-1912",
  "campaign": "december_post",
  "initData": "query_id=...&user=...&auth_date=...&hash=..."
}
```

- `open_app` отправляется при запуске страницы. Оба ID равны `null`.
- `view_show` отправляется при открытии карточки и содержит ID спектакля.
- `click_buy` отправляется при переходе к билетам и содержит ID спектакля и показа.

`campaign` берётся из ссылки вида `?startapp=anna-karenina__december_post`.
При запуске без метки передаётся `null`.
