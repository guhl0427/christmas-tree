import { TREES } from '../config.js';
import { PortraitRenderer } from '../core/PortraitRenderer.js';
import {
  CARD_WIDTH,
  CARD_HEIGHT,
  cleanGreeting,
  cardFileBase,
  paintCardOverlay,
  drawCard,
  encodePng,
  pickVideoFormat,
  deliverBlob,
} from './shareCard.js';

const PREVIEW_W = 540;
const PREVIEW_H = 960;
const VIDEO_MS = 6000;
const VIDEO_FPS = 30;
const VIDEO_HINT = '6 秒动态 · 1080 × 1920';

const ICON_IMAGE = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M12 8.2l1.02 2.06 2.28.33-1.65 1.6.39 2.27L12 13.37l-2.04 1.09.39-2.27-1.65-1.6 2.28-.33z" fill="currentColor"/></svg>`;
const ICON_VIDEO = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.4" stroke="currentColor" stroke-width="1.2"/><path d="M10.2 8.6l5 3.4-5 3.4z" fill="currentColor"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;

export class CardDialog {
  constructor({
    scene,
    quality,
    trees = TREES,
    reducedMotion = false,
    preferShare = false,
    onPickTree,
    onGreetingChange,
    onOpen,
    onClose,
    onScale,
  }) {
    this.scene = scene;
    this.quality = quality;
    this.trees = trees;
    this.reduced = reducedMotion;
    this.preferShare = preferShare;
    this.onPickTree = onPickTree;
    this.onGreetingChange = onGreetingChange;
    this.onOpen = onOpen;
    this.onClose = onClose;
    this.onScale = onScale;
    this.coarse = window.matchMedia('(pointer: coarse)').matches;

    this._built = false;
    this._open = false;
    this.isOpen = false;
    this._busy = false;
    this._recording = null;
    this._pendingVideo = null;
    this._raf = 0;
    this._closeTimer = 0;
    this._resultTimers = new Map();
    this.index = 0;
    this.meta = trees[0];
    this.greeting = '';
    this.imageIdle = preferShare ? '分享图片' : '保存图片';
    this._onKeyDown = (event) => this._handleKeyDown(event);
  }

