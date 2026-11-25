import {
  add,
  addAura,
  addStar,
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

export function buildPrismLattice(count) {
  const raw = createRaw();
  const lines = palette('#b9a7ff', '#d9ccff', '#eef2ff', '#8fa8ff');
  const nodes = palette('#ffe0a3', '#fff3d8', '#ffffff');
  const edgeN = Math.round(count * 0.4);
  const scale = count / 26000;
  const LEVELS = 9;
  const corners = 4;

  const ringPoint = (level, corner) => {
    const t = level / (LEVELS - 1);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.0) * 0.98 + 0.03;
    const angle = (corner / corners) * TAU + t * 1.65 + Math.PI / 4;
    return [Math.cos(angle) * radius, TREE_BASE + t * TREE_HEIGHT, Math.sin(angle) * radius];
  };

  const edges = [];
  for (let level = 0; level < LEVELS - 1; level++) {
    for (let corner = 0; corner < corners; corner++) {
      edges.push([ringPoint(level, corner), ringPoint(level + 1, corner), 1]);
      const nextCorner = (corner + (level % 2 === 0 ? 1 : corners - 1)) % corners;
      edges.push([ringPoint(level, corner), ringPoint(level + 1, nextCorner), 0.55]);
    }
  }

  const totalWeight = edges.reduce((acc, e) => acc + e[2], 0);
  for (const [a, b, weight] of edges) {
    const n = Math.max(4, Math.round((edgeN * weight) / totalWeight));
    const color = pick([lines[0], lines[1], lines[3]]);
    sampleSegment(raw, a, b, n, [color, shade(color, 1.45)], [0.8, 1.9], [0.5, 0.9], 0.018);
  }

  // warm glowing joints on every corner of the lattice
  for (let level = 0; level < LEVELS; level++) {
    for (let corner = 0; corner < corners; corner++) {
      const [x, y, z] = ringPoint(level, corner);
      const n = Math.round(34 * scale) + 10;
      for (let i = 0; i < n; i++) {
        add(
          raw,
          x + rand(-0.05, 0.05),
          y + rand(-0.05, 0.05),
          z + rand(-0.05, 0.05),
          pick(nodes),
          rand(2.2, 4.2),
          rand(0.55, 0.95)
        );
      }
    }
  }

  // drifting wireframe ornaments
  for (let o = 0; o < 7; o++) {
    const t = rand(0.16, 0.74);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * Math.pow(1 - t, 1.0) + rand(0.3, 0.7);
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = TREE_BASE + t * TREE_HEIGHT + rand(0.1, 0.4);
    const size = rand(0.16, 0.3);
    const verts = [];
    for (let v = 0; v < 4; v++) {
      verts.push([cx + rand(-size, size), cy + rand(-size, size), cz + rand(-size, size)]);
    }
    const pairs = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ];
    for (const [a, b] of pairs) {
      sampleSegment(
        raw,
        verts[a],
        verts[b],
        Math.round(30 * scale) + 8,
        [nodes[0], lines[2]],
        [0.9, 1.8],
        [0.4, 0.8],
        0.012
      );
    }
  }

  // lilac volumetric haze inside the frame
  const mistN = Math.round(count * 0.23);
  for (let i = 0; i < mistN; i++) {
    const t = Math.pow(Math.random(), 0.9);
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * (1 - t) * 0.85 * Math.pow(Math.random(), 0.5);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE + t * TREE_HEIGHT,
      Math.sin(angle) * radius,
      shade(pick([lines[0], lines[3]]), rand(0.2, 0.5)),
      rand(0.4, 1.1),
      rand(0.035, 0.14)
    );
  }

  // angular dust drifting between the frames
  const dustN = Math.round(count * 0.14);
  for (let i = 0; i < dustN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * rand(0.95, 1.5) * (1 - t * 0.4);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE - 0.2 + t * (TREE_HEIGHT + 0.8),
      Math.sin(angle) * radius,
      shade(pick(lines), rand(0.35, 0.8)),
      rand(0.4, 1.2),
      rand(0.04, 0.2)
    );
  }

  addAura(raw, Math.round(count * 0.06), {
    colors: palette('#c9b8ff', '#ffe0a3', '#ffffff'),
    size: [0.35, 1.1],
    alpha: [0.03, 0.14],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    colors: palette('#e3c37f', '#fff6e6', '#ffffff'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}