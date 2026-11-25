import { gsap } from 'gsap';

const CHEVRON_LEFT = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CHEVRON_RIGHT = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9.5 5l7 7-7 7" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export class Controls {
  constructor({ onPrev, onNext, reducedMotion = false }) {
    this.onPrev = onPrev;
    this.onNext = onNext;
    this.reduced = reducedMotion;
    this.index = 0;
    this._build();
  }

  _build() {
    const app = document.querySelector('#app');
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="vignette" aria-hidden="true"></div>
      <div class="ui">
        <div class="brand">
          <span class="brand__star" aria-hidden="true">✦</span>
          <span class="brand__name">NOËL</span>
          <span class="brand__sub">粒子工坊</span>
        </div>
        <div class="legend"><b>SEVEN FORMS</b><br/>ONE LIGHT</div>
        <button class="nav nav--prev" type="button" aria-label="上一棵圣诞树" title="上一棵（←）">${CHEVRON_LEFT}</button>
        <button class="nav nav--next" type="button" aria-label="下一棵圣诞树" title="下一棵（→）">${CHEVRON_RIGHT}</button>
        <div class="meta" role="status" aria-live="polite">
          <div class="meta__count">
            <span class="meta__current js-current">01</span>
            <span>/</span>
            <span>07</span>
          </div>
          <div class="meta__name">
            <div class="meta__zh js-zh"></div>
            <div class="meta__en js-en"></div>
          </div>
          <div class="meta__rule" aria-hidden="true"></div>
          <div class="meta__hint">拖拽旋转 · 双击绽放 · ← → 切换</div>
        </div>
      </div>
    `;
    while (wrapper.firstElementChild) {
      app.appendChild(wrapper.firstElementChild);
    }

    this.prevBtn = app.querySelector('.nav--prev');
    this.nextBtn = app.querySelector('.nav--next');
    this.elCurrent = app.querySelector('.js-current');
    this.elZh = app.querySelector('.js-zh');
    this.elEn = app.querySelector('.js-en');
    this.brand = app.querySelector('.brand');
    this.legend = app.querySelector('.legend');
    this.meta = app.querySelector('.meta');
    this.boot = document.querySelector('#boot');

    this.prevBtn.addEventListener('click', () => this.onPrev());
    this.nextBtn.addEventListener('click', () => this.onNext());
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
      { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.04 }
    );
    gsap.fromTo(
      this.elCurrent,
      { opacity: 0.15, y: 3 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
    );
  }

  ready() {
    if (this.boot) this.boot.classList.add('done');
    if (this.reduced) {
      [this.brand, this.legend, this.prevBtn, this.nextBtn, this.meta].forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = el === this.meta ? 'translateX(-50%)' : 'none';
      });
      return;
    }

    gsap.to(this.brand, { opacity: 1, y: 0, duration: 1.1, delay: 0.35, ease: 'power2.out' });
    gsap.to(this.legend, { opacity: 1, y: 0, duration: 1.1, delay: 0.5, ease: 'power2.out' });
    gsap.to([this.prevBtn, this.nextBtn], { opacity: 1, duration: 1.0, delay: 0.65, ease: 'power2.out' });
    gsap.to(this.meta, {
      opacity: 1,
      duration: 1.2,
      delay: 0.55,
      ease: 'power2.out',
      onStart: () => {
        this.meta.style.transform = 'translateX(-50%)';
      },
    });
  }

  showError(error) {
    if (!this.boot) return;
    this.boot.classList.remove('done');
    const inner = this.boot.querySelector('.boot__inner');
    if (inner) {
      inner.innerHTML = `
        <div class="boot__title">NOËL</div>
        <div class="boot__line"></div>
        <div class="boot__error">场景未能点亮。<br/>请确认浏览器已开启 WebGL，并尝试刷新页面。</div>
      `;
    }
    console.error(error);
  }
}