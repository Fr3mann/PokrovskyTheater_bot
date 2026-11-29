import { MONTH_ORDER, MONTH_NAMES_RU } from '../models/repertoireModel.js';

function formatPrice(price) {
  const value = Number(price);
  if (!Number.isFinite(value)) return '';
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
}

/**
 * View карточки спектакля: отображает описание, персонал и сеансы
 * с прямой покупкой в Мосбилете.
 */
export class DetailView {
  constructor(viewModel) {
    this.vm = viewModel;
    this.headerEl = document.getElementById('detail-header');
    this.viewEl = document.getElementById('detail-view');
    this.contentEl = document.getElementById('detail-content');
    this.backBtn = document.getElementById('btn-back-catalog');
    this.shareBtn = document.getElementById('btn-share-deeplink');
    this.toastEl = document.getElementById('toast');

    this._lastView = 'catalog';
    this._bindEvents();
  }

  _bindEvents() {
    this.backBtn.addEventListener('click', () => this.vm.goToCatalog());
    this.shareBtn.addEventListener('click', () => this.vm.copyActiveDeeplink());

    this.contentEl.addEventListener('click', (e) => {
      const monthBtn = e.target.closest('[data-month]');
      if (monthBtn) {
        this.vm.setActiveMonth(monthBtn.dataset.month);
        return;
      }

      const buyLink = e.target.closest('[data-buy-session]');
      if (buyLink) {
        const handledByTelegram = this.vm.buyTicket(buyLink.dataset.buySession);
        if (handledByTelegram) {
          e.preventDefault();
        }
      }
    });
  }

  render(snapshot) {
    // Тост обновляем независимо от экрана
    if (snapshot.toastMessage) {
      this.toastEl.textContent = snapshot.toastMessage;
      this.toastEl.classList.remove('hidden');
    } else {
      this.toastEl.classList.add('hidden');
    }

    const isVisible = snapshot.view === 'detail' && Boolean(snapshot.activeShow);
    this.headerEl.classList.toggle('hidden', !isVisible);
    this.viewEl.classList.toggle('hidden', !isVisible);

    if (this._lastView !== snapshot.view) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      this._lastView = snapshot.view;
    }

    if (!isVisible) return;

    const show = snapshot.activeShow;
    const sessionsHtml = snapshot.activeShowSessions.map((s) => {
      if (s.status === 'sold_out') {
        return `
          <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.05] opacity-60">
            <div>
              <p class="text-sm font-semibold text-zinc-400 line-through">${s.dateLabel}</p>
              <p class="text-xs text-zinc-500">${s.time} • ${show.stageLabel}</p>
            </div>
            <span class="text-[11px] font-semibold uppercase tracking-wider px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-400">
              Sold Out
            </span>
          </div>
        `;
      }
      const href = snapshot.getTicketUrl(show.id, s);
      const priceHtml = s.price != null
        ? `<p class="text-xs font-semibold text-cream mt-1">от ${formatPrice(s.price)} ₽</p>`
        : '';
      return `
        <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface border border-white/[0.08] hover:border-[#AD283C]/60 transition">
          <div>
            <p class="text-sm font-semibold text-cream">${s.dateLabel} <span class="text-[#E05268] font-bold ml-1">${s.time}</span></p>
            <p class="text-xs text-zinc-400 mt-0.5">${show.stageLabel}</p>
            ${priceHtml}
          </div>
          <a href="${href}" target="_blank" rel="noopener noreferrer" data-buy-session="${s.id}" class="font-display shrink-0 px-4 py-2 rounded-xl bg-[#AD283C] hover:bg-[#C22F45] active:scale-95 text-white text-[11px] font-semibold uppercase tracking-wider shadow-md shadow-[#AD283C]/25 transition">
            Билеты
          </a>
        </div>
      `;
    }).join('');

