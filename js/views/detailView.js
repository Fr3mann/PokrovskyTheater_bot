import { escapeHtml, fitShowTitles, isImportant, monthCaption, sessionDate, showFacts, ticketStatus } from './showPresentation.js?v=11';

import { uniqueCast } from './castPortraits.js?v=4';
import { CastCarousel } from './castCarousel.js?v=2';

const STAGE_LIGHT_ORIGINS = [
  ['karenina', '12% 32%'],
  ['chudo', '86% 35%'],
  ['stanislavsky', '16% 40%'],
  ['konyok', '84% 38%'],
];

const clampUnit = (value) => Math.max(0, Math.min(1, value));
const smoothStep = (value) => value * value * (3 - 2 * value);

function renderPlaybillEntry(show, featured) {
  const image = show.image || show.imageFallback;
  const fallback = show.image && show.imageFallback ? ` data-image-fallback="${escapeHtml(show.imageFallback)}"` : '';

  return `<li class="playbill-entry${featured ? ' playbill-entry-featured' : ''}">
    ${image ? `<img class="playbill-image" src="${escapeHtml(image)}"${fallback} alt="" loading="lazy" decoding="async" />` : ''}
    <span class="playbill-chalk"></span>
  </li>`;
}

function renderPlaybill(snapshot) {
  const shows = snapshot.filteredShows.length ? snapshot.filteredShows : [snapshot.activeShow];
  const important = shows.filter(isImportant);
  const featured = important.find((show) => show.badgeText?.trim().toLowerCase() === 'премьера сезона')
    || important[0] || shows[0];
  const others = shows.filter((show) => show !== featured);
  const entries = [featured, ...others.filter((show) => !isImportant(show)), ...others.filter(isImportant)].slice(0, 3);

  return `<div class="playbill-preview" aria-hidden="true">
    <div class="playbill-masthead"></div>
    <ul class="playbill-list">${entries.map((show) => renderPlaybillEntry(show, show === featured)).join('')}</ul>
  </div>`;
}

export class DetailView {
  constructor(viewModel) {
    this.vm = viewModel;
    this.backButton = document.getElementById('btn-back-catalog');
    this.viewEl = document.getElementById('detail-view');
    this.contentEl = document.getElementById('detail-content');
    this.toastEl = document.getElementById('toast');
    this.ticketDialog = document.getElementById('ticket-dialog');
    this.ticketStage = document.getElementById('ticket-stage');
    this.ticketFrameTemplate = document.getElementById('ticket-frame-template');
    this.ticketLoading = document.getElementById('ticket-loading');
    this.ticketProgress = document.getElementById('ticket-progress');
    this.ticketSelection = document.getElementById('ticket-selection');
    this.ticketRetry = document.getElementById('ticket-retry');
    this.ticketRefresh = document.getElementById('refresh-ticket');
    this.ticketFrame = null;
    this.ticketUrl = null;
    this.ticketTimer = null;
    this.lastView = 'catalog';
    this.catalogScroll = 0;
    this.backButtonScroll = 0;
    this.scheduleObserver = null;
    this.readingObserver = null;
    this.renderedShowId = null;
    this.renderedMonth = null;
    this.renderedDay = null;
    this.renderedHideSoldOut = null;
    this.stageFrame = null;
    this.closingScene = null;
    this.castCarousel = null;
    this.motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    this.bindEvents();
  }

