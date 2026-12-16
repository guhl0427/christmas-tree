import { gsap } from 'gsap';
import { QUALITY_LEVELS, QUALITY_ORDER, TREES } from '../config.js';

const CHEVRON_LEFT = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CHEVRON_RIGHT = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9.5 5l7 7-7 7" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_CARD = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M12 8.2l1.02 2.06 2.28.33-1.65 1.6.39 2.27L12 13.37l-2.04 1.09.39-2.27-1.65-1.6 2.28-.33z" fill="currentColor"/></svg>`;
const ICON_MUTED = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9.4v5.2h3.3L12 18.4V5.6L7.3 9.4H4z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M15.6 9.6l4.8 4.8m0-4.8-4.8 4.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;

const NAV_IDLE_MS = 2200;
const QUALITY_LABELS = { high: '高', medium: '中', low: '低' };

export class Controls {
  constructor({
    onPrev,
    onNext,
    onQuality,
    onCard,
    onSound,
    soundOn = false,
    soundAvailable = true,
    quality = 'high',
    reducedMotion = false,
    greeting = '',
  }) {
    this.onPrev = onPrev;
    this.onNext = onNext;
    this.onQuality = onQuality;
    this.onCard = onCard;
    this.onSound = onSound;
    this.soundOn = Boolean(soundOn);
    this.soundAvailable = soundAvailable;
    this.reduced = reducedMotion;
    this.index = 0;
    this._navTimer = 0;
    this._navPinned = false;
    this._build(quality);
    this._bindNavReveal();
    this.setGreeting(greeting);
  }

  _build(quality) {
    const app = document.querySelector('#app');
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="vignette" aria-hidden="true"></div>
      <div class="ui">
        <div class="brand">
          <span class="brand__star" aria-hidden="true">✦</span>
          <span class="brand__name">Christmas <em>Tree</em></span>
        </div>
        <button class="nav nav--prev" type="button" aria-label="上一棵圣诞树" title="上一棵（←）">
          <span class="nav__glow" aria-hidden="true"></span>
          ${CHEVRON_LEFT}
        </button>
        <button class="nav nav--next" type="button" aria-label="下一棵圣诞树" title="下一棵（→）">
          <span class="nav__glow" aria-hidden="true"></span>
          ${CHEVRON_RIGHT}
        </button>
        <div class="meta" role="status" aria-live="polite">
          <div class="meta__count">
            <span class="meta__current js-current">01</span>
            <span>/</span>
            <span>${String(TREES.length).padStart(2, '0')}</span>
          </div>
          <div class="meta__name">
            <div class="meta__zh js-zh"></div>
            <div class="meta__en js-en"></div>
          </div>
          <div class="meta__rule" aria-hidden="true"></div>
          <div class="meta__to" hidden>
            <span class="meta__to-label">To</span>
            <span class="js-to"></span>
          </div>
        </div>
        <div class="quality" role="group" aria-label="画质">
          <span class="quality__label">画质</span>
          ${QUALITY_ORDER.map(
            (level) => `
          <button
            class="quality__btn"
            type="button"
            data-level="${level}"
            aria-pressed="${level === quality}"
            title="画质：${QUALITY_LABELS[level]}（${QUALITY_LEVELS[level].count.toLocaleString('en-US')} 粒子）"
          >${QUALITY_LABELS[level]}</button>`,
          ).join('')}
        </div>
        <button
          class="sound-btn"
          type="button"
          aria-pressed="${this.soundOn ? 'true' : 'false'}"
          aria-label="${this.soundOn ? '关闭声音' : '开启声音'}"
          title="${this.soundOn ? '关闭声音（M）' : '开启声音（M）'}"
          disabled
          ${this.soundAvailable ? '' : 'hidden'}
        >
          <span class="sound-btn__icon sound-btn__icon--bars" aria-hidden="true"
            ><i></i><i></i><i></i><i></i
          ></span>
          <span class="sound-btn__icon sound-btn__icon--muted" aria-hidden="true"
            >${ICON_MUTED}</span
          >
          <span class="sound-btn__label js-sound-label">${this.soundOn ? '关闭声音' : '开启声音'}</span>
        </button>
        <button class="card-btn" type="button" title="制作贺卡" disabled>
          <span class="card-btn__icon" aria-hidden="true">${ICON_CARD}</span>
          <span class="card-btn__label">制作贺卡</span>
        </button>
      </div>
    `;
    while (wrapper.firstElementChild) {
      app.appendChild(wrapper.firstElementChild);
    }

    this.ui = app.querySelector('.ui');
    this.prevBtn = app.querySelector('.nav--prev');
    this.nextBtn = app.querySelector('.nav--next');
    this.elCurrent = app.querySelector('.js-current');
    this.elZh = app.querySelector('.js-zh');
    this.elEn = app.querySelector('.js-en');
    this.brand = app.querySelector('.brand');
    this.meta = app.querySelector('.meta');
    this.quality = app.querySelector('.quality');
    this.qualityBtns = [...app.querySelectorAll('.quality__btn')];
    this.soundBtn = app.querySelector('.sound-btn');
    this.soundLabel = app.querySelector('.js-sound-label');
    this.cardBtn = app.querySelector('.card-btn');
    this.toRow = app.querySelector('.meta__to');
    this.elTo = app.querySelector('.js-to');
    this.boot = document.querySelector('#boot');

    this.prevBtn.addEventListener('click', () => {
      this.onPrev();
      this._scheduleNavHide(900);
    });
    this.nextBtn.addEventListener('click', () => {
      this.onNext();
      this._scheduleNavHide(900);
    });

    for (const btn of this.qualityBtns) {
      btn.addEventListener('click', () => {
        const level = btn.dataset.level;
        if (btn.getAttribute('aria-pressed') === 'true') return;
        this.setQuality(level);
        this.onQuality?.(level);
      });
    }

    this.cardBtn.addEventListener('click', () => this.onCard?.());
    this.soundBtn.addEventListener('click', () => this.onSound?.());
  }

  _bindNavReveal() {
    const reveal = () => this._revealNav();
    window.addEventListener('pointermove', reveal, { passive: true });
    window.addEventListener('pointerdown', reveal, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => this._hideNav());
    window.addEventListener('blur', () => this._hideNav());

    [this.prevBtn, this.nextBtn].forEach((btn) => {
      btn.addEventListener('pointerenter', () => {
        this._navPinned = true;
        this._revealNav();
      });
      btn.addEventListener('pointerleave', () => {
        this._navPinned = false;
        this._scheduleNavHide(900);
      });
      btn.addEventListener('focus', () => {
        this._navPinned = true;
        this._revealNav();
      });
      btn.addEventListener('blur', () => {
        this._navPinned = false;
        this._scheduleNavHide(900);
      });
    });
  }

  _revealNav() {
    this.ui.classList.add('nav-awake');
    this._scheduleNavHide();
  }

  _scheduleNavHide(delay = NAV_IDLE_MS) {
    clearTimeout(this._navTimer);
    this._navTimer = setTimeout(() => {
      if (this._navPinned) return;
      this.ui.classList.remove('nav-awake');
    }, delay);
  }

  _hideNav() {
    clearTimeout(this._navTimer);
    if (!this._navPinned) this.ui.classList.remove('nav-awake');
  }

  setQuality(level) {
    for (const btn of this.qualityBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.level === level));
    }
  }

  setGreeting(text) {
    this.elTo.textContent = text;
    this.toRow.hidden = !text;
  }

  setSound(on) {
    this.soundOn = Boolean(on);
    if (!this.soundBtn) return;
    const label = this.soundOn ? '关闭声音' : '开启声音';
    this.soundBtn.setAttribute('aria-pressed', String(this.soundOn));
    this.soundBtn.setAttribute('aria-label', label);
    this.soundBtn.title = `${label}（M）`;
    this.soundLabel.textContent = label;
  }

  setTree(index, meta) {
    this.index = index;
    this.elCurrent.textContent = String(index + 1).padStart(2, '0');
    this.elZh.textContent = meta.name;
    this.elEn.textContent = meta.en;
    document.documentElement.style.setProperty('--accent', meta.accent);

    if (this.reduced) return;

    gsap.killTweensOf([this.elZh, this.elEn, this.elCurrent]);
    gsap.fromTo(
      [this.elZh, this.elEn],
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.04 },
    );
    gsap.fromTo(
      this.elCurrent,
      { opacity: 0.15, y: 3 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
    );
  }

  ready() {
    this.cardBtn.disabled = false;
    if (!this.soundBtn.hidden) this.soundBtn.disabled = false;
    if (this.boot) this.boot.classList.add('done');
    if (this.reduced) {
      [this.brand, this.meta, this.quality, this.soundBtn, this.cardBtn].forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    gsap.to(this.brand, { opacity: 1, y: 0, duration: 1.1, delay: 0.35, ease: 'power2.out' });
    gsap.to(this.meta, { opacity: 1, y: 0, duration: 1.1, delay: 0.5, ease: 'power2.out' });
    gsap.to(this.quality, { opacity: 1, duration: 1.1, delay: 0.65, ease: 'power2.out' });
    gsap.to([this.soundBtn, this.cardBtn], {
      opacity: 1,
      duration: 1.1,
      delay: 0.65,
      ease: 'power2.out',
    });
  }
}
