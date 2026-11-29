import { TelegramService } from './services/telegramService.js?v=8';
import { AnalyticsService } from './services/analyticsService.js?v=10';
import { RepertoireService } from './services/repertoireService.js?v=15';
import { RepertoireModel } from './models/repertoireModel.js?v=7';
import { makeStressRepertoire } from './models/stressRepertoire.js?v=4';
import { AppViewModel } from './viewmodels/appViewModel.js?v=15';
import { CatalogView } from './views/catalogView.js?v=47';
import { DetailView } from './views/detailView.js?v=37';

async function bootstrap() {
  // 1. Services
  const telegramService = new TelegramService();
  const demo = new URLSearchParams(window.location.search).get('demo') === '100';
  document.getElementById('demo-notice').hidden = !demo;
  const analyticsService = new AnalyticsService({ enabled: !demo });
  const repertoireService = new RepertoireService();
  const { slug, campaign } = telegramService.getStartParam();
  analyticsService.setCampaign(campaign);
  const telegramSdk = document.getElementById('telegram-sdk');
  const connectAnalytics = () => {
    analyticsService.setCampaign(telegramService.getStartParam().campaign);
    analyticsService.setTelegramInitData(window.Telegram?.WebApp?.initData);
  };
  if (telegramService.tg || !telegramSdk) connectAnalytics();
  else {
    telegramSdk.addEventListener('load', connectAnalytics, { once: true });
    telegramSdk.addEventListener('error', connectAnalytics, { once: true });
  }
  analyticsService.track('open_app', { entry_point: slug ? 'deeplink' : 'unknown' });

  // 2. Model
  const shows = demo ? makeStressRepertoire() : await repertoireService.loadShows();
  document.getElementById('app-loading').hidden = true;
  const model = new RepertoireModel(shows);

  // 3. ViewModel
  const viewModel = new AppViewModel({
    model,
    telegramService,
    analyticsService,
  });

  // 4. Views (подписка на реактивные обновления ViewModel)
  const catalogView = new CatalogView(viewModel);
  const detailView = new DetailView(viewModel);

  const app = document.getElementById('app');
  let screen = 'catalog';
  viewModel.subscribe((snapshot) => {
    const previousScroll = window.scrollY;
    catalogView.render(snapshot);
    detailView.render(snapshot, previousScroll);
    if (screen !== snapshot.view) {
      screen = snapshot.view;
      app.dataset.screen = screen;
    }
  });

  if (slug && model.getShowById(slug)) {
    viewModel.openShow(slug, 'deeplink');
  } else {
    catalogView.render(viewModel.getSnapshot());
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // Telegram может подключиться после отрисовки афиши.
  const initTelegram = () => {
    telegramService.init(() => {
      if (catalogView.closeCalendar() || detailView.closeTicketDialog()) return;
      if (viewModel.state.view === 'detail') viewModel.goToCatalog();
    });
    telegramService.setBackButtonVisible(viewModel.state.view === 'detail');
  };
  if (window.Telegram?.WebApp) initTelegram();
  else telegramSdk?.addEventListener('load', initTelegram, { once: true });
}

bootstrap().catch((error) => {
  const message = document.getElementById('app-loading');
  message.hidden = false;
  message.textContent = 'Не удалось загрузить спектакли. Обновите страницу.';
  console.error(error);
}).finally(() => document.documentElement.classList.add('app-ready'));
