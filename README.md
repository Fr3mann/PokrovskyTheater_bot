# Покровка.Театр — Telegram Mini App

Статический каталог афиши театра «Покровка.Театр» для Telegram Mini App.
Приложение написано на чистом JavaScript (ES Modules), HTML и CSS с архитектурой
**MVVM** — без фреймворка и обязательного этапа сборки.

Бэкенд и админпанель находятся в отдельном репозитории:
[`PokrovskyTheater_adminpanel`](https://github.com/Fr3mann/PokrovskyTheater_adminpanel).

> Ветка `develop` содержит Mini App. Отдельный бот на aiogram 3 с командами
> `/start` и `/start <slug>` относится к следующему этапу разработки.

## Возможности

- каталог спектаклей с постерами, анонсами и ближайшими сеансами;
- фильтры по сцене, Пушкинской карте и наличию доступных билетов;
- фильтр сеансов по месяцам, включая сортировку по годам;
- карточка спектакля с автором, постановщиком, актёрами и их фотографиями;
- цены с поддержкой копеек, статусы `available` и `sold_out`;
- переход к покупке на разрешённые страницы Мосбилета;
- загрузка реального репертуара из Django API;
- встроенные демонстрационные данные при недоступном API;
- диплинки на спектакль и рекламные метки;
- события аналитики `open_app`, `view_show`, `click_buy`;
- адаптация под Telegram WebApp SDK и обычный браузер.

## Технологии

- JavaScript, ES Modules;
- HTML5 и CSS;
- Tailwind через CDN;
- Telegram WebApp SDK;
- статический хостинг — GitHub Pages, Netlify, Vercel или любой HTTPS-сервер.

Сборка и установка npm-зависимостей для работы приложения не требуются.

## Структура и MVVM

```text
.
├── index.html
├── styles/
│   └── main.css
├── assets/
└── js/
    ├── app.js                         # Composition Root: сборка приложения
    ├── config.js                      # API, бот, Метрика и UTM
    ├── models/
    │   └── repertoireModel.js         # фильтрация и правила репертуара
    ├── viewmodels/
    │   └── appViewModel.js            # состояние и команды пользователя
    ├── views/
    │   ├── catalogView.js             # каталог
    │   └── detailView.js              # карточка спектакля
    └── services/
        ├── repertoireService.js       # загрузка API и fallback
        ├── telegramService.js         # Telegram SDK и диплинки
        └── analyticsService.js        # события и UTM
```

- **View** (`index.html`, `styles/`, `js/views/`) отвечает только за DOM и отображение.
- **ViewModel** хранит состояние фильтров, каталога и открытой карточки.
  Она не обращается к DOM напрямую.
- **Model** содержит бизнес-правила фильтрации спектаклей и сеансов.
- **Services** изолируют API, Telegram SDK и аналитику.

## Локальный запуск

Открывать `index.html` через `file://` нельзя: браузер заблокирует ES Modules.
Нужен обычный HTTP-сервер.

### Python

```bash
python -m http.server 8080
```

### Node.js

```bash
npx serve .
```

После запуска откройте адрес из терминала, например `http://localhost:8080`.
В обычном браузере доступен интерфейс и тестовые диплинки, но часть функций
Telegram — BackButton, HapticFeedback и настоящий `initData` — недоступна.

## Конфигурация

Все основные настройки находятся в `js/config.js`:

```js
export const CONFIG = Object.freeze({
  BOT_USERNAME: 'PokrovkaTheater_bot',
  DATA_URL: 'https://api.example.com/api/shows/',
  ANALYTICS_URL: 'https://api.example.com/api/events/',
  METRIKA_ID: '',
  UTM_SOURCE: 'tg_miniapp',
  UTM_MEDIUM: 'telegram',
  UTM_CAMPAIGN: 'pokrovka_afisha',
});
```

- `BOT_USERNAME` — username бота без `@`; используется для ссылок `startapp`.
- `DATA_URL` — полный HTTPS-адрес `GET /api/shows/`.
- `ANALYTICS_URL` — полный HTTPS-адрес `POST /api/events/`.
- `METRIKA_ID` — идентификатор Яндекс.Метрики; пустое значение отключает её.
- `UTM_*` — параметры, добавляемые к билетным ссылкам.

Если `DATA_URL` пуст, приложение использует встроенный `FALLBACK_SHOWS`.
Если `ANALYTICS_URL` пуст, отправка событий отключена.

**В `config.js` нельзя помещать токен бота или другие секреты.** Этот файл
загружается в браузер каждому пользователю.

## Подключение к бэкенду

1. Запустите админпанель и API из репозитория `PokrovskyTheater_adminpanel`.
2. Опубликуйте API по HTTPS. Для временной разработки можно использовать
   Cloudflare Quick Tunnel:

   ```bash
   cloudflared tunnel --url http://localhost:8000 --no-autoupdate
   ```

3. Укажите полученный домен в `DATA_URL` и `ANALYTICS_URL`.
4. На бэкенде добавьте origin Mini App в `CORS_ALLOWED_ORIGINS`, например
   `https://<username>.github.io`. Путь `/PokrovskyTheater_bot/` в origin не входит.
5. Добавьте домен API в `ALLOWED_HOSTS`, а его HTTPS-URL — в
   `CSRF_TRUSTED_ORIGINS`.
6. Откройте `DATA_URL` в браузере: ожидается JSON с ключом `shows`.

Бесплатный Quick Tunnel выдаёт новый адрес после перезапуска. В этом случае
обновите обе настройки и конфигурацию Django. Для постоянной работы нужен
постоянный HTTPS-домен.

### Ожидаемый формат каталога

```json
{
  "shows": [
    {
      "id": "anna-karenina",
      "title": "Анна Каренина",
      "author": "Лев Толстой",
      "director": "Имя постановщика",
      "stage": "main",
      "stageLabel": "Основная сцена",
      "ageRating": "16+",
      "isPremiere": true,
      "pushkinCard": true,
      "badgeText": "Премьера сезона",
      "shortHook": "Короткий анонс",
      "description": "Полное описание",
      "image": "https://api.example.com/media/posters/poster.webp",
      "actors": [
        { "name": "Имя актёра", "photo": null }
      ],
      "sessions": [
        {
          "id": "anna-karenina-1912",
          "month": "dec",
          "year": 2026,
          "dateLabel": "19 дек, сб",
          "time": "19:00",
          "status": "available",
          "price": 1500.5,
          "ticketUrl": "https://bilet.mos.ru/event/123/"
        }
      ]
    }
  ]
}
```

`price: null` означает, что цена не указана. Пустой `badgeText` скрывает плашку.
Бэкенд не возвращает отменённые и прошедшие сеансы. Клиент дополнительно скрывает
`canceled`, а `sold_out` показывает зачёркнутыми или скрывает соответствующим фильтром.

При сетевой ошибке, неуспешном HTTP-статусе или некорректной структуре ответа
используется `FALLBACK_SHOWS`. Корректный ответ `{"shows":[]}` означает пустой
опубликованный репертуар, а не ошибку.

## Диплинки

Формат ссылок:

```text
https://t.me/PokrovkaTheater_bot?startapp=<show_slug>
https://t.me/PokrovkaTheater_bot?startapp=<show_slug>__<campaign>
```

Примеры:

```text
https://t.me/PokrovkaTheater_bot?startapp=anna-karenina
https://t.me/PokrovkaTheater_bot?startapp=anna-karenina__december_post
```

Для проверки в браузере можно открыть:

```text
http://localhost:8080/?startapp=anna-karenina
```

`show_slug` должен совпадать с автоматически созданным ID спектакля в админке.

## Публикация через GitHub Pages

1. Отправьте файлы в ветку `develop`.
2. Откройте **Settings → Pages** репозитория.
3. Выберите **Deploy from a branch**.
4. Укажите ветку `develop` и каталог `/(root)`, затем сохраните.
5. Дождитесь завершения деплоя и откройте выданный HTTPS-адрес.

Для репозитория `Fr3mann/PokrovskyTheater_bot` ожидаемый адрес:

```text
https://fr3mann.github.io/PokrovskyTheater_bot/
```

Адрес становится доступным только после включения Pages и успешного деплоя.

## Подключение в BotFather

1. Откройте `@BotFather`.
2. Выполните `/newapp` для регистрации Mini App или `/myapps` для редактирования.
3. Выберите `@PokrovkaTheater_bot` и следуйте инструкциям BotFather.
4. Укажите HTTPS-адрес опубликованного Mini App.
5. Для кнопки меню откройте `/mybots` → **Bot Settings** → **Menu Button**
   и укажите тот же URL.

До публикации фронтенда по HTTPS локальный `localhost` в BotFather использовать
нельзя.

## Аналитика

Mini App отправляет JSON на `POST /api/events/`:

```json
{
  "type": "click_buy",
  "show_id": "anna-karenina",
  "session_id": "anna-karenina-1912",
  "campaign": "december_post",
  "initData": "query_id=...&user=...&auth_date=...&hash=..."
}
```

- `open_app` — один раз при запуске; `show_id` и `session_id` равны `null`.
- `view_show` — при открытии карточки; заполнен `show_id`.
- `click_buy` — при нажатии «Билеты» у доступного сеанса; заполнены оба ID.
- `campaign` берётся из части диплинка после `__`, иначе равна `null`.

`initData` обязателен и проверяется бэкендом по подписи Telegram. Вне Telegram
клиент не отправляет события. Клик «Билеты» измеряет интерес к покупке, но не
подтверждает оплату.

## Проверка JavaScript

Если установлен Node.js, можно проверить синтаксис всех модулей:

```bash
node --check js/config.js
node --check js/app.js
node --check js/models/repertoireModel.js
node --check js/viewmodels/appViewModel.js
node --check js/views/catalogView.js
node --check js/views/detailView.js
node --check js/services/repertoireService.js
node --check js/services/telegramService.js
node --check js/services/analyticsService.js
```

## Частые проблемы

- **Показываются старые демонстрационные данные.** Проверьте доступность
  `DATA_URL`, HTTPS, CORS и формат JSON.
- **API открывается, но Mini App не получает данные.** Проверьте origin фронта
  в `CORS_ALLOWED_ORIGINS` и ошибки в консоли браузера.
- **Постеры не загружаются.** Убедитесь, что API возвращает абсолютные HTTPS-URL,
  а домен разрешён в настройках Django.
- **Диплинк не открывает спектакль.** Сверьте slug с ID в админке и убедитесь,
  что спектакль опубликован.
- **После перезапуска туннеля всё перестало работать.** Обновите временный домен
  в `config.js` и настройках бэкенда.
