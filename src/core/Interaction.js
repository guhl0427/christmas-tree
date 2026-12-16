import * as THREE from 'three';

const ROTATE_SPEED = 0.0056;
const IDLE_SPEED = 0.055;

export class Interaction {
  constructor({
    dom,
    treeGroup,
    camera,
    particleSystem,
    onPrev,
    onNext,
    onRipple,
    onToggleSound,
    reducedMotion = false,
  }) {
    this.dom = dom;
    this.treeGroup = treeGroup;
    this.camera = camera;
    this.ps = particleSystem;
    this.onPrev = onPrev;
    this.onNext = onNext;
    this.onRipple = onRipple;
    this.onToggleSound = onToggleSound;
    this.idleSpeed = reducedMotion ? 0.012 : IDLE_SPEED;

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.plane = new THREE.Plane();
    this.planePoint = new THREE.Vector3(0, 0.32, 0);
    this.camDir = new THREE.Vector3();
    this.hit = new THREE.Vector3();
    this.local = new THREE.Vector3();
    this.rect = null;

    this.dragging = false;
    this.hovering = false;
    this.pointerId = null;
    this.lastX = 0;
    this.lastY = 0;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.lastMoveTime = 0;
    this.velocity = 0;
    this.downX = 0;
    this.downY = 0;
    this.downTime = 0;
    this.moved = 0;
    this.lastTapTime = 0;
    this.lastTapX = 0;
    this.lastTapY = 0;

    this._bind();
    this.invalidate();
  }

  // Cached on construction and refreshed by the scene on resize; the canvas is
  // fixed and full-screen, so per-event getBoundingClientRect would only ever
  // force redundant layout reads.
  invalidate() {
    const r = this.dom.getBoundingClientRect();
    this.rect = { left: r.left, top: r.top, width: r.width, height: r.height };
    this.camera.getWorldDirection(this.camDir);
    this.plane.setFromNormalAndCoplanarPoint(this.camDir, this.planePoint);
  }

  _bind() {
    this._onPointerDown = (e) => this.pointerDown(e);
    this._onPointerMove = (e) => this.pointerMove(e);
    this._onPointerUp = (e) => this.pointerUp(e);
    this._onPointerLeave = () => this.pointerLeave();
    this._onDoubleClick = (e) => {
      const local = this.computeLocal(e.clientX, e.clientY);
      if (!local) return;
      this.ps.ripple(local);
      this.onRipple?.(local, (e.clientX - this.rect.left) / this.rect.width);
    };
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.onPrev();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.onNext();
      } else if (e.key === 'm' || e.key === 'M') {
        this.onToggleSound?.();
      }
    };

    this.dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.dom.addEventListener('pointerleave', this._onPointerLeave);
    this.dom.addEventListener('dblclick', this._onDoubleClick);
    window.addEventListener('keydown', this._onKeyDown);
  }

  pointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.invalidate();
    this.dragging = true;
    this.pointerId = e.pointerId;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastMoveTime = performance.now();
    this.velocity = 0;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.downTime = performance.now();
    this.moved = 0;
    this.dom.classList.add('is-dragging');
    try {
      this.dom.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    this.ps.setHoverTarget(0);
  }

  pointerMove(e) {
    if (this.dragging && e.pointerId === this.pointerId) {
      const now = performance.now();
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.moved += Math.abs(dx) + Math.abs(dy);
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      const step = dx * ROTATE_SPEED;
      this.treeGroup.rotation.y += step;
      const dt = Math.max(8, now - this.lastMoveTime);
      this.velocity = THREE.MathUtils.clamp(step / (dt / 1000), -3.2, 3.2);
      this.lastMoveTime = now;
      return;
    }

    this.hovering = e.pointerType !== 'touch' && e.target === this.dom;
    if (!this.hovering) return;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  }

  pointerUp(e) {
    if (!this.dragging || e.pointerId !== this.pointerId) return;
    this.dragging = false;
    this.pointerId = null;
    this.dom.classList.remove('is-dragging');
    if (e.pointerType !== 'mouse') {
      this.ps.setHoverTarget(0);
      const now = performance.now();
      const tap = now - this.downTime < 280 && this.moved < 10;
      if (tap) {
        if (
          now - this.lastTapTime < 360 &&
          Math.hypot(e.clientX - this.lastTapX, e.clientY - this.lastTapY) < 46
        ) {
          const local = this.computeLocal(e.clientX, e.clientY);
          if (local) {
            this.ps.ripple(local);
            this.onRipple?.(local, (e.clientX - this.rect.left) / this.rect.width);
          }
          this.lastTapTime = 0;
        } else {
          this.lastTapTime = now;
          this.lastTapX = e.clientX;
          this.lastTapY = e.clientY;
        }
      }
    } else if (performance.now() - this.lastMoveTime > 110) {
      this.velocity = 0;
    }
  }

  pointerLeave() {
    this.hovering = false;
    this.ps.setHoverTarget(0);
  }

  computeLocal(clientX, clientY) {
    const rect = this.rect;
    this.ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.plane, this.hit);
    if (!hit) return null;
    this.treeGroup.updateWorldMatrix(true, false);
    this.local.copy(hit);
    this.treeGroup.worldToLocal(this.local);
    return this.local;
  }

  update(dt) {
    if (!this.dragging) {
      this.treeGroup.rotation.y += this.velocity * dt;
      this.velocity *= Math.exp(-dt * 2.6);
      if (Math.abs(this.velocity) < 0.005) this.velocity = 0;
      this.treeGroup.rotation.y += (this.hovering ? this.idleSpeed * 0.5 : this.idleSpeed) * dt;
    }

    if (this.hovering && !this.dragging) {
      const local = this.computeLocal(this.lastMouseX, this.lastMouseY);
      if (local) {
        this.ps.setHoverPoint(local);
        this.ps.setHoverTarget(1);
      }
    }
  }
}