  bindEvents() {
    const updateLight = () => this.queueStageLight();
    window.addEventListener('scroll', updateLight, { passive: true });
    window.visualViewport?.addEventListener('resize', updateLight);
    window.visualViewport?.addEventListener('scroll', updateLight, { passive: true });
    const updateTitles = () => {
      if (!this.viewEl.hidden) fitShowTitles(this.contentEl);
    };
    window.addEventListener('resize', () => {
      updateTitles();
      updateLight();
    });
    document.fonts?.ready.then(() => {
      updateTitles();
      updateLight();
    });
    this.motionPreference.addEventListener?.('change', updateLight);
    this.contentEl.addEventListener('toggle', updateLight, true);

    this.backButton.addEventListener('click', () => this.vm.goToCatalog());

    this.ticketDialog.addEventListener('close', () => {
      if (!this.ticketDialog.hasAttribute('open')) this.resetTicket();
      updateLight();
    });
    const reloadTicket = () => {
      if (this.ticketUrl) {
        this.loadTicket(this.ticketUrl);
        document.getElementById('close-ticket').focus();
      }
    };
    this.ticketRetry.addEventListener('click', reloadTicket);
    this.ticketRefresh.addEventListener('click', reloadTicket);
    document.getElementById('close-ticket').addEventListener('click', (event) => {
      event.preventDefault();
      this.closeTicketDialog();
    });

    this.contentEl.addEventListener('error', ({ target }) => {
      if (target.matches('.cast-photo img')) target.remove();
      if (target.dataset?.imageFallback) {
        target.src = target.dataset.imageFallback;
        delete target.dataset.imageFallback;
      }
    }, true);
    this.contentEl.addEventListener('click', (event) => {
      if (event.target.closest('[data-back-catalog]')) {
        this.vm.goToCatalog();
        return;
      }

      const castArrow = event.target.closest('[data-cast-step]');
      if (castArrow) {
        const list = this.contentEl.querySelector('.cast-list');
        const step = list.scrollWidth > list.clientWidth && list.children[1]
          ? list.children[1].offsetLeft - list.children[0].offsetLeft
          : list.clientWidth;
        list.scrollBy({ left: Number(castArrow.dataset.castStep) * step, behavior: this.motionPreference.matches ? 'auto' : 'smooth' });
        return;
      }

      if (event.target.closest('[data-choose-date]')) {
        const schedule = document.getElementById('show-schedule');
        schedule.focus({ preventScroll: true });
        schedule.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        return;
      }

      const month = event.target.closest('[data-month]');
      if (month) {
        this.vm.setActiveMonth(month.dataset.month);
        this.contentEl.querySelector('[data-month][aria-pressed="true"]')?.focus({ preventScroll: true });
        return;
      }

      if (event.target.closest('[data-reset-schedule]')) {
        this.vm.resetScheduleFilters();
        document.getElementById('show-schedule').focus({ preventScroll: true });
        return;
      }

      const buyButton = event.target.closest('[data-buy-session]');
      if (buyButton && !this.ticketDialog.hasAttribute('open')) {
        const url = this.vm.buyTicket(buyButton.dataset.buySession);
        if (!url) return;
        const destination = new URL(url);
        if (destination.origin !== 'https://tickets-external.mos.ru'
          || !destination.pathname.startsWith('/widget/') || !destination.searchParams.get('performanceId')) {
          if (!this.vm.tg.openExternalLink(url)) window.open(url, '_blank', 'noopener,noreferrer');
          return;
        }
        this.ticketSelection.textContent = buyButton.dataset.ticketSummary;
        if (typeof this.ticketDialog.showModal === 'function') {
          this.ticketDialog.showModal();
        } else {
          this.ticketDialog.setAttribute('open', '');
          this.ticketDialog.setAttribute('role', 'dialog');
          document.getElementById('close-ticket').focus();
        }
        document.body.classList.add('ticket-is-open');
        updateLight();
        this.loadTicket(url);
      }
    });
  }

  closeTicketDialog() {
    if (!this.ticketDialog.hasAttribute('open')) return false;
    if (typeof this.ticketDialog.close === 'function') this.ticketDialog.close();
    else this.ticketDialog.removeAttribute('open');
    this.resetTicket();
    return true;
  }

  resetTicket() {
    clearTimeout(this.ticketTimer);
    this.ticketFrame?.remove();
    this.ticketFrame = null;
    this.ticketUrl = null;
    this.ticketLoading.hidden = true;
    this.ticketRefresh.hidden = true;
    document.body.classList.remove('ticket-is-open');
  }

