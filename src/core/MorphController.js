import { gsap } from 'gsap';

export class MorphController {
  constructor({ particleSystem, trees, reducedMotion = false }) {
    this.ps = particleSystem;
    this.trees = trees;
    this.index = 0;
    this.reduced = reducedMotion;
    this.active = null;
    this.morphing = false;
    this.onSettled = null;
  }

  intro(cloud) {
    this.ps.prepareIntro(cloud, this.trees[0]);
    this.index = 0;
    this.morphing = true;

    const duration = this.reduced ? 1.8 : 3.6;
    const glow = this.ps.starGlow;
    const brightness = this.ps.shared.uBrightness;
    brightness.value = 0.72;

    this.active = gsap.timeline({
      onComplete: () => {
        this.morphing = false;
        this.onSettled?.(this.index);
      },
    });

    this.active.to(this.ps.shared.uProgress, { value: 1, duration, ease: 'power2.inOut' }, 0);
    this.active.to(glow, { value: 1, duration: duration * 0.28, ease: 'power2.out' }, duration * 0.68);
    this.active.to(brightness, { value: 1, duration: duration * 0.5, ease: 'power2.inOut' }, duration * 0.45);
  }

  goTo(nextIndex) {
    const len = this.trees.length;
    const target = ((nextIndex % len) + len) % len;
    if (target === this.index) return false;

    this.index = target;
    this.active?.kill();
    this.active = null;

    this.ps.beginMorph(this.trees[target]);
    gsap.killTweensOf(this.ps.starGlow);
    this.morphing = true;

    const duration = this.reduced ? 1.1 : 1.9;
    const glow = this.ps.starGlow;
    const brightness = this.ps.shared.uBrightness;

    this.active = gsap.timeline({
      onComplete: () => {
        this.morphing = false;
        this.onSettled?.(this.index);
      },
    });

    this.active.to(this.ps.shared.uProgress, { value: 1, duration, ease: 'power3.inOut' }, 0);
    this.active.to(glow, { value: 0.06, duration: duration * 0.26, ease: 'power2.in' }, 0);
    this.active.to(glow, { value: 1, duration: duration * 0.34, ease: 'power2.out' }, duration * 0.66);
    this.active.to(brightness, { value: 0.66, duration: duration * 0.32, ease: 'power2.in' }, 0);
    this.active.to(brightness, { value: 1, duration: duration * 0.38, ease: 'power2.out' }, duration * 0.6);

    return true;
  }

  next() {
    return this.goTo(this.index + 1);
  }

  prev() {
    return this.goTo(this.index - 1);
  }
}