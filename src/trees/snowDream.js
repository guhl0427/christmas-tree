import {
  add,
  addAura,
  addStar,
  createRaw,
  finalize,
  palette,
  pick,
  rand,
  shade,
  TAU,
  TREE_BASE,
  TREE_HEIGHT,
  TREE_TOP,
  TREE_RADIUS,
  STAR_COUNT,
} from './helpers.js';

export function buildSnowDream(count) {
  const raw = createRaw();
  const snow = palette('#f8fbff', '#e6f0ff', '#cddfff', '#ffffff', '#b7cdf5');
  const fir = palette('#0f3a2e', '#174c39', '#245c43');
  const reds = palette('#ff3d52', '#d92740', '#ff6b74', '#a81d34');
  const warm = palette('#ffd9a0', '#ffeac6', '#ffc97d');
  const berryGlow = palette('#fff4dc', '#ffffff');
  const TIERS = 14;
  const PER_TIER = 10;
  const clumpCount = TIERS * PER_TIER;
  const clumpBudget = Math.max(16, Math.round((count * 0.6) / clumpCount));

  // soft snow mounds resting on invisible branches
  for (let tier = 0; tier < TIERS; tier++) {
    for (let k = 0; k < PER_TIER; k++) {
      const tt = (tier + rand(0.15, 0.85)) / TIERS;
      const envelope = TREE_RADIUS * Math.pow(1 - tt, 0.96);
      const angle = (k / PER_TIER) * TAU + tier * 0.33 + rand(-0.1, 0.1);
      const radius = envelope * rand(0.78, 1.08);
      const cx = Math.cos(angle) * radius;
      const cz = Math.sin(angle) * radius;
      const cy = TREE_BASE + tt * TREE_HEIGHT + rand(-0.02, 0.07);

      for (let i = 0; i < clumpBudget; i++) {
        const soft = i < clumpBudget * 0.4;
        const a = rand(0, TAU);
        const d = Math.pow(Math.random(), 0.5) * (soft ? 0.24 : 0.14);
        const x = cx + Math.cos(a) * d;
        const z = cz + Math.sin(a) * d;
        const y = cy + rand(0.0, soft ? 0.16 : 0.11);
        const color = Math.random() < 0.75 ? pick([snow[0], snow[1], snow[3]]) : pick(snow);
        add(
          raw,
          x,
          y,
          z,
          color,
          soft ? rand(1.8, 3.4) : rand(0.9, 2.1),
          soft ? rand(0.18, 0.36) : rand(0.5, 0.9),
        );
      }
    }
  }

  // hints of dark fir beneath the snow
  const firN = Math.round(count * 0.05);
  for (let i = 0; i < firN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.96) * Math.pow(Math.random(), 0.5);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.15, 0.05),
      Math.sin(angle) * radius,
      shade(pick(fir), rand(0.5, 1)),
      rand(0.8, 1.8),
      rand(0.1, 0.25),
    );
  }

  // glowing red berries tucked into the snow
  const berryClusters = 22;
  const berryN = Math.round(count * 0.06);
  for (let b = 0; b < berryClusters; b++) {
    const t = rand(0.1, 0.78);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.96) * rand(0.82, 0.99);
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = TREE_BASE + t * TREE_HEIGHT;
    const n = Math.max(16, Math.round(berryN / berryClusters));

    for (let i = 0; i < n; i++) {
      const glowPoint = i < n * 0.22;
      const a = rand(0, TAU);
      const bt = Math.asin(rand(-1, 1));
      const r = glowPoint ? rand(0.02, 0.035) : rand(0.05, 0.085);
      add(
        raw,
        cx + Math.cos(bt) * Math.cos(a) * r,
        cy + Math.sin(bt) * r,
        cz + Math.cos(bt) * Math.sin(a) * r,
        glowPoint ? pick(berryGlow) : pick([reds[0], reds[1], reds[2], shade(reds[3], 1.2)]),
        glowPoint ? rand(2.6, 3.8) : rand(2.0, 3.2),
        glowPoint ? rand(0.7, 1) : rand(0.55, 0.95),
      );
    }
  }

  // warm candle-like lights radiating through the snow
  const lightsN = Math.round(count * 0.05);
  for (let i = 0; i < lightsN; i++) {
    const t = rand(0.05, 0.78);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.96) * rand(0.75, 1.0);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT,
      Math.sin(angle) * radius,
      pick(warm),
      rand(0.8, 1.8),
      rand(0.25, 0.55),
    );
  }

  // fresh powder circling the base
  const baseN = Math.round(count * 0.05);
  for (let i = 0; i < baseN; i++) {
    const a = rand(0, TAU);
    const r = Math.sqrt(Math.random()) * 2.3;
    add(
      raw,
      Math.cos(a) * r,
      TREE_BASE + rand(0, 0.04),
      Math.sin(a) * r,
      pick(snow),
      rand(1.0, 2.6),
      rand(0.06, 0.22),
    );
  }

  // drifting snow dust
  const dustN = Math.round(count * 0.07);
  for (let i = 0; i < dustN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * rand(0.9, 1.5) * (1 - t * 0.35);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE - 0.25 + t * (TREE_HEIGHT + 0.9),
      Math.sin(angle) * radius,
      shade(pick(snow), rand(0.4, 0.9)),
      rand(0.35, 1.1),
      rand(0.04, 0.18),
    );
  }

  addAura(raw, Math.round(count * 0.05), {
    colors: palette('#ffe3bd', '#e6f1ff', '#ffc9c4'),
    size: [0.35, 1.1],
    alpha: [0.03, 0.14],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    radius: 0.32,
    colors: palette('#ffe0a6', '#fff7e8', '#ffffff'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}