    this.contentEl.innerHTML = `
      <div class="relative aspect-[16/9] w-full bg-zinc-900 overflow-hidden">
        <img src="${show.image}" alt="${show.title}" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-obsidian via-black/30 to-transparent"></div>
        <div class="absolute bottom-3 left-4 right-4 flex items-center gap-2 flex-wrap">
          ${show.badgeText
            ? (show.isPremiere
              ? `<span class="premiere-badge text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full text-white">${show.badgeText}</span>`
              : `<span class="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/70 text-cream border border-white/15">${show.badgeText}</span>`)
            : ''
          }
          ${show.pushkinCard
            ? `<span class="pushka-badge text-[10px] font-semibold px-2.5 py-0.5 rounded-full">🏛 Пушкинская карта</span>`
            : ''
          }
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-black/70 text-cream border border-white/15">${show.ageRating}</span>
        </div>
      </div>

      <div class="px-4 pt-4">
        <h1 class="font-display text-xl font-semibold text-cream leading-snug">${show.title}</h1>
        <div class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
          <span><strong class="text-cream font-medium">Сцена:</strong> ${show.stageLabel}</span>
        </div>
        <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
          ${show.author ? `<span><strong class="text-cream font-medium">Автор:</strong> ${show.author}</span>` : ''}
          ${show.director ? `<span><strong class="text-cream font-medium">Режиссёр:</strong> ${show.director}</span>` : ''}
        </div>

        <p class="mt-4 text-sm text-zinc-300 leading-relaxed">${show.description}</p>

        ${show.pushkinCard
          ? '<div class="mt-4 p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs leading-relaxed"><p class="text-[#EBD09B]">Доступна оплата по Пушкинской карте (именной билет, для зрителей 14–22 лет).</p></div>'
          : ''
        }

        ${this._renderActors(show.actors)}

        <div class="mt-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h2 class="font-display text-xs font-semibold uppercase tracking-wider text-cream">Ближайшие показы</h2>
            ${this._renderMonthButtons(show, snapshot.activeMonth)}
          </div>

          <div class="space-y-2.5">
            ${sessionsHtml || '<p class="text-xs text-zinc-500 py-6 text-center bg-surface rounded-xl border border-white/[0.06]">В этом месяце свободных показов нет</p>'}
          </div>
        </div>
      </div>
    `;
  }

  _renderActors(actors) {
    if (!Array.isArray(actors) || actors.length === 0) return '';
    const items = actors.map((actor) => `
      <div class="flex flex-col items-center gap-1.5 w-16 shrink-0">
        ${actor.photo
          ? `<img src="${actor.photo}" alt="${actor.name}" loading="lazy" class="w-14 h-14 rounded-full object-cover border border-white/10" />`
          : `<div class="w-14 h-14 rounded-full bg-surface border border-white/10 flex items-center justify-center text-lg text-zinc-400">${(actor.name || '?').trim().charAt(0)}</div>`
        }
        <span class="text-[10px] text-zinc-400 text-center leading-tight">${actor.name}</span>
      </div>
    `).join('');
    return `
      <div class="mt-5">
        <h2 class="font-display text-xs font-semibold uppercase tracking-wider text-cream mb-3">В ролях</h2>
        <div class="flex gap-3 overflow-x-auto pb-1">${items}</div>
      </div>
    `;
  }

  _renderMonthButtons(show, activeMonth) {
    const months = [...new Set((show.sessions || []).map((s) => s.month).filter(Boolean))]
      .sort((a, b) => MONTH_ORDER.indexOf(a) - MONTH_ORDER.indexOf(b));
    if (months.length <= 1) return '';

    const buttons = [{ key: 'all', label: 'Все' }, ...months.map((m) => ({ key: m, label: MONTH_NAMES_RU[m] || m }))]
      .map(({ key, label }) => `
        <button type="button" data-month="${key}" class="month-btn text-[11px] px-2.5 py-1 rounded-md transition ${activeMonth === key ? 'bg-cream text-black font-semibold' : 'text-zinc-400'}">${label}</button>
      `).join('');

    return `<div class="flex items-center gap-1 bg-surface p-0.5 rounded-lg border border-white/[0.06]">${buttons}</div>`;
  }
}
