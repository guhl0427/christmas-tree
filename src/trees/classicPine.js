import {
  add,
  addAura,
  addSphereCluster,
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

export function buildClassicPine(count) {
  const raw = createRaw();
  const greens = palette('#0b3b27', '#156a41', '#2d9a58', '#63c97f', '#b3f0bd');
  const golds = palette('#ffc45e', '#ffe2a1', '#fff4d6');
  const ornaments = palette('#ff3d4e', '#ff6a6f', '#ffc861', '#fff0d2', '#ff9f43');
  const frost = palette('#dfeeff', '#a9c8e8', '#ffffff');
  const TIERS = 18;

  // dense needle foliage hugging a soft cone
  const foliageN = Math.round(count * 0.6);
  for (let i = 0; i < foliageN; i++) {
    const t = 1 - Math.pow(Math.random(), 0.74);
    const tier = Math.min(TIERS - 1, Math.floor(t * TIERS));
    const tt = (tier + rand(0.2, 0.95)) / TIERS;
    const envelope = TREE_RADIUS * Math.pow(1 - tt, 0.97);
    const angle = rand(0, TAU);
    const radial = envelope * Math.pow(Math.random(), 0.5) * rand(0.86, 1.08);
    const tip = radial / Math.max(envelope, 0.001);
    const y =
      TREE_BASE +
      tt * TREE_HEIGHT +
      rand(-0.11, 0.12) -
      tip * 0.14;

    let idx = 0;
    if (tip > 0.3) idx = 1;
    if (tip > 0.55) idx = 2;
    if (tip > 0.78) idx = 3;
    if (Math.random() < 0.12) idx = Math.min(4, idx + 1);
    let color = greens[idx];
    if (Math.random() < 0.022) color = golds[1];

    add(raw, Math.cos(angle) * radial, y, Math.sin(angle) * radial, color, rand(1.1, 2.5), rand(0.6, 0.95));
  }

  // soft green body light between the branches
  const bodyN = Math.round(count * 0.07);
  for (let i = 0; i < bodyN; i++) {
    const t = Math.pow(Math.random(), 0.85);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * (1 - t) * 0.75 * Math.pow(Math.random(), 0.6);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT,
      Math.sin(angle) * radius,
      shade(pick([greens[1], greens[2]]), rand(0.5, 0.9)),
      rand(0.7, 1.6),
      rand(0.08, 0.22)
    );
  }

  // luminous branch tips
  const tipN = Math.round(count * 0.04);
  for (let i = 0; i < tipN; i++) {
    const t = 1 - Math.pow(Math.random(), 0.8);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.97) * rand(0.94, 1.06);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT - 0.13,
      Math.sin(angle) * radius,
      pick([greens[4], greens[3], golds[1]]),
      rand(0.8, 1.8),
      rand(0.4, 0.8)
    );
  }

  // gold garland spiralling down the tree
  const garlandN = Math.round(count * 0.07);
  const turns = 5.4;
  for (let i = 0; i < garlandN; i++) {
    const t = Math.random();
    const angle = t * turns * TAU + 0.25;
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.97) * 1.02 + 0.035;
    const bead = Math.random() < 0.06;
    add(
      raw,
      Math.cos(angle) * radius + rand(-0.03, 0.03),
      TREE_BASE + t * TREE_HEIGHT + rand(-0.05, 0.05),
      Math.sin(angle) * radius + rand(-0.03, 0.03),
      bead ? golds[2] : golds[1],
      bead ? rand(2.6, 3.8) : rand(1.2, 2.4),
      rand(0.55, 0.95)
    );
  }

  // glass baubles nested in the branches
  const ballCount = 24;
  const ballN = Math.round(count * 0.07);
  for (let b = 0; b < ballCount; b++) {
    const t = rand(0.12, 0.84);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.97) * rand(0.84, 1.0);
    const baseColor = pick(ornaments);
    const n = Math.max(14, Math.round(ballN / ballCount));
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = TREE_BASE + t * TREE_HEIGHT;

    for (let i = 0; i < n; i++) {
      const highlight = i < n * 0.16;
      addSphereCluster(
        raw,
        cx + (highlight ? rand(-0.02, 0.02) : 0),
        cy + (highlight ? rand(-0.02, 0.02) : 0),
        cz + (highlight ? rand(-0.02, 0.02) : 0),
        highlight ? 0.028 : rand(0.06, 0.09),
        highlight ? 1 : 1,
        highlight ? [golds[2], frost[2]] : [baseColor, shade(baseColor, 0.62), shade(baseColor, 1.35)],
        highlight ? [2.4, 3.4] : [2.0, 3.4],
        highlight ? [0.85, 1] : [0.7, 1]
      );
    }
  }

  // warm fairy lights scattered on the branch surface
  const lightsN = Math.round(count * 0.05);
  for (let i = 0; i < lightsN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.97) * rand(0.75, 1.03);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.06, 0.06),
      Math.sin(angle) * radius,
      pick(golds),
      rand(0.7, 1.7),
      rand(0.3, 0.7)
    );
  }

  // frost caught on the outer needles
  const frostN = Math.round(count * 0.05);
  for (let i = 0; i < frostN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 0.97) * rand(0.9, 1.07);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.15, 0.15),
      Math.sin(angle) * radius,
      pick(frost),
      rand(0.4, 1.0),
      rand(0.08, 0.28)
    );
  }

  addAura(raw, Math.round(count * 0.04), {
    colors: palette('#ffcf7d', '#9fd6aa', '#fff2ce'),
    size: [0.35, 1.1],
    alpha: [0.03, 0.12],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    colors: palette('#ffcf7a', '#fff7e2', '#ffffff'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}