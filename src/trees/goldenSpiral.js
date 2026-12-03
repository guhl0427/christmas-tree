import {
  add,
  addAura,
  addStar,
  finalize,
  createRaw,
  mixRGB,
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

export function buildGoldenSpiral(count) {
  const raw = createRaw();
  const stops = palette('#ff8a1c', '#ffbe52', '#fff0c4');
  const glint = palette('#fff6e2', '#ffffff', '#ffcf7d');
  const softGold = palette('#ffb85a', '#ffd995', '#fff3d6');

  const strands = 3;
  const turns = 6.9;
  const strandN = Math.round(count * 0.57);

  const coilColor = (t, roll) => {
    if (roll > 0.965) return glint[1];
    const base =
      t < 0.5 ? mixRGB(stops[0], stops[1], t * 2) : mixRGB(stops[1], stops[2], (t - 0.5) * 2);
    return shade(base, rand(0.8, 1.12));
  };

  for (let i = 0; i < strandN; i++) {
    const t = Math.pow(Math.random(), 0.94);
    const strand = i % strands;
    const angle = t * turns * TAU + (strand / strands) * TAU + rand(-0.026, 0.026);
    const radius = TREE_RADIUS * 0.98 * Math.pow(1 - t, 1.03) + 0.035;
    const r = radius + rand(-0.038, 0.038);
    const roll = Math.random();
    const size = roll > 0.97 ? rand(2.8, 4.0) : rand(1.25, 2.35);

    add(
      raw,
      Math.cos(angle) * r,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.022, 0.022),
      Math.sin(angle) * r,
      coilColor(t, roll),
      size,
      rand(0.6, 0.95),
    );
  }

  // bright specks travelling along the coil
  const glintN = Math.round(count * 0.08);
  for (let i = 0; i < glintN; i++) {
    const t = Math.random();
    const strand = i % strands;
    const angle = t * turns * TAU + (strand / strands) * TAU + rand(-0.02, 0.02);
    const radius = TREE_RADIUS * 0.98 * Math.pow(1 - t, 1.03) + 0.035 + rand(-0.06, 0.06);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.05, 0.05),
      Math.sin(angle) * radius,
      pick(glint),
      rand(1.8, 3.4),
      rand(0.55, 0.9),
    );
  }

  // airy gold dust drifting outside the coil
  const haloN = Math.round(count * 0.09);
  for (let i = 0; i < haloN; i++) {
    const t = Math.random();
    const angle = t * 3.4 * TAU + rand(0, TAU);
    const radius = TREE_RADIUS * (1 - t * 0.7) * rand(1.1, 1.5);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.25, 0.25),
      Math.sin(angle) * radius,
      shade(pick(softGold), rand(0.4, 0.85)),
      rand(0.4, 1.0),
      rand(0.05, 0.16),
    );
  }

  // faint inner warmth to keep depth without hiding the wireframe
  const coreN = Math.round(count * 0.05);
  for (let i = 0; i < coreN; i++) {
    const t = Math.pow(Math.random(), 0.85);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * (1 - t) * 0.82 * Math.pow(Math.random(), 0.55);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT,
      Math.sin(angle) * radius,
      shade(softGold[0], rand(0.35, 0.6)),
      rand(0.4, 1.0),
      rand(0.03, 0.1),
    );
  }

  // loose embers in the air around the tree
  const emberN = Math.round(count * 0.09);
  for (let i = 0; i < emberN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * rand(0.95, 1.7) * (1 - t * 0.45);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE - 0.3 + t * (TREE_HEIGHT + 0.9),
      Math.sin(angle) * radius,
      shade(pick(softGold), rand(0.4, 1)),
      rand(0.35, 1.0),
      rand(0.04, 0.2),
    );
  }

  addAura(raw, Math.round(count * 0.06), {
    colors: palette('#ffc36a', '#ffedc6', '#86a9ff'),
    size: [0.35, 1.0],
    alpha: [0.03, 0.12],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    colors: palette('#ffc86e', '#fff4da', '#ffffff'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}
