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
