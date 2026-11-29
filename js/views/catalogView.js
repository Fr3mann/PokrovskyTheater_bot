import { monthKey } from '../models/schedule.js?v=2';
import { escapeHtml, fitShowTitles, isImportant, monthCaption, sessionDate, showFacts, ticketStatus } from './showPresentation.js?v=12';

const SEARCH_THRESHOLD = 12;
const SPOTLIGHT_INTERVAL = 4000;
// The 36-frame curtain plays at 10 fps. Reveal the controls 0.6s before it ends.
const CURTAIN_REVEAL_DELAY = 3000;
const CURTAIN_PULL_DISTANCE = 120;
const CURTAIN_WHEEL_DISTANCE = 128;
const CURTAIN_WHEEL_PAUSE = 250;
const CURTAIN_PULL_COUNT = 3;
const CURTAIN_PULL_TIMEOUT = 6000;

const calendarDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', timeZone: 'UTC',
});

function premierePriority(show) {
  if (show.badgeText?.trim().toLowerCase() === 'премьера сезона') return 2;
  return show.isPremiere ? 1 : 0;
}

function dateCaption(day) {
  return calendarDate.format(new Date(`${day}T00:00:00Z`));
}

function shiftMonth(month, step) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + step, 1)).toISOString().slice(0, 7);
}

export class CatalogView {
  constructor(viewModel) {
    this.vm = viewModel;
    this.headerEl = document.getElementById('catalog-header');
    this.viewEl = document.getElementById('catalog-view');
    this.listEl = document.getElementById('shows-list');
    this.spotlightEl = document.getElementById('catalog-spotlight');
    this.spotlightTrack = document.getElementById('spotlight-slides');
    this.spotlightControls = document.getElementById('spotlight-controls');
    this.spotlightTimer = null;
    this.spotlightPointer = null;
    this.skipSpotlightClick = false;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.finaleEl = document.getElementById('catalog-finale');
    this.emptyEl = document.getElementById('empty-state');
    this.searchWrap = document.getElementById('catalog-search');
    this.searchInput = document.getElementById('show-search');
    this.searchAllMonthsBtn = document.getElementById('btn-search-all-months');
    this.filterKey = null;
    this.calendarBtn = document.getElementById('open-calendar');
    this.calendarCaption = document.getElementById('calendar-caption');
    this.calendarDialog = document.getElementById('calendar-dialog');
    this.calendarLabel = document.getElementById('calendar-month-label');
    this.calendarDays = document.getElementById('calendar-days');
    this.calendarPrev = document.getElementById('calendar-prev');
    this.calendarNext = document.getElementById('calendar-next');
    this.spotlightIndex = 0;
    this.stageBtns = document.querySelectorAll('[data-stage]');
    this.bindEvents();
    this.bindFinale();
  }

