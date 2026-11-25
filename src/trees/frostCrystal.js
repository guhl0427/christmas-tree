import {
  add,
  addAura,
  addStar,
  addSphereCluster,
  createRaw,
  finalize,
  palette,
  pick,
  rand,
  sampleSegment,
  shade,
  TAU,
  TREE_BASE,
  TREE_HEIGHT,
  TREE_TOP,
  TREE_RADIUS,
  STAR_COUNT,
} from './helpers.js';

export function buildFrostCrystal(count) {
  const raw = createRaw();
  const ice = palette('#5fb8ff', '#8fd6ff', '#cfeeff', '#ffffff', '#6f86ff');
  const scale = count / 26000;
  const RIDGES = 6;

  // six faceted ice ridges
  const ridgeN = Math.round(count * 0.18);
  for (let i = 0; i < ridgeN; i++) {
    const t = Math.random();
    const ridge = i % RIDGES;
    const angle = (ridge / RIDGES) * TAU + 0.035 * Math.sin(t * 9 + ridge);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.02) * 0.99 + 0.025;
    const spread = rand(-0.035, 0.035);
    const x = Math.cos(angle) * (radius + spread);
    const z = Math.sin(angle) * (radius + spread);
    const y = TREE_BASE + t * TREE_HEIGHT + rand(-0.03, 0.03);
    const nearTip = t > 0.82;
    add(raw, x, y, z, nearTip ? ice[3] : pick([ice[0], ice[1], ice[2]]), nearTip ? rand(1.5, 2.8) : rand(0.9, 2.0), rand(0.5, 0.9));
  }

  // frosted facets glowing inside the ice frame
  const fillN = Math.round(count * 0.3);
  for (let i = 0; i < fillN; i++) {
    const t = Math.pow(Math.random(), 0.9);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * (1 - t) * 0.92 * (0.2 + Math.pow(Math.random(), 0.5) * 0.8);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.12, 0.12),
      Math.sin(angle) * radius,
      shade(pick(ice), rand(0.3, 0.75)),
      rand(0.7, 1.6),
      rand(0.14, 0.38)
    );
  }

  // dense frozen shell hugging the cone
  const shellN = Math.round(count * 0.2);
  for (let i = 0; i < shellN; i++) {
    const t = 1 - Math.pow(Math.random(), 0.92);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.02) * rand(0.84, 1.02);
    const brim = Math.random() < 0.08;
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT + rand(-0.07, 0.07),
      Math.sin(angle) * radius,
      pick([ice[1], ice[2], ice[3], ice[0]]),
      brim ? rand(2.0, 3.2) : rand(0.9, 2.1),
      brim ? rand(0.6, 0.95) : rand(0.2, 0.46)
    );
  }

  // icicles hanging from invisible branch tips
  const icicleCount = 24;
  const icicleBudget = Math.max(4, Math.round((count * 0.03) / icicleCount));
  for (let s = 0; s < icicleCount; s++) {
    const t = rand(0.08, 0.82);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.02) * rand(0.88, 1.0);
    const top = TREE_BASE + t * TREE_HEIGHT;
    const length = rand(0.08, 0.3) * (1 - t * 0.4);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    for (let i = 0; i < icicleBudget; i++) {
      const drop = Math.pow(Math.random(), 0.8) * length;
      add(
        raw,
        x + rand(-0.015, 0.015),
        top - drop,
        z + rand(-0.015, 0.015),
        pick([ice[2], ice[3]]),
        rand(0.7, 1.5),
        rand(0.45, 0.9)
      );
    }
  }

  // frozen halo around the base
  const baseN = Math.round(count * 0.02);
  for (let i = 0; i < baseN; i++) {
    const a = rand(0, TAU);
    const r = Math.sqrt(Math.random()) * 2.2;
    add(
      raw,
      Math.cos(a) * r,
      TREE_BASE + rand(0, 0.05),
      Math.sin(a) * r,
      pick(ice),
      rand(0.9, 2.4),
      rand(0.1, 0.3)
    );
  }

  // thin crystalline sheets suspended in the facets
  for (let s = 0; s < 6; s++) {
    const t0 = rand(0.18, 0.7);
    const angle0 = rand(0, TAU);
    const r0 = TREE_RADIUS * Math.pow(1 - t0, 1.02);
    const cx = Math.cos(angle0) * r0;
    const cz = Math.sin(angle0) * r0;
    const cy = TREE_BASE + t0 * TREE_HEIGHT;
    const verts = [];
    for (let v = 0; v < 3; v++) {
      verts.push([
        cx + rand(-0.26, 0.26),
        cy + rand(-0.35, 0.35),
        cz + rand(-0.26, 0.26),
      ]);
    }
    const n = Math.round(70 * scale) + 20;
    for (let i = 0; i < n; i++) {
      let a = Math.random();
      let b = Math.random();
      if (a + b > 1) {
        a = 1 - a;
        b = 1 - b;
      }
      const c = 1 - a - b;
      add(
        raw,
        verts[0][0] * a + verts[1][0] * b + verts[2][0] * c,
        verts[0][1] * a + verts[1][1] * b + verts[2][1] * c,
        verts[0][2] * a + verts[1][2] * b + verts[2][2] * c,
        pick([ice[1], ice[2]]),
        rand(0.6, 1.5),
        rand(0.05, 0.16)
      );
    }
  }

  // suspended hexagonal snowflake ornaments
  const flakes = 11;
  for (let f = 0; f < flakes; f++) {
    const t = rand(0.2, 0.78);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.02) + 0.12;
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = TREE_BASE + t * TREE_HEIGHT;
    const size = (1 - t * 0.55) * 0.3;
    const tangent = [-Math.sin(angle), 0, Math.cos(angle)];
    const n = Math.round(46 * scale) + 8;

    for (let s = 0; s < 6; s++) {
      const dir = s * (TAU / 6) + 0.1;
      const dx = tangent[0] * Math.cos(dir);
      const dy = Math.sin(dir);
      const dz = tangent[2] * Math.cos(dir);
      for (let i = 0; i < n; i++) {
        const u = Math.random();
        add(
          raw,
          cx + (dx * u + rand(-0.012, 0.012)) * size,
          cy + (dy * u + rand(-0.012, 0.012)) * size,
          cz + (dz * u + rand(-0.012, 0.012)) * size,
          pick([ice[2], ice[3]]),
          rand(0.7, 1.6),
          rand(0.5, 0.9)
        );
      }
      // little branches on each arm
      for (let b = 0; b < 3; b++) {
        const u = 0.35 + b * 0.2;
        const bx = cx + dx * u * size;
        const by = cy + dy * u * size;
        const bz = cz + dz * u * size;
        addSphereCluster(raw, bx, by, bz, size * 0.12, Math.round(5 * scale) + 2, [ice[2], ice[3]], [0.6, 1.2], [0.5, 0.8]);
      }
    }
  }

  // crystal shards floating near the surface
  const shardN = 7;
  for (let s = 0; s < shardN; s++) {
    const t = rand(0.15, 0.8);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.02) + rand(0.15, 0.35);
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = TREE_BASE + t * TREE_HEIGHT;
    const size = rand(0.22, 0.4);
    const verts = [];
    for (let v = 0; v < 3; v++) {
      verts.push([cx + rand(-size, size), cy + rand(-size * 1.4, size * 1.4), cz + rand(-size, size)]);
    }
    for (let e = 0; e < 3; e++) {
      sampleSegment(raw, verts[e], verts[(e + 1) % 3], Math.round(26 * scale) + 6, [ice[2], ice[3]], [0.6, 1.4], [0.35, 0.7], 0.012);
    }
  }

  // frozen dust drifting around the crown
  const dustN = Math.round(count * 0.05);
  for (let i = 0; i < dustN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * rand(1.0, 1.55) * (1 - t * 0.4);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE - 0.2 + t * (TREE_HEIGHT + 0.9),
      Math.sin(angle) * radius,
      shade(pick(ice), rand(0.35, 0.8)),
      rand(0.4, 1.2),
      rand(0.05, 0.25)
    );
  }

  addAura(raw, Math.round(count * 0.09), {
    colors: palette('#9fdcff', '#e8f7ff', '#6f9bff'),
    size: [0.4, 1.2],
    alpha: [0.04, 0.18],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    radius: 0.38,
    colors: palette('#cfeaff', '#ffffff', '#ffffff'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}