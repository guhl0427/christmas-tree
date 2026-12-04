import * as THREE from 'three';
import { gsap } from 'gsap';

const STYLE_DURATION = [2.6, 2.15, 2.05, 2.8, 2.6, 2.7, 2.8];
const STYLE_EASE = [
  'power2.inOut',
  'power3.inOut',
  'power3.inOut',
  'sine.inOut',
  'sine.inOut',
  'power2.inOut',
  'sine.inOut',
];

// Hand-offs whose rhythm belongs to the pair rather than to either tree alone.
// `spread` widens the stagger so the motion fills the whole timeline instead of
// finishing around two thirds of the way through.
const PAIR_TUNING = {
  '6>0': { duration: 3.0, ease: 'power2.inOut' },
  // the shell spreads the stardust thin, so it keeps more of its light
  '0>1': { duration: 2.7, ease: 'sine.inOut', dip: 0.84 },
  '1>2': { duration: 2.3, ease: 'power3.inOut' },
  '6>5': { duration: 3.4, ease: 'sine.inOut', spread: 0.85 },
  '3>2': { duration: 3.2, ease: 'sine.inOut', spread: 0.85 },
  '2>1': { duration: 3.0, ease: 'sine.inOut', spread: 0.85 },
};

// The intro cloud has no tree of its own, so it always leaves through the
// thread field and arrives through the target tree's own field.
const INTRO_EXIT_STYLE = 6;

const scratchColor = new THREE.Color();
function linearAccent(hex) {
  scratchColor.set(hex).convertSRGBToLinear();
  return [scratchColor.r, scratchColor.g, scratchColor.b];
}

export class MorphController {
  constructor({ particleSystem, trees, metas, reducedMotion = false, ensureTree = null }) {
    this.ps = particleSystem;
    this.trees = trees;
    this.metas = metas;
    this.ensureTree = ensureTree;
    this.index = 0;
    this.reduced = reducedMotion;
    this.active = null;
    this.morphing = false;
    this.onSettled = null;
    this.ps.setMotionScale(reducedMotion ? 0.35 : 1);
  }

  intro(cloud, index = 0) {
    const meta = this.metas[index];
    this.ps.prepareIntro(cloud, this.trees[index], meta.style);
    this.ps.setTransition({
      exitStyle: INTRO_EXIT_STYLE,
      enterStyle: meta.style,
      idleStyle: meta.style,
      tintA: linearAccent(meta.accent),
      tintB: linearAccent(meta.accent),
    });
    this.index = index;
    this.morphing = true;

    const duration = this.reduced ? 1.8 : 3.6;
    const glow = this.ps.starGlow;
    const brightness = this.ps.shared.uBrightness;
    const idleMix = this.ps.shared.uIdleMix;
    brightness.value = 0.72;

    this.active = gsap.timeline({
      onComplete: () => {
        this.morphing = false;
        this.onSettled?.(this.index);
      },
    });

    this.active.to(this.ps.shared.uProgress, { value: 1, duration, ease: 'power2.inOut' }, 0);
    this.active.to(
      glow,
      { value: 1, duration: duration * 0.28, ease: 'power2.out' },
      duration * 0.68,
    );
    this.active.to(
      brightness,
      { value: 1, duration: duration * 0.5, ease: 'power2.inOut' },
      duration * 0.45,
    );
    this.active.to(
      idleMix,
      { value: 1, duration: duration * 0.3, ease: 'sine.inOut' },
      duration * 0.64,
    );
  }

  goTo(nextIndex) {
    const len = this.trees.length;
    const target = ((nextIndex % len) + len) % len;
    if (target === this.index) return false;
    const targetTree = this.ensureTree ? this.ensureTree(target) : this.trees[target];
    if (!targetTree) return false;

    const fromMeta = this.metas[this.index];
    const toMeta = this.metas[target];
    const pair = PAIR_TUNING[`${fromMeta.style}>${toMeta.style}`];
    this.index = target;
    this.active?.kill();
    this.active = null;

    // freeze the current look under the old style before swapping uniforms
    this.ps.beginMorph(targetTree, toMeta.style, pair?.spread);
    this.ps.setTransition({
      exitStyle: fromMeta.style,
      enterStyle: toMeta.style,
      idleStyle: toMeta.style,
      tintA: linearAccent(fromMeta.accent),
      tintB: linearAccent(toMeta.accent),
    });

    const glow = this.ps.starGlow;
    const brightness = this.ps.shared.uBrightness;
    const idleMix = this.ps.shared.uIdleMix;
    gsap.killTweensOf([glow, brightness, idleMix]);
    idleMix.value = 0;
    this.morphing = true;

    const duration = this.reduced
      ? 1.15
      : (pair?.duration ?? (STYLE_DURATION[fromMeta.style] + STYLE_DURATION[toMeta.style]) * 0.5);
    const ease = this.reduced ? 'power2.inOut' : (pair?.ease ?? STYLE_EASE[toMeta.style]);

    this.active = gsap.timeline({
      onComplete: () => {
        this.morphing = false;
        gsap.to(idleMix, { value: 1, duration: this.reduced ? 0.3 : 0.9, ease: 'sine.inOut' });
        this.onSettled?.(this.index);
      },
    });

    this.active.to(this.ps.shared.uProgress, { value: 1, duration, ease }, 0);
    this.active.to(glow, { value: 0.06, duration: duration * 0.26, ease: 'power2.in' }, 0);
    this.active.to(
      glow,
      { value: 1, duration: duration * 0.34, ease: 'power2.out' },
      duration * 0.66,
    );
    this.active.to(
      brightness,
      { value: pair?.dip ?? 0.66, duration: duration * 0.32, ease: 'power2.in' },
      0,
    );
    this.active.to(
      brightness,
      { value: 1, duration: duration * 0.38, ease: 'power2.out' },
      duration * 0.6,
    );

    return true;
  }

  next() {
    return this.goTo(this.index + 1);
  }

  prev() {
    return this.goTo(this.index - 1);
  }

  destroy() {
    this.active?.kill();
    this.active = null;
    this.onSettled = null;
  }
}