  _ensureBuilt() {
    if (this._built) return;
    this._built = true;

    const modal = document.createElement('div');
    modal.className = 'card-modal';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="card-modal__scrim" data-close></div>
      <section class="card-modal__panel" role="dialog" aria-modal="true" aria-labelledby="card-modal-title" tabindex="-1">
        <button class="card-modal__close" type="button" aria-label="关闭" data-close>${ICON_CLOSE}</button>
        <div class="card-modal__preview">
          <div class="card-frame">
            <canvas class="card-frame__canvas" width="${PREVIEW_W}" height="${PREVIEW_H}"></canvas>
          </div>
        </div>
        <div class="card-modal__body">
          <header class="card-head">
            <h2 class="card-head__title" id="card-modal-title">制作贺卡</h2>
            <p class="card-head__sub">挑选树形与称呼，导出 9:16 竖屏贺卡</p>
          </header>
          <div class="card-field">
            <span class="card-field__label">树形</span>
            <div class="card-trees" role="group" aria-label="选择树形">
              ${this.trees
                .map(
                  (tree, i) => `
                <button class="card-tree" type="button" data-index="${i}" aria-pressed="false" style="--dot:${tree.accent}">
                  <span class="card-tree__dot" aria-hidden="true"></span>
                  <span class="card-tree__no">${String(i + 1).padStart(2, '0')}</span>
                  <span class="card-tree__name">${tree.name}</span>
                </button>`,
                )
                .join('')}
            </div>
          </div>
          <label class="card-field">
            <span class="card-field__label">To <em>选填</em></span>
            <input class="card-input js-card-name" type="text" maxlength="24" placeholder="收件人的名字" autocomplete="off" spellcheck="false" />
          </label>
          <div class="card-actions">
            <button class="card-action card-action--primary js-card-image" type="button">
              <span class="card-action__icon" aria-hidden="true">${ICON_IMAGE}</span>
              <span class="card-action__text">
                <span class="card-action__title">${this.imageIdle}</span>
                <span class="card-action__hint">PNG · 1080 × 1920</span>
              </span>
            </button>
            <button class="card-action js-card-video" type="button">
              <span class="card-action__icon" aria-hidden="true">${ICON_VIDEO}</span>
              <span class="card-action__text">
                <span class="card-action__title">录制短片</span>
                <span class="card-action__hint">${VIDEO_HINT}</span>
              </span>
              <span class="card-action__progress" aria-hidden="true"></span>
            </button>
          </div>
          <p class="card-note" role="status" aria-live="polite"></p>
        </div>
      </section>
    `;
    document.querySelector('#app').appendChild(modal);

    this.modal = modal;
    this.panel = modal.querySelector('.card-modal__panel');
    this.previewCanvas = modal.querySelector('.card-frame__canvas');
    this.previewCtx = this.previewCanvas.getContext('2d');
    this.input = modal.querySelector('.js-card-name');
    this.imageBtn = modal.querySelector('.js-card-image');
    this.videoBtn = modal.querySelector('.js-card-video');
    this.imageTitle = this.imageBtn.querySelector('.card-action__title');
    this.videoTitle = this.videoBtn.querySelector('.card-action__title');
    this.videoHint = this.videoBtn.querySelector('.card-action__hint');
    this.videoProgress = this.videoBtn.querySelector('.card-action__progress');
    this.note = modal.querySelector('.card-note');
    this.treeBtns = [...modal.querySelectorAll('.card-tree')];
    this._ui = document.querySelector('.ui');

    this.overlay = document.createElement('canvas');
    this.overlay.width = CARD_WIDTH;
    this.overlay.height = CARD_HEIGHT;
    this.overlayCtx = this.overlay.getContext('2d');

    this.exportCanvas = document.createElement('canvas');
    this.exportCanvas.width = CARD_WIDTH;
    this.exportCanvas.height = CARD_HEIGHT;
    this.exportCtx = this.exportCanvas.getContext('2d');

    this.portrait = new PortraitRenderer(this.scene, this.quality);
    this._videoFormat = pickVideoFormat();
    if (!this._videoFormat) {
      this.videoBtn.disabled = true;
      this.videoHint.textContent = '当前浏览器不支持短片录制';
    }

    modal.addEventListener('click', (event) => {
      if (event.target.closest('[data-close]')) this.close();
    });
    for (const btn of this.treeBtns) {
      btn.addEventListener('click', () => this._pick(Number(btn.dataset.index)));
    }
    this.input.addEventListener('input', () => {
      this._clearPendingVideo();
      this.greeting = cleanGreeting(this.input.value);
      this._rebuildOverlay();
      this.onGreetingChange?.(this.greeting);
    });
    this.imageBtn.addEventListener('click', () => this._exportImage());
    this.videoBtn.addEventListener('click', () => this._handleVideo());
    window.addEventListener('keydown', this._onKeyDown, true);
  }

  open(index, greeting = '') {
    this._ensureBuilt();
    clearTimeout(this._closeTimer);
    this._clearResultTimers();
    this._clearPendingVideo();
    this._returnFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    this._open = true;
    this.isOpen = true;
    this.setTree(index);
    this.input.value = greeting;
    this.greeting = greeting;
    this._rebuildOverlay();
    this._setNote('');
    this._resetActionTitles();
    this._setBusy(false);

    this.modal.hidden = false;
    if (this._ui) this._ui.inert = true;
    void this.modal.offsetWidth;
    this.modal.classList.add('is-open');
    this.onOpen?.();
    this.portrait.setSize(PREVIEW_W, PREVIEW_H);
    this.onScale?.(PREVIEW_H);

    if (this.coarse) this.panel.focus({ preventScroll: true });
    else this.input.focus({ preventScroll: true });

    cancelAnimationFrame(this._raf);
    this._startLoop();
  }

  close() {
    if (!this._open) return;
    this._open = false;
    this.isOpen = false;
    this._clearPendingVideo();
    this._cancelRecording();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._clearResultTimers();
    this._resetActionTitles();
    this._setBusy(false);
    this.modal.classList.remove('is-open');
    if (this._ui) this._ui.inert = false;
    this.onScale?.(0);
    this.onClose?.();

    clearTimeout(this._closeTimer);
    const finish = () => {
      this.modal.hidden = true;
      this._returnFocus?.focus?.({ preventScroll: true });
    };
    if (this.reduced) finish();
    else this._closeTimer = setTimeout(finish, 320);
  }

  setTree(index) {
    this.index = index;
    this.meta = this.trees[index];
    if (!this.treeBtns) return;
    for (const btn of this.treeBtns) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.index) === index));
    }
    this._rebuildOverlay();
  }

  _pick(index) {
    if (this._busy || index === this.index) return;
    this._clearPendingVideo();
    this.onPickTree?.(index);
    this.setTree(index);
  }

  _handleKeyDown(event) {
    if (!this._open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    ) {
      return;
    }
    const count = this.trees.length;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      event.preventDefault();
      event.stopPropagation();
      this._pick((this.index - 1 + count) % count);
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      event.preventDefault();
      event.stopPropagation();
      this._pick((this.index + 1) % count);
    }
  }

  _rebuildOverlay() {
    paintCardOverlay(this.overlayCtx, CARD_WIDTH, CARD_HEIGHT, {
      meta: this.meta,
      greeting: this.greeting,
    });
  }

  _startLoop() {
    const tick = () => {
      if (!this._open) return;
      this._raf = requestAnimationFrame(tick);
      const gl = this.portrait.render();
      if (this._recording) {
        drawCard(this.exportCtx, gl, this.overlay);
        this.previewCtx.drawImage(this.exportCanvas, 0, 0, PREVIEW_W, PREVIEW_H);
        this._tickRecording();
      } else {
        this.previewCtx.drawImage(gl, 0, 0, PREVIEW_W, PREVIEW_H);
        this.previewCtx.drawImage(this.overlay, 0, 0, PREVIEW_W, PREVIEW_H);
      }
    };
    this._raf = requestAnimationFrame(tick);
  }

  _tickRecording() {
    const rec = this._recording;
    if (!rec || rec.cancelled) return;
    const elapsed = Math.min(VIDEO_MS, performance.now() - rec.startedAt);
    this.videoTitle.textContent = `录制中 ${(elapsed / 1000).toFixed(1)}s`;
    this.videoProgress.style.transform = `scaleX(${(elapsed / VIDEO_MS).toFixed(3)})`;
  }

  _setBusy(busy) {
    this._busy = busy;
    this.imageBtn.disabled = busy;
    this.videoBtn.disabled = busy || !this._videoFormat;
    this.input.disabled = busy;
    for (const btn of this.treeBtns) btn.disabled = busy;
  }

  _setNote(text) {
    this.note.textContent = text;
  }

  _clearResultTimers() {
    for (const timer of this._resultTimers.values()) clearTimeout(timer);
    this._resultTimers.clear();
  }

  _resetActionTitles() {
    this.imageTitle.textContent = this.imageIdle;
    this._resetVideoLabel();
  }

  _resetVideoLabel() {
    this.videoTitle.textContent = '录制短片';
    this.videoHint.textContent = this._videoFormat ? VIDEO_HINT : '当前浏览器不支持短片录制';
  }

  _showResult(titleEl, idle, result) {
    const prev = this._resultTimers.get(titleEl);
    if (prev) clearTimeout(prev);
    if (result === 'cancelled') {
      titleEl.textContent = idle;
      return;
    }
    if (result === 'saved' || result === 'shared') {
      titleEl.textContent = result === 'shared' ? '已分享' : '已保存';
    } else {
      titleEl.textContent = '导出失败';
      this._setNote('导出失败，请重试');
    }
    const timer = setTimeout(() => {
      titleEl.textContent = idle;
      this._resultTimers.delete(titleEl);
    }, 1800);
    this._resultTimers.set(titleEl, timer);
  }

  _shareText(meta, greeting) {
    return greeting
      ? `To ${greeting} · ${meta.name} · Christmas Tree`
      : `${meta.name} · Christmas Tree`;
  }

  async _exportImage() {
    if (this._busy) return;
    this._clearResultTimers();
    this._clearPendingVideo();
    this._setBusy(true);
    this._setNote('');
    this.imageTitle.textContent = '正在生成…';

    let result = 'error';
    try {
      try {
        await document.fonts?.ready;
      } catch {
        /* system fonts are an acceptable fallback */
      }
      this.portrait.setSize(CARD_WIDTH, CARD_HEIGHT);
      this.onScale?.(CARD_HEIGHT);
      const gl = this.portrait.render();
      drawCard(this.exportCtx, gl, this.overlay);
      this.portrait.setSize(PREVIEW_W, PREVIEW_H);
      if (this._open) this.onScale?.(PREVIEW_H);
      const blob = await encodePng(this.exportCanvas);
      const meta = this.meta;
      const greeting = this.greeting;
      result = await deliverBlob(blob, {
        filename: `${cardFileBase(meta)}.png`,
        title: `${meta.name} · Christmas Tree`,
        text: this._shareText(meta, greeting),
        preferShare: this.preferShare,
      });
    } catch (error) {
      console.error(error);
    }
    if (!this._open) return;
    this.imageTitle.textContent = this.imageIdle;
    this._setBusy(false);
    this._showResult(this.imageTitle, this.imageIdle, result);
  }

  _handleVideo() {
    if (this._busy) return;
    if (this._pendingVideo) this._deliverPendingVideo();
    else this._recordVideo();
  }

  async _recordVideo() {
    const format = this._videoFormat;
    if (!format || this._busy) return;
    this._clearResultTimers();
    this._setBusy(true);
    this._setNote('');
    this.videoBtn.classList.add('is-recording');
    this.videoProgress.style.transform = 'scaleX(0)';
    this.videoTitle.textContent = '录制中 0.0s';

    this.portrait.setSize(CARD_WIDTH, CARD_HEIGHT);
    this.onScale?.(CARD_HEIGHT);

    const chunks = [];
    let mime = format.mime;
    let stream = null;
    let rec;
    let cancelled = false;
    try {
      try {
        await document.fonts?.ready;
      } catch {
        /* system fonts are an acceptable fallback */
      }
      if (!this._open) cancelled = true;
      if (!cancelled) {
        stream = this.exportCanvas.captureStream(VIDEO_FPS);
        const recorder = new MediaRecorder(stream, {
          mimeType: format.mime,
          videoBitsPerSecond: 8_000_000,
        });
        mime = recorder.mimeType || format.mime;
        const stopped = new Promise((resolve) => {
          recorder.addEventListener('stop', resolve, { once: true });
        });
        recorder.addEventListener('dataavailable', (event) => {
          if (event.data?.size) chunks.push(event.data);
        });
        rec = { recorder, startedAt: performance.now(), cancelled: false };
        this._recording = rec;
        recorder.start(250);
        await new Promise((resolve) => setTimeout(resolve, VIDEO_MS));
        if (!rec.cancelled && recorder.state !== 'inactive') recorder.stop();
        await stopped;
        cancelled = rec.cancelled;
      }
    } catch (error) {
      console.error(error);
      cancelled = true;
    } finally {
      this._recording = null;
      if (stream) for (const track of stream.getTracks()) track.stop();
    }

    this.videoBtn.classList.remove('is-recording');
    this.videoProgress.style.transform = 'scaleX(0)';
    this.portrait.setSize(PREVIEW_W, PREVIEW_H);
    if (this._open) this.onScale?.(PREVIEW_H);
    this._setBusy(false);
    this._resetVideoLabel();

    if (cancelled || !this._open) return;
    if (!chunks.length) {
      this._showResult(this.videoTitle, '录制短片', 'error');
      return;
    }

    const blob = new Blob(chunks, { type: mime });
    const ext = mime.includes('mp4') ? 'mp4' : format.ext;

    if (this.preferShare) {
      // A share sheet needs a fresh user gesture, and recording outlives it,
      // so the clip waits behind one more tap.
      this._pendingVideo = { blob, ext, meta: this.meta, greeting: this.greeting };
      this.videoTitle.textContent = '分享短片';
      this.videoHint.textContent = '已生成 · 点击调起分享';
      return;
    }

    await this._deliverVideoBlob(blob, ext, this.meta, this.greeting);
  }

  async _deliverPendingVideo() {
    const pending = this._pendingVideo;
    if (!pending || this._busy) return;
    this._clearPendingVideo();
    this._setBusy(true);
    await this._deliverVideoBlob(pending.blob, pending.ext, pending.meta, pending.greeting);
    if (this._open) this._setBusy(false);
  }

  async _deliverVideoBlob(blob, ext, meta, greeting) {
    let result = 'error';
    try {
      result = await deliverBlob(blob, {
        filename: `${cardFileBase(meta)}.${ext}`,
        title: `${meta.name} · Christmas Tree`,
        text: this._shareText(meta, greeting),
        preferShare: this.preferShare,
      });
    } catch (error) {
      console.error(error);
    }
    if (this._open) this._showResult(this.videoTitle, '录制短片', result);
  }

  _clearPendingVideo() {
    if (!this._pendingVideo) return;
    this._pendingVideo = null;
    this._resetVideoLabel();
  }

  _cancelRecording() {
    const rec = this._recording;
    if (!rec) return;
    rec.cancelled = true;
    if (rec.recorder.state !== 'inactive') {
      try {
        rec.recorder.stop();
      } catch {
        /* already stopped */
      }
    }
  }
}