  bindEvents() {
    this.spotlightTrack.addEventListener('scroll', () => this.syncSpotlight(), { passive: true });
    this.spotlightTrack.addEventListener('dragstart', (event) => event.preventDefault());
    const track = this.spotlightTrack;
    track.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      this.skipSpotlightClick = false;
      if (this.spotlightControls.children.length < 2) return;
      this.spotlightPointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        index: this.spotlightIndex,
        direction: null,
      };
      this.scheduleSpotlight();
    });
    window.addEventListener('pointermove', (event) => {
      const gesture = this.spotlightPointer;
      if (event.pointerId !== gesture?.id) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.direction && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
        gesture.direction = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
        if (gesture.direction === 'horizontal') track.classList.add('spotlight-dragging');
      }
      if (gesture.direction !== 'horizontal') return;
      const origin = track.children[gesture.index].offsetLeft;
      const distance = Math.max(-track.clientWidth, Math.min(track.clientWidth, dx));
      track.scrollTo({ left: origin - distance, behavior: 'instant' });
    }, { passive: true });
    const finishGesture = (event) => {
      const gesture = this.spotlightPointer;
      if (event.pointerId !== gesture?.id) return;
      this.spotlightPointer = null;
      track.classList.remove('spotlight-dragging');
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      const horizontal = gesture.direction === 'horizontal'
        || (!gesture.direction && Math.abs(dx) >= 8 && Math.abs(dx) > Math.abs(dy));
      if (horizontal) {
        this.skipSpotlightClick = true;
        const threshold = Math.min(28, track.clientWidth * 0.075);
        const step = event.type === 'pointerup' && Math.abs(dx) >= threshold ? -Math.sign(dx) : 0;
        const index = Math.max(0, Math.min(track.children.length - 1, gesture.index + step));
        this.moveSpotlight(index);
      }
      this.scheduleSpotlight();
    };
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);
    this.spotlightTrack.addEventListener('click', (event) => {
      if (!this.skipSpotlightClick || !event.detail) return;
      this.skipSpotlightClick = false;
      event.stopPropagation();
    }, { capture: true });
    document.addEventListener('visibilitychange', () => this.scheduleSpotlight());
    this.reducedMotion.addEventListener?.('change', () => this.scheduleSpotlight());
    this.spotlightControls.addEventListener('click', (event) => {
      const button = event.target.closest('[data-slide]');
      if (!button) return;
      this.moveSpotlight(Number(button.dataset.slide));
      this.scheduleSpotlight();
    });

    const fitTitles = () => {
      if (!this.viewEl.hidden) fitShowTitles(this.viewEl);
    };
    window.addEventListener('resize', fitTitles);
    document.fonts?.ready.then(fitTitles);
    this.viewEl.addEventListener('error', ({ target }) => {
      if (!target.dataset?.imageFallback) return;
      target.src = target.dataset.imageFallback;
      delete target.dataset.imageFallback;
    }, true);
    this.searchInput.addEventListener('input', () => this.vm.setQuery(this.searchInput.value));
    this.searchAllMonthsBtn.addEventListener('click', () => {
      this.vm.setCatalogMonth('all');
      this.searchInput.focus({ preventScroll: true });
    });
    this.calendarBtn.addEventListener('click', () => {
      const { catalogMonth, calendarDays } = this.vm.getSnapshot();
      const months = [...new Set([...calendarDays.keys()].sort().map((day) => day.slice(0, 7)))];
      const currentMonth = monthKey(new Date());
      this.calendarMonth = catalogMonth !== 'all' ? catalogMonth
        : (months.find((month) => month >= currentMonth) || months.at(-1) || currentMonth);
      this.renderCalendar();
      this.calendarDialog.showModal();
      (this.calendarDays.querySelector('[aria-pressed="true"]') || this.calendarDays.querySelector('button:not(:disabled)')
        || this.calendarDialog.querySelector('.calendar-close')).focus();
    });
    this.calendarPrev.addEventListener('click', () => this.moveCalendar(-1));
    this.calendarNext.addEventListener('click', () => this.moveCalendar(1));
    this.calendarDays.addEventListener('click', (event) => {
      const button = event.target.closest('[data-calendar-day]');
      if (!button || button.disabled) return;
      this.vm.setCatalogDay(button.dataset.calendarDay);
      this.closeCalendar();
    });
    document.getElementById('calendar-clear').addEventListener('click', () => this.resetCalendarDate());
    this.calendarDialog.addEventListener('click', (event) => {
      if (event.target !== this.calendarDialog) return;
      const { top, bottom, left, right } = this.calendarDialog.getBoundingClientRect();
      if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right) {
        this.resetCalendarDate();
      }
    });
    this.calendarDialog.addEventListener('close', () => this.calendarBtn.focus({ preventScroll: true }));
    this.stageBtns.forEach((button) => {
      button.addEventListener('click', () => this.vm.setStageFilter(button.dataset.stage));
    });
    document.getElementById('btn-reset-filters').addEventListener('click', () => this.vm.resetFilters());
    this.viewEl.addEventListener('click', (event) => {
      const card = event.target.closest('[data-open-show]');
      if (card) this.vm.openShow(card.dataset.openShow, 'catalog', card.closest('[data-show-month]')?.dataset.showMonth || 'all');
    });
  }

  render(snapshot) {
    const visible = snapshot.view === 'catalog';
    const returning = this.viewEl.hidden && visible;
    this.headerEl.hidden = !visible;
    this.viewEl.hidden = !visible;
    if (!visible) {
      this.dismissFinale();
      this.spotlightPointer = null;
      this.scheduleSpotlight();
      return;
    }

    this.stageBtns.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.stage === snapshot.stageFilter)));
    this.calendarCaption.textContent = snapshot.catalogDay
      ? dateCaption(snapshot.catalogDay) : 'Расписание спектаклей';
    this.calendarBtn.classList.toggle('calendar-trigger-active', Boolean(snapshot.catalogDay));
    this.calendarBtn.setAttribute('aria-label', snapshot.catalogDay
      ? `Расписание спектаклей, выбрано ${dateCaption(snapshot.catalogDay)}` : 'Расписание спектаклей');
    this.searchWrap.hidden = snapshot.catalogSize <= SEARCH_THRESHOLD;
    if (this.searchInput.value !== snapshot.query) this.searchInput.value = snapshot.query;

    const key = [snapshot.catalogMonth, snapshot.catalogDay, snapshot.stageFilter, snapshot.ageFilter, snapshot.pushkaOnly, snapshot.hideSoldOut, snapshot.query].join('|');
    if (key === this.filterKey) {
      if (returning) {
        fitShowTitles(this.viewEl);
        this.moveSpotlight(this.spotlightIndex, 'instant');
        this.scheduleSpotlight();
      }
      return;
    }
    const resetScroll = this.filterKey !== null;
    this.dismissFinale();
    this.filterKey = key;
    this.spotlightIndex = 0;
    this.spotlightPointer = null;

    this.emptyEl.hidden = snapshot.filteredShows.length > 0;
    const hasShows = snapshot.catalogSize > 0;
    this.emptyEl.querySelector('h2').textContent = hasShows
      ? 'По этим фильтрам ничего не найдено' : 'Афиша пока пуста';
    this.emptyEl.querySelector('#btn-reset-filters').hidden = !hasShows;
    this.searchAllMonthsBtn.hidden = !hasShows || !snapshot.query.trim() || snapshot.catalogMonth === 'all';
    const groups = new Map();
    const shows = [...snapshot.filteredShows].sort((first, second) =>
      premierePriority(second) - premierePriority(first));
    for (const show of shows) {
      const sessionsByMonth = new Map();
      for (const session of snapshot.getCardSessions(show)) {
        const month = monthCaption(session.month) ? session.month : '';
        if (!sessionsByMonth.has(month)) sessionsByMonth.set(month, []);
        sessionsByMonth.get(month).push(session);
      }
      if (!sessionsByMonth.size) sessionsByMonth.set('', []);
      for (const [month, sessions] of sessionsByMonth) {
        if (!groups.has(month)) groups.set(month, []);
        groups.get(month).push({ show, sessions, month });
      }
    }

    const months = [...groups.keys()].filter(Boolean).sort();
    const entries = [...months, ''].flatMap((month) => groups.get(month) || []);
    const selectedDay = Boolean(snapshot.catalogDay);
    const listEntries = selectedDay ? entries : entries.filter(({ show }) => !isImportant(show));
    listEntries.sort((first, second) =>
      (first.sessions[0]?.timestamp ?? Infinity) - (second.sessions[0]?.timestamp ?? Infinity));
    this.listEl.innerHTML = listEntries.map(({ show, sessions, month }) =>
      this.renderCard(show, sessions, selectedDay, month)).join('');
    this.hasShows = entries.length > 0;
    this.renderSpotlight(selectedDay ? [] : entries);

    fitShowTitles(this.viewEl);
    if (resetScroll) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  renderSpotlight(entries) {
    const spotlight = new Map();
    for (const entry of entries) {
      const { show } = entry;
      if (isImportant(show) && !spotlight.has(show.id)) spotlight.set(show.id, entry);
    }
    const selected = Array.from(spotlight.values());
    const slides = selected.map(({ show, sessions, month }, index) =>
      this.renderCard(show, sessions, false, month, index));
    // The duplicate lets the final slide travel forward into the first.
    if (slides.length > 1) slides.push(slides[0]);
    this.spotlightTrack.classList.remove('spotlight-dragging');
    this.spotlightTrack.innerHTML = slides.join('');
    if (selected.length > 1) this.spotlightTrack.lastElementChild.setAttribute('aria-hidden', 'true');
    this.spotlightControls.innerHTML = selected.map(({ show }, index) =>
      `<button type="button" data-slide="${index}" aria-label="${escapeHtml(show.title)}" aria-controls="spotlight-slides"></button>`).join('');
    this.spotlightEl.hidden = !selected.length;
    this.spotlightControls.hidden = !selected.length;
    this.updateSpotlight();
    this.moveSpotlight(0, 'instant');
    this.scheduleSpotlight();
  }

  scheduleSpotlight() {
    clearInterval(this.spotlightTimer);
    this.spotlightTimer = null;
    if (this.viewEl.hidden || document.hidden || this.reducedMotion.matches
      || this.spotlightPointer !== null || this.spotlightControls.children.length < 2) return;
    this.spotlightTimer = setInterval(() => {
      const { bottom, top } = this.spotlightTrack.getBoundingClientRect();
      const focused = this.spotlightEl.contains(document.activeElement)
        && document.activeElement.matches(':focus-visible');
      if (bottom <= this.headerEl.getBoundingClientRect().bottom || top >= window.innerHeight || focused) return;
      this.moveSpotlight(this.spotlightIndex + 1);
    }, SPOTLIGHT_INTERVAL);
  }

  moveSpotlight(index, behavior = 'auto') {
    const slide = this.spotlightTrack.children[index];
    if (slide) this.spotlightTrack.scrollTo({ left: slide.offsetLeft, behavior });
  }

  syncSpotlight() {
    if (this.spotlightTrack.classList.contains('spotlight-dragging')) return;
    const { clientWidth, scrollLeft } = this.spotlightTrack;
    const count = this.spotlightControls.children.length;
    if (!clientWidth || !count || this.viewEl.hidden) return;
    const position = Math.max(0, Math.min(count, Math.round(scrollLeft / clientWidth)));
    const index = position % count;
    if (position === count && Math.abs(scrollLeft - this.spotlightTrack.lastElementChild.offsetLeft) < 2) {
      this.moveSpotlight(0, 'instant');
    }
    if (index === this.spotlightIndex) return;
    this.spotlightIndex = index;
    this.updateSpotlight();
  }

  updateSpotlight() {
    const index = this.spotlightIndex;
    Array.from(this.spotlightTrack.children).forEach((slide, slideIndex) => {
      slide.inert = slideIndex !== index;
    });
    Array.from(this.spotlightControls.children).forEach((button, buttonIndex) => {
      if (buttonIndex === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const pager = this.spotlightControls;
    const current = pager.children[index];
    if (!current || pager.scrollWidth <= pager.clientWidth) return;
    const left = current.offsetLeft;
    if (left < pager.scrollLeft || left + current.offsetWidth > pager.scrollLeft + pager.clientWidth) {
      pager.scrollTo({ left: left + (current.offsetWidth - pager.clientWidth) / 2 });
    }
  }

  bindFinale() {
    const curtain = document.getElementById('catalog-curtain');
    const poster = document.getElementById('catalog-curtain-poster');
    const encore = document.getElementById('catalog-encore');
    let seen = false;
    let entered = false;
    let revealTimer;
    let pullCount = 0;
    let lastPullTime = -Infinity;

    const reveal = () => { if (!this.finaleEl.hidden) encore.hidden = false; };
    const showStill = () => {
      curtain.hidden = true;
      poster.hidden = false;
      poster.src = './assets/animation/curtains-open.png';
      reveal();
    };
    const play = () => {
      seen = true;
      if (this.reducedMotion.matches) {
        showStill();
        return;
      }
      curtain.addEventListener('load', () => {
        if (this.finaleEl.hidden) return;
        curtain.hidden = false;
        poster.hidden = true;
        revealTimer = setTimeout(reveal, CURTAIN_REVEAL_DELAY);
      }, { once: true });
      curtain.addEventListener('error', showStill, { once: true });
      curtain.src = './assets/animation/curtains.png';
    };

    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      if (this.finaleEl.hidden) return;
      if (entry.intersectionRatio >= .1 && !entered) {
        entered = true;
        play();
      } else if (!entry.isIntersecting && entered) {
        this.dismissFinale();
      }
    }, { threshold: [0, .1] }) : null;

    this.dismissFinale = () => {
      pullCount = 0;
      if (this.finaleEl.hidden) return;
      observer?.disconnect();
      clearTimeout(revealTimer);
      this.finaleEl.hidden = true;
    };

    const open = () => {
      if (seen || !this.finaleEl.hidden) return;
      this.finaleEl.hidden = false;
      if (observer) observer.observe(this.finaleEl);
      else play();
      requestAnimationFrame(() => {
        if (this.finaleEl.hidden) return;
        const { top } = this.finaleEl.getBoundingClientRect();
        window.scrollTo({
          top: window.scrollY + top - this.headerEl.getBoundingClientRect().bottom - 10,
          behavior: this.reducedMotion.matches ? 'instant' : 'smooth',
        });
      });
    };

    document.getElementById('catalog-top').addEventListener('click', () => {
      document.getElementById('catalog-title').focus({ preventScroll: true });
      if (!observer || this.reducedMotion.matches) this.dismissFinale();
      window.scrollTo({ top: 0, behavior: this.reducedMotion.matches ? 'instant' : 'smooth' });
    });

    const canPull = () => !seen && this.finaleEl.hidden
      && !this.viewEl.hidden && this.hasShows && !this.calendarDialog.open;
    const atBottom = () => {
      const scroller = document.scrollingElement;
      return scroller && scroller.scrollHeight - scroller.clientHeight - window.scrollY <= 10;
    };
    const countPull = (time) => {
      if (time - lastPullTime > CURTAIN_PULL_TIMEOUT) pullCount = 0;
      lastPullTime = time;
      pullCount += 1;
      if (pullCount === CURTAIN_PULL_COUNT) open();
    };
    window.addEventListener('scroll', () => {
      if (pullCount && !atBottom()) pullCount = 0;
    }, { passive: true });

    // Only a fresh gesture at the bottom can take over from native scrolling.
    let touch = null;
    const stopPull = () => {
      touch = null;
      window.removeEventListener('touchmove', trackPull);
    };
    const trackPull = (event) => {
      if (!touch || event.touches.length !== 1 || !canPull() || !atBottom()) {
        stopPull();
        return;
      }
      const point = event.touches[0];
      const distance = touch.y - point.clientY;
      touch.pulled = distance > Math.abs(point.clientX - touch.x) ? distance : 0;
      if (touch.pulled > 0 && event.cancelable) event.preventDefault();
    };
    window.addEventListener('touchstart', (event) => {
      stopPull();
      if (event.touches.length !== 1 || !canPull() || !atBottom()) return;
      const point = event.touches[0];
      touch = { x: point.clientX, y: point.clientY, pulled: 0 };
      window.addEventListener('touchmove', trackPull, { passive: false });
    }, { passive: true });
    window.addEventListener('touchend', (event) => {
      const pulled = touch?.pulled ?? 0;
      stopPull();
      if (pulled >= CURTAIN_PULL_DISTANCE && canPull() && atBottom()) countPull(event.timeStamp);
    }, { passive: true });
    window.addEventListener('touchcancel', stopPull, { passive: true });

    let wheelDistance = 0;
    let wheelTime = -Infinity;
    let wheelArmed = false;
    window.addEventListener('wheel', (event) => {
      const pausedFor = event.timeStamp - wheelTime;
      wheelTime = event.timeStamp;
      const atEnd = canPull() && atBottom() && !event.ctrlKey && !event.shiftKey
        && event.deltaY > Math.abs(event.deltaX);
      if (!atEnd) {
        wheelArmed = false;
        return;
      }
      if (pausedFor >= CURTAIN_WHEEL_PAUSE) {
        wheelDistance = 0;
        wheelArmed = true;
      }
      if (!wheelArmed) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      wheelDistance += Math.min(48, event.deltaY * unit);
      if (wheelDistance >= CURTAIN_WHEEL_DISTANCE) {
        wheelArmed = false;
        countPull(event.timeStamp);
      }
    }, { passive: true });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'PageDown' && event.shiftKey && !event.repeat && !event.defaultPrevented
        && canPull() && atBottom()) {
        event.preventDefault();
        countPull(event.timeStamp);
      }
    });
  }

  resetCalendarDate() {
    this.vm.setCatalogMonth('all');
    this.closeCalendar();
  }

  closeCalendar() {
    if (!this.calendarDialog.open) return false;
    this.calendarDialog.close();
    return true;
  }

  moveCalendar(step) {
    this.calendarMonth = shiftMonth(this.calendarMonth, step);
    this.renderCalendar();
    const arrow = step < 0 ? this.calendarPrev : this.calendarNext;
    if (arrow.disabled) (this.calendarDays.querySelector('button:not(:disabled)')
      || this.calendarDialog.querySelector('.calendar-close')).focus();
  }

  renderCalendar() {
    const { calendarDays, catalogDay } = this.vm.getSnapshot();
    const months = [...calendarDays.keys()].sort().map((day) => day.slice(0, 7));
    const month = this.calendarMonth;
    const [year, number] = month.split('-').map(Number);
    const firstWeekday = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, number, 0)).getUTCDate();
    this.calendarLabel.firstElementChild.textContent = monthCaption(month);
    this.calendarLabel.lastElementChild.textContent = year;
    this.calendarPrev.disabled = !months.length || month <= months[0];
    this.calendarNext.disabled = !months.length || month >= months.at(-1);
    this.calendarDays.innerHTML = Array.from({ length: daysInMonth }, (_, index) => {
      const day = `${month}-${String(index + 1).padStart(2, '0')}`;
      const hasShows = calendarDays.has(day);
      const hasTickets = calendarDays.get(day);
      const availability = hasTickets ? 'есть билеты' : hasShows ? 'есть показы, билеты недоступны' : 'показов нет';
      return `<button type="button" data-calendar-day="${day}"${index === 0 ? ` style="grid-column: ${firstWeekday + 1}"` : ''}
        class="${hasShows ? 'calendar-has-shows' : ''}" aria-label="${dateCaption(day)}, ${availability}"
        aria-pressed="${day === catalogDay}"${hasShows ? '' : ' disabled'}><span class="calendar-day-number">${index + 1}</span></button>`;
    }).join('');
  }

  renderCard(show, sessions, selectedDay, month, spotlightIndex = null) {
    const spotlight = spotlightIndex !== null;
    const large = spotlight || selectedDay;
    const important = isImportant(show);
    const premiere = premierePriority(show);
    const next = sessions[0];
    const date = next ? sessionDate(next).date : '';
    const times = (selectedDay ? sessions : sessions.slice(0, 1)).map(({ time }) => time).filter(Boolean);
    const soldOut = selectedDay
      ? sessions.length > 0 && sessions.every((session) => session.status === 'sold_out')
      : next?.status === 'sold_out';
    const status = soldOut || next?.demo ? ticketStatus(next) : '';
    const badgeText = show.badgeText?.trim() || (premiere ? 'Премьера' : '');
    const badge = /^[А-ЯЁ\s-]+$/u.test(badgeText) && /[А-ЯЁ]{4}/u.test(badgeText)
      ? badgeText[0] + badgeText.slice(1).toLocaleLowerCase('ru')
      : badgeText;
    const facts = showFacts(show);
    const fallback = show.imageFallback ? ` data-image-fallback="${escapeHtml(show.imageFallback)}"` : '';

    return `
      <article class="show-card${large ? ' show-card-large' : ''}${spotlight ? ' show-card-spotlight' : ''}${important ? ' show-card-important' : ''}" data-show-month="${escapeHtml(month)}">
        <h2>
          <button class="show-card-button" type="button" data-open-show="${escapeHtml(show.id)}">
            ${show.image ? `<span class="poster card-poster">
              <img src="${escapeHtml(show.image)}"${fallback} alt="" loading="${spotlightIndex === 0 ? 'eager' : 'lazy'}" decoding="async" />
            </span>` : large ? '<span class="poster card-poster" aria-hidden="true"></span>' : ''}
            <span class="card-copy">
              ${badge ? `<span class="premiere">${escapeHtml(badge)}</span>` : ''}
              <span class="show-title" data-fit-title="${large ? 'wrap' : ''}"><span>${escapeHtml(show.title)}</span></span>
              <span class="card-schedule">
                ${date ? `<span class="card-date">
                  <span>${escapeHtml(date)}</span>${times.length ? `<span class="card-time">${escapeHtml(times.join(' · '))}</span>` : ''}
                </span>` : ''}
                ${facts ? `<span class="show-meta">${escapeHtml(facts)}</span>` : ''}
                ${status ? `<span class="card-ticket-state">${status}</span>` : ''}
              </span>
              ${large && show.shortHook ? `<span class="card-hook">${escapeHtml(show.shortHook)}</span>` : ''}
            </span>
          </button>
        </h2>
      </article>
    `;
  }
}
