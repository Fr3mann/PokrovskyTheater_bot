/**
 * View каталога: отвечает только за рендер фильтров и списка спектаклей
 * и передачу событий пользователя в ViewModel.
 */
export class CatalogView {
  constructor(viewModel) {
    this.vm = viewModel;
    this.headerEl = document.getElementById('catalog-header');
    this.viewEl = document.getElementById('catalog-view');
    this.listEl = document.getElementById('shows-list');
    this.emptyEl = document.getElementById('empty-state');
    this.countEl = document.getElementById('catalog-count');
    this.pushkaBtn = document.getElementById('toggle-pushka');
    this.soldOutBtn = document.getElementById('toggle-soldout');
    this.resetBtn = document.getElementById('btn-reset-filters');
    this.stageBtns = document.querySelectorAll('.stage-btn');
    this.ageBtns = document.querySelectorAll('.age-btn');

    this._bindEvents();
  }

  _bindEvents() {
    this.stageBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.vm.setStageFilter(btn.dataset.stage));
    });
    this.ageBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.vm.setAgeFilter(btn.dataset.age));
    });
    this.pushkaBtn.addEventListener('click', () => this.vm.togglePushkaOnly());
    this.soldOutBtn.addEventListener('click', () => this.vm.toggleHideSoldOut());
    this.resetBtn.addEventListener('click', () => this.vm.resetFilters());

    this.listEl.addEventListener('click', (e) => {
      const card = e.target.closest('[data-open-show]');
      if (card) this.vm.openShow(card.dataset.openShow);
    });
  }

  render(snapshot) {
    const isVisible = snapshot.view === 'catalog';
    this.headerEl.classList.toggle('hidden', !isVisible);
    this.viewEl.classList.toggle('hidden', !isVisible);
    if (!isVisible) return;

    this._renderFilterStates(snapshot);

    const shows = snapshot.filteredShows;
    const word = shows.length === 1 ? 'спектакль' : (shows.length >= 2 && shows.length <= 4 ? 'спектакля' : 'спектаклей');
    this.countEl.textContent = `Найдено: ${shows.length} ${word}`;

    if (shows.length === 0) {
      this.listEl.innerHTML = '';
      this.emptyEl.classList.remove('hidden');
      return;
    }

    this.emptyEl.classList.add('hidden');
    this.listEl.innerHTML = shows.map((show) => this._renderCard(show, snapshot.getCardSessions(show))).join('');
  }

  _renderFilterStates(snapshot) {
    this.stageBtns.forEach((btn) => {
      const active = btn.dataset.stage === snapshot.stageFilter;
      btn.className = 'stage-btn flex-1 text-xs font-medium py-1.5 px-2 rounded-lg transition-all ' + (
        active ? 'bg-cream text-black shadow-sm font-semibold' : 'text-zinc-400 hover:text-cream'
      );
    });

    this.ageBtns.forEach((btn) => {
      const active = btn.dataset.age === snapshot.ageFilter;
      btn.className = 'age-btn text-xs font-medium py-1.5 px-3 rounded-full border transition-all ' + (
        active ? 'bg-[#AD283C]/25 border-[#AD283C] text-cream' : 'bg-surface border-white/[0.08] text-zinc-400 hover:text-cream'
      );
    });

    this.pushkaBtn.className = 'inline-flex items-center gap-1.5 text-[11px] font-medium py-1.5 px-3 rounded-full border transition-all whitespace-nowrap ' + (
      snapshot.pushkaOnly ? 'bg-[#D9B36C]/20 border-[#D9B36C]/70 text-[#F3DFA8]' : 'bg-surface border-white/[0.08] text-zinc-400 hover:text-cream'
    );

    this.soldOutBtn.className = 'text-[11px] font-medium py-1.5 px-3 rounded-full border transition-all whitespace-nowrap ' + (
      snapshot.hideSoldOut ? 'bg-[#3CCC25]/15 border-[#3CCC25]/50 text-[#7EE86E]' : 'bg-surface border-white/[0.08] text-zinc-400 hover:text-cream'
    );
  }

  _renderCard(show, sessions) {
    const cardClass = show.isPremiere
      ? 'premiere-card rounded-2xl overflow-hidden shadow-lg shadow-black/40 cursor-pointer active:scale-[0.99] transition-transform'
      : 'bg-surface border border-white/[0.07] rounded-2xl overflow-hidden shadow-lg shadow-black/30 cursor-pointer hover:border-white/15 active:scale-[0.99] transition-all';

    const datesHtml = sessions.map((s) => (
      s.status === 'sold_out'
        ? `<span class="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.03] text-zinc-500 line-through border border-white/[0.05]">${s.dateLabel}</span>`
        : `<span class="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white/[0.08] text-cream border border-white/[0.08]">${s.dateLabel} · ${s.time}</span>`
    )).join('');

    return `
      <article class="${cardClass}" data-open-show="${show.id}">
        <div class="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
          <img src="${show.image}" alt="${show.title}" loading="lazy" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-[#0E0E12] via-black/25 to-transparent"></div>
          <div class="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[78%]">
            ${show.isPremiere
              ? `<span class="premiere-badge text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full text-white">${show.badgeText}</span>`
              : `<span class="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-cream border border-white/15">${show.badgeText}</span>`
            }
            ${show.pushkinCard
              ? `<span class="pushka-badge text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur-md">Пушкинская карта</span>`
              : ''
            }
          </div>
          <div class="absolute top-3 right-3 flex items-center gap-1.5">
            ${show.rating
              ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[#3CCC25] border border-[#3CCC25]/35">${show.rating}</span>`
              : ''
            }
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-cream border border-white/15">${show.ageRating}</span>
          </div>
          <div class="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-zinc-300">
            <span class="inline-flex items-center gap-1 font-medium">
              <span class="w-1.5 h-1.5 rounded-full ${show.stage === 'main' ? 'bg-[#AD283C]' : 'bg-sky-400'}"></span>
              ${show.stageLabel}
            </span>
            <span class="text-zinc-400">${show.duration}</span>
          </div>
        </div>

        <div class="p-4">
          <h2 class="font-display text-[15px] font-semibold text-cream leading-snug tracking-tight">${show.title}</h2>
          <p class="text-xs text-zinc-400 mt-1.5 leading-relaxed line-clamp-2">${show.shortHook}</p>
          <div class="mt-3.5 flex flex-wrap gap-1.5">
            ${datesHtml || '<span class="text-xs text-zinc-500">Ближайшие даты уточняются</span>'}
          </div>
          <div class="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between">
            <span class="text-xs text-zinc-400">${show.author}</span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-[#E05268]">
              Выбрать дату
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
            </span>
          </div>
        </div>
      </article>
    `;
  }
}