  loadTicket(url) {
    clearTimeout(this.ticketTimer);
    this.ticketFrame?.remove();
    this.ticketUrl = url;
    this.ticketProgress.textContent = 'Открываем выбор мест';
    this.ticketRetry.hidden = true;
    this.ticketRefresh.hidden = true;
    this.ticketLoading.dataset.phase = 'waiting';
    this.ticketLoading.hidden = false;
    const loadingStartedAt = performance.now();

    const frame = this.ticketFrameTemplate.content.firstElementChild.cloneNode();
    this.ticketFrame = frame;
    frame.classList.add('ticket-frame-pending');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.addEventListener('load', () => {
      if (this.ticketFrame !== frame) return;
      clearTimeout(this.ticketTimer);
      this.ticketLoading.dataset.phase = 'ready';
      this.ticketRetry.hidden = true;
      // Сторонний виджет может начать рисовать схему зала уже после load.
      const settleDelay = Math.max(240, 1500 - (performance.now() - loadingStartedAt));
      this.ticketTimer = setTimeout(() => {
        if (this.ticketFrame !== frame) return;
        frame.classList.remove('ticket-frame-pending');
        frame.removeAttribute('aria-hidden');
        frame.removeAttribute('tabindex');
        this.ticketLoading.hidden = true;
        this.ticketRefresh.hidden = false;
      }, settleDelay);
    }, { once: true });
    frame.src = url;
    this.ticketStage.append(frame);
    this.ticketTimer = setTimeout(() => {
      if (this.ticketFrame !== frame) return;
      this.ticketLoading.dataset.phase = 'slow';
      this.ticketProgress.textContent = 'Виджет загружается дольше обычного';
      this.ticketRetry.hidden = false;
    }, 12000);
  }

  queueStageLight() {
    if (!this.stageHero || this.stageFrame !== null) return;
    this.stageFrame = requestAnimationFrame(() => {
      this.stageFrame = null;
      if (!this.stageHero) return;
      this.updateBackButtonVisibility(window.scrollY);
      const { top, height } = this.stageHero.getBoundingClientRect();
      const scroll = this.motionPreference.matches || !height ? 0 : clampUnit(-top / height);
      if (this.castCarousel) {
        const viewport = window.visualViewport;
        const viewportTop = viewport?.offsetTop ?? 0;
        const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
        const dock = this.contentEl.querySelector('.date-dock:not([hidden])');
        const visibleTop = Math.max(viewportTop, this.backButton.offsetTop - 8);
        const visibleBottom = this.ticketDialog.hasAttribute('open') ? visibleTop
          : Math.min(viewportBottom, dock?.getBoundingClientRect().top ?? viewportBottom);
        this.castCarousel.updateVisibility(visibleTop, visibleBottom);
      }
      this.updateClosingLight();
      this.contentEl.style.setProperty('--light-shift', `${scroll * 18}%`);
      this.contentEl.style.setProperty('--light-strength', .38 + scroll * .27);
    });
  }

  updateClosingLight() {
    const { scene, cue, playbill } = this.closingScene;
    if (this.motionPreference.matches) {
      scene.removeAttribute('style');
      return;
    }

    const viewport = window.innerHeight;
    const bounds = scene.getBoundingClientRect();
    const anchor = (cue || playbill).getBoundingClientRect();
    const poster = cue ? playbill.getBoundingClientRect() : anchor;
    // Start when the middle of the cast crosses the lower part of the screen.
    // Leave enough distance for the light to travel on short pages without cast.
    const distanceToEnd = Math.max(0, bounds.bottom - viewport);
    const cueDistance = (bounds.bottom - viewport) - (anchor.top + anchor.height / 2 - viewport * .72);
    const progress = clampUnit(1 - distanceToEnd / Math.max(viewport * .25, cueDistance));
    const sweep = smoothStep(clampUnit(progress / .66));
    const settle = smoothStep(clampUnit((progress - .25) / .60));
    const edgeX = bounds.width * (.98 - .075 * Math.sin(Math.PI * sweep));
    const edgeY = Math.max(0, viewport * (.72 + .19 * sweep) - bounds.top);
    const targetX = poster.left + poster.width / 2 - bounds.left;
    const targetY = poster.top + poster.height / 2 - bounds.top;

    scene.style.setProperty('--spot-x', `${edgeX + (targetX - edgeX) * settle}px`);
    scene.style.setProperty('--spot-y', `${edgeY + (targetY - edgeY) * settle}px`);
    scene.style.setProperty('--spot-strength', smoothStep(clampUnit(progress * 4)));
    scene.style.setProperty('--spot-spread', .65 + .35 * settle);
    scene.style.setProperty('--closing-shade', .26 + .74 * smoothStep(progress));
    scene.style.setProperty('--playbill-light', settle);
  }

