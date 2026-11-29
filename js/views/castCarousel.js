const AUTOPLAY_DELAY = 4000;
const PIXELS_PER_SECOND = 18;

export class CastCarousel {
  constructor(list, motionPreference) {
    this.list = list;
    this.section = list.closest('.cast-section');
    this.controls = this.section.querySelector('.cast-controls');
    this.button = this.controls.querySelector('[data-cast-autoplay]');
    this.motionPreference = motionPreference;
    this.cards = Array.from(list.children);
    this.portrait = list.querySelector('.cast-photo');
    this.listeners = new AbortController();
    this.loopStart = null;
    this.visible = false;
    this.paused = false;
    this.dragging = false;
    this.touching = false;
    this.timer = null;
    this.frame = null;

    const options = { signal: this.listeners.signal, passive: true };
    this.section.addEventListener('pointerdown', () => {
      this.dragging = true;
      this.stop();
    }, options);
    const endDrag = () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.schedule();
    };
    window.addEventListener('pointerup', endDrag, options);
    window.addEventListener('pointercancel', endDrag, options);
    list.addEventListener('touchstart', () => {
      this.touching = true;
      this.stop();
    }, options);
    const endTouch = (event) => {
      if (event.touches.length) return;
      this.touching = false;
      this.schedule();
    };
    list.addEventListener('touchend', endTouch, options);
    list.addEventListener('touchcancel', endTouch, options);
    list.addEventListener('wheel', (event) => {
      if (event.deltaX || event.shiftKey) this.schedule();
    }, options);
    list.addEventListener('scroll', () => {
      if (this.frame === null) this.schedule();
    }, options);
    this.section.addEventListener('keydown', () => this.schedule(), options);
    document.addEventListener('visibilitychange', () => this.schedule(), options);
    this.button.addEventListener('click', () => {
      this.paused = !this.paused;
      this.button.setAttribute('aria-pressed', String(this.paused));
      this.schedule();
    }, options);
  }

  updateVisibility(top, bottom) {
    const first = this.cards[0];
    const last = this.cards[this.cards.length - 1];
    const overflows = last.offsetLeft + last.offsetWidth + first.offsetLeft > this.list.clientWidth + 1;
    const enabled = overflows && !this.motionPreference.matches;
    this.controls.hidden = !overflows;
    this.button.hidden = !enabled;
    if (this.loopStart) {
      if (enabled) {
        this.cycle = this.measureCycle();
      } else {
        while (last.nextElementSibling) last.nextElementSibling.remove();
        this.loopStart = null;
        this.list.classList.remove('cast-list-loop');
      }
    }
    const bounds = this.portrait.getBoundingClientRect();
    const visible = enabled && bounds.top >= top - 1 && bounds.bottom <= bottom + 1;
    if (visible === this.visible) return;
    this.visible = visible;
    this.schedule();
  }

  schedule() {
    this.stop();
    if (!this.visible || this.paused || this.dragging || this.touching || document.hidden) return;
    this.timer = setTimeout(() => this.play(), AUTOPLAY_DELAY);
  }

  play() {
    this.timer = null;
    if (!this.loopStart) {
      for (const card of this.cards) {
        const copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        this.list.append(copy);
      }
      this.loopStart = this.cards[this.cards.length - 1].nextElementSibling;
      this.list.classList.add('cast-list-loop');
    }

    this.cycle = this.measureCycle();
    let position = Math.max(0, this.list.scrollLeft);
    let previous;
    const advance = (time) => {
      if (this.cycle <= 0) {
        this.stop();
        return;
      }
      const elapsed = previous === undefined ? 0 : Math.min(time - previous, 50);
      previous = time;
      position = (position + elapsed * PIXELS_PER_SECOND / 1000) % this.cycle;
      this.list.scrollLeft = position;
      this.frame = requestAnimationFrame(advance);
    };
    this.frame = requestAnimationFrame(advance);
  }

  measureCycle() {
    return this.loopStart.getBoundingClientRect().left - this.cards[0].getBoundingClientRect().left;
  }

  stop() {
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.timer = null;
    this.frame = null;
  }

  destroy() {
    this.stop();
    this.listeners.abort();
  }
}
