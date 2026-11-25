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
  TREE_TOP,
  STAR_COUNT,
} from './helpers.js';

export function buildStarlightCascade(count) {
  const raw = createRaw();
  const silver = palette('#e8f2ff', '#fdfeff', '#c3dcff', '#96baff');
  const warm = palette('#ffe7b8', '#ffd18c', '#fff8e8');
  const STRANDS = 58;
  const strandN = Math.round(count * 0.66);
  const lengths = [];
  for (let s = 0; s < STRANDS; s++) {
    lengths.push(rand(3.7, 4.8));
  }

  for (let i = 0; i < strandN; i++) {
    const strand = i % STRANDS;
    let t = Math.pow(Math.random(), 0.92);
    if (t < 0.04) t = rand(0.04, 0.3);
    const length = lengths[strand];
    const goldStrand = strand % 5 === 0;
    const angle = (strand / STRANDS) * TAU + 0.045 * Math.sin(t * 5 + strand) + rand(-0.022, 0.022);
    const radius = 0.28 + Math.pow(t, 0.78) * 1.38 + rand(-0.03, 0.03);
    const y = TREE_TOP - 0.14 - t * length;

    let color = goldStrand ? pick(warm) : pick(silver);
    if (t > 0.68 && !goldStrand && Math.random() < 0.3) color = pick(warm);
    const bead = Math.random() < 0.032;

    add(
      raw,
      Math.cos(angle) * radius,
      y + rand(-0.018, 0.018),
      Math.sin(angle) * radius,
      bead ? pick(warm) : color,
      bead ? rand(2.2, 3.2) : rand(1.1, 2.2),
      bead ? rand(0.75, 1) : rand(0.5, 0.9)
    );
  }

  // small crown where every strand is suspended
  const crownN = Math.round(count * 0.04);
  for (let i = 0; i < crownN; i++) {
    const angle = rand(0, TAU);
    const radius = 0.3 + rand(-0.03, 0.03);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_TOP - 0.16 + rand(-0.05, 0.05),
      Math.sin(angle) * radius,
      Math.random() < 0.55 ? pick(warm) : pick(silver),
      rand(0.9, 2.2),
      rand(0.35, 0.7)
    );
  }

  // inner vertical light rays
  const rayN = Math.round(count * 0.06);
  for (let ray = 0; ray < 12; ray++) {
    const angle = rand(0, TAU);
    const radius = rand(0.2, 0.95);
    const top = TREE_TOP - rand(0.3, 1.0);
    const length = rand(1.6, 3.4);
    const n = Math.round(rayN / 12);
    for (let i = 0; i < n; i++) {
      const t = Math.random();
      add(
        raw,
        Math.cos(angle) * radius + rand(-0.01, 0.01),
        top - t * length,
        Math.sin(angle) * radius + rand(-0.01, 0.01),
        pick(warm),
        rand(0.6, 1.4),
        rand(0.2, 0.55)
      );
    }
  }

  // faint star dust inside the cascade
  const dustN = Math.round(count * 0.06);
  for (let i = 0; i < dustN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = rand(0.2, 1.55) * (1 - t * 0.1);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_TOP - 0.2 - t * 4.35,
      Math.sin(angle) * radius,
      shade(pick(silver), rand(0.25, 0.65)),
      rand(0.35, 1.0),
      rand(0.03, 0.14)
    );
  }

  // large glints that catch the light as the tree turns
  const glintN = Math.round(count * 0.05);
  for (let i = 0; i < glintN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = 0.32 + Math.pow(t, 0.78) * 1.32;
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_TOP - 0.14 - t * rand(3.6, 4.6),
      Math.sin(angle) * radius,
      pick([warm[1], silver[1], silver[0]]),
      rand(2.2, 3.6),
      rand(0.5, 0.9)
    );
  }

  addAura(raw, Math.round(count * 0.05), {
    colors: palette('#dfeaff', '#ffe3b2', '#9fc0ff'),
    size: [0.35, 1.1],
    alpha: [0.03, 0.14],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    colors: palette('#eaf2ff', '#ffffff', '#fff4d6'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}