  updateBackButtonVisibility(scrollY) {
    const position = Math.max(0, scrollY);
    const delta = position - this.backButtonScroll;
    if (position <= 24) {
      this.backButton.classList.remove('detail-back-tucked');
    } else if (Math.abs(delta) >= 8) {
      this.backButton.classList.toggle('detail-back-tucked', delta > 0 && position >= 64);
    } else {
      return;
    }
    this.backButtonScroll = position;
  }

  render(snapshot, previousScroll) {
    this.toastEl.textContent = snapshot.toastMessage || '';
    this.toastEl.hidden = !snapshot.toastMessage;

    const show = snapshot.activeShow;
    const visible = snapshot.view === 'detail' && Boolean(show);
    const changedView = this.lastView !== snapshot.view;
    if (changedView && visible) this.catalogScroll = previousScroll;
    this.lastView = snapshot.view;
    this.backButton.hidden = !visible;
    this.viewEl.hidden = !visible;
    if (!visible) {
      this.stageHero = null;
      this.closingScene = null;
      this.castCarousel?.destroy();
      this.castCarousel = null;
      this.scheduleObserver?.disconnect();
      this.readingObserver?.disconnect();
      if (changedView) window.scrollTo(0, this.catalogScroll);
      return;
    }

    if (!changedView && this.renderedShowId === show.id) {
      if (this.renderedMonth !== snapshot.activeMonth || this.renderedDay !== snapshot.activeDay
        || this.renderedHideSoldOut !== snapshot.activeHideSoldOut) this.updateSchedule(snapshot);
      return;
    }

    this.scheduleObserver?.disconnect();
    this.castCarousel?.destroy();
    this.castCarousel = null;
    this.renderedShowId = show.id;
    this.readingObserver?.disconnect();
    const next = snapshot.nextShowSession;
    const nextDate = next ? sessionDate(next) : null;
    const nextUrl = next ? snapshot.getTicketUrl(show.id, next) : null;
    const cast = uniqueCast(show.cast);

    const art = show.portrait || show.image;
    const summary = show.description || show.shortHook;
    const duration = show.duration?.trim();
    const facts = [showFacts(show), show.stageLabel].filter(Boolean).join(' · ');
    const badge = show.pushkinCard
      ? show.badgeText?.replace(/(?<![\p{L}\p{N}])пушкинская\s+карта(?![\p{L}\p{N}])/giu, '').replace(/^[\s·,|—–]+|[\s·,|—–]+$/gu, '')
      : show.badgeText?.trim();
    const fallbackIndex = Array.from(String(show.id)).reduce((sum, letter) => sum + letter.codePointAt(0), 0);
    const [, origin] = STAGE_LIGHT_ORIGINS.find(([id]) => id === show.id || id === show.legacyId)
      ?? STAGE_LIGHT_ORIGINS[fallbackIndex % STAGE_LIGHT_ORIGINS.length];
    this.contentEl.style.setProperty('--stage-origin', origin);
    this.contentEl.style.setProperty('--light-shift', '0%');
    this.contentEl.style.setProperty('--light-strength', .38);
    const team = Array.isArray(show.productionTeam) ? show.productionTeam.filter((entry) => entry?.name && entry.role) : [];
    if (!team.length) {
      if (show.author) team.push({ role: 'Автор', name: show.author });
      if (show.director) team.push({ role: 'Режиссёр', name: show.director });
    }
    const hasDates = Boolean(next);
    this.contentEl.innerHTML = `
      <div class="detail-opening">
        <span class="stage-light" aria-hidden="true"></span>
        <div class="detail-hero${show.portrait ? ' detail-hero-portrait' : ''}${art ? '' : ' detail-hero-no-image'}">
          <div class="detail-hero-art" aria-hidden="true">
            <figure class="poster detail-poster">${art ? `<img fetchpriority="high" src="${escapeHtml(art)}"${!show.portrait && show.imageFallback ? ` data-image-fallback="${escapeHtml(show.imageFallback)}"` : ''} alt="" />` : ''}</figure>
          </div>
          <div class="detail-copy">
            ${badge || show.isPremiere ? `<p class="premiere">${escapeHtml(badge || 'Премьера')}</p>` : ''}
            <h1 class="detail-title" data-fit-title><span>${escapeHtml(show.title)}</span></h1>
            ${facts ? `<p class="show-meta">${escapeHtml(facts)}</p>` : ''}
          </div>
        </div>
          <div class="detail-intro">
            <dl class="show-quick-facts">
              <div>
                <dt>Ближайший показ</dt>
                <dd>${nextDate ? escapeHtml([nextDate.date, next?.time].filter(Boolean).join(' · ')) : 'Даты уточняются'}</dd>
                ${next ? `<dd class="quick-fact-status">${ticketStatus(next, nextUrl)}</dd>` : ''}
              </div>
              ${duration ? `<div><dt>Длительность</dt><dd>${escapeHtml(duration)}</dd></div>` : ''}
            </dl>
            ${summary ? `<p class="detail-summary">${escapeHtml(summary)}</p>` : ''}
          </div>
      </div>
      <div class="detail-program">
        <section class="detail-schedule" id="show-schedule" aria-labelledby="schedule-title" tabindex="-1">
          <h2 id="schedule-title">Даты показов</h2>
          ${show.pushkinCard ? '<p class="payment-note">Доступна оплата по Пушкинской карте</p>' : ''}
          <div id="schedule-results"></div>
        </section>
      </div>
      <div class="detail-closing">
        <div class="closing-spot" aria-hidden="true"></div>
        <div class="detail-program">
          ${cast.length ? `
            <section class="cast-section" data-reading-section aria-labelledby="cast-title">
              <div class="cast-heading">
                <h2 id="cast-title">В ролях</h2>
                ${cast.length > 1 ? `<div class="cast-controls">
                  <button type="button" class="cast-autoplay" data-cast-autoplay aria-label="Пауза автопрокрутки" aria-pressed="false" hidden></button>
                  <button type="button" data-cast-step="-1" aria-label="Предыдущие актёры">←</button>
                  <button type="button" data-cast-step="1" aria-label="Следующие актёры">→</button>
                </div>` : ''}
              </div>
              <ul class="cast-list" tabindex="0" aria-labelledby="cast-title">${cast.map(({ name, role, photo, uploadedPhoto }) => {
                const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('');
                return `<li>
                  <div class="cast-photo" aria-hidden="true">
                    <span>${escapeHtml(initials)}</span>
                    ${photo ? `<img${uploadedPhoto ? ' class="cast-photo-uploaded"' : ''} src="${escapeHtml(photo)}" alt="" width="135" height="180" loading="lazy" decoding="async">` : ''}
                  </div>
                  <strong>${escapeHtml(name)}</strong>
                  ${role ? `<span>${escapeHtml(role)}</span>` : ''}
                </li>`;
              }).join('')}</ul>
            </section>` : ''}
          ${team.length ? `
            <details class="team-disclosure">
              <summary>Команда постановки</summary>
              <dl class="production-team">${team.map(({ role, name }) => `
                <div><dt>${escapeHtml(role)}</dt><dd>${escapeHtml(name)}</dd></div>
              `).join('')}</dl>
            </details>` : ''}
        </div>
        <div class="detail-finale">
          <div class="playbill-stand">
            <div class="finale-playbill">
              ${renderPlaybill(snapshot)}
            </div>
          </div>
          <button class="button finale-back" type="button" data-back-catalog>
            <span aria-hidden="true">←</span> Вернуться в афишу
          </button>
        </div>
      </div>
      ${hasDates ? `
        <div class="date-dock">
          <button type="button" class="button button-primary choose-date" data-choose-date>Выбрать дату <span aria-hidden="true">↓</span></button>
        </div>` : ''}

    `;

    fitShowTitles(this.contentEl);
    this.updateSchedule(snapshot);
    if (changedView) {
      this.backButton.classList.remove('detail-back-tucked');
      this.backButtonScroll = 0;
      window.scrollTo(0, 0);
    }
    this.stageHero = this.contentEl.querySelector('.detail-hero');
    const castList = this.contentEl.querySelector('.cast-list');
    if (cast.length > 1) this.castCarousel = new CastCarousel(castList, this.motionPreference);
    this.closingScene = {
      scene: this.contentEl.querySelector('.detail-closing'),
      cue: castList || this.contentEl.querySelector('.team-disclosure'),
      playbill: this.contentEl.querySelector('.finale-playbill'),
    };
    this.queueStageLight();
    if (typeof IntersectionObserver === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.readingObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('reading-enter');
          observer.unobserve(entry.target);
        }
      });
      this.contentEl.querySelectorAll('[data-reading-section]').forEach((section) => {
        if (section.getBoundingClientRect().top >= window.innerHeight) this.readingObserver.observe(section);
      });
    }
    const dock = this.contentEl.querySelector('.date-dock');
    if (dock && typeof IntersectionObserver === 'function') {
      const visibleActions = new Set();
      this.scheduleObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleActions.add(entry.target);
          else visibleActions.delete(entry.target);
        }
        dock.hidden = visibleActions.size > 0;
        this.queueStageLight();
      }, { rootMargin: '0px 0px -72px 0px' });
      this.scheduleObserver.observe(document.getElementById('show-schedule'));
      this.scheduleObserver.observe(this.closingScene.playbill);
    }
  }

  updateSchedule(snapshot) {
    this.renderedMonth = snapshot.activeMonth;
    this.renderedDay = snapshot.activeDay;
    this.renderedHideSoldOut = snapshot.activeHideSoldOut;
    const show = snapshot.activeShow;
    const months = snapshot.activeShowMonths.filter((month) => monthCaption(month));
    const repeatsMonth = new Set(months.map((month) => monthCaption(month))).size < months.length;
    const monthButtons = snapshot.activeDay ? `
      <div class="filter-options schedule-filters"><button type="button" data-month="all">Показать другие даты</button></div>` : months.length > 1 ? `
      <div class="filter-options schedule-filters" role="group" aria-label="Месяц показа">
        ${['all', ...months].map((month) => `
          <button type="button" data-month="${month}" aria-pressed="${snapshot.activeMonth === month}">${month === 'all' ? 'Все' : monthCaption(month, repeatsMonth)}</button>
        `).join('')}
      </div>` : '';
    const dates = snapshot.activeShowSessions.map((session) =>
      this.renderSession(show, session, snapshot.getTicketUrl(show.id, session))).join('');
    const emptySchedule = snapshot.nextShowSession
      ? '<p class="notice">Нет показов для выбранных фильтров.</p><button class="button schedule-reset" type="button" data-reset-schedule>Сбросить фильтры</button>'
      : '<p class="notice">Даты показов уточняются.</p>';
    document.getElementById('schedule-results').innerHTML = `
        ${monthButtons}
        ${dates ? `<ul class="session-list">${dates}</ul>` : emptySchedule}
    `;
    this.queueStageLight();
  }

  renderSession(show, session, ticketUrl) {
    const { date, time } = sessionDate(session);
    const price = typeof session.price === 'string' && session.price.trim()
      ? Number(session.price) : session.price;
    const priceLabel = session.status === 'available' && Number.isFinite(price) && price >= 0
      ? `от ${price.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽` : '';
    const status = ticketStatus(session, ticketUrl);
    const action = ticketUrl
      ? `<button class="button button-primary" type="button" data-buy-session="${escapeHtml(session.id)}" data-ticket-summary="${escapeHtml([show.title, date, session.time].filter(Boolean).join(' · '))}">Купить билет</button>`
      : `<div class="session-status">${status}</div>`;
    return `<li class="session-row${ticketUrl ? ' session-bookable' : ''}">
      ${ticketUrl && show.image ? `<img class="session-scene" src="${escapeHtml(show.image)}" alt="" loading="lazy">` : ''}
      <div><strong class="session-date">${escapeHtml(date)}</strong><span class="session-time">${escapeHtml([time, priceLabel].filter(Boolean).join(' · '))}</span></div>
      ${action}
    </li>`;
  }
}
