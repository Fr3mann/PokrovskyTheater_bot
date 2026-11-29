import { TelegramService } from './services/telegramService.js';
import { AnalyticsService } from './services/analyticsService.js';
import { RepertoireService } from './services/repertoireService.js';
import { RepertoireModel } from './models/repertoireModel.js';
import { AppViewModel } from './viewmodels/appViewModel.js';
import { CatalogView } from './views/catalogView.js';
import { DetailView } from './views/detailView.js';

async function bootstrap() {
  // 1. Services
  const telegramService = new TelegramService();
  const analyticsService = new AnalyticsService();
  const repertoireService = new RepertoireService();
  const { slug, campaign } = telegramService.getStartParam();
  analyticsService.setCampaign(campaign);
  analyticsService.track('open_app', { entry_point: slug ? 'deeplink' : 'unknown' });

  // 2. Model
  const shows = await repertoireService.loadShows();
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

  viewModel.subscribe((snapshot) => {
    catalogView.render(snapshot);
    detailView.render(snapshot);
  });

  // 5. Инициализация Telegram SDK и обработка диплинков (?startapp=karenina)
  telegramService.init(() => {
    if (viewModel.state.view === 'detail') {
      viewModel.goToCatalog();
    }
  });

  if (slug && model.getShowById(slug)) {
    viewModel.openShow(slug, 'deeplink');
  } else {
    catalogView.render(viewModel.getSnapshot());
  }
}

bootstrap();
