import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const TREE_BASE = -2.05;
export const TREE_TOP = 2.78;
export const TREE_HEIGHT = TREE_TOP - TREE_BASE;
export const TREE_RADIUS = 1.6;
export const STAR_COUNT = 360;
export const MORPH_SPAN = 0.62;

export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const scratch = new THREE.Color();

export function toLinear(hex) {
  scratch.set(hex).convertSRGBToLinear();
  return [scratch.r, scratch.g, scratch.b];
}

export function palette(...hexes) {
  return hexes.map(toLinear);
}

export function shade(rgb, k) {
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k];
}

export function mixRGB(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function createRaw() {
  return { pos: [], col: [], size: [], alpha: [], tag: [] };
}

export function add(raw, x, y, z, color, size, alpha = 1, tag = 0) {
  raw.pos.push(x, y, z);
  raw.col.push(color[0], color[1], color[2]);
  raw.size.push(size);
  raw.alpha.push(alpha);
  raw.tag.push(tag);
}

function topperHalo(raw, y, radius, n, colors) {
  const [edgeColor, , sparkColor] = colors;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const r = radius * rand(1.15, 1.7);
    add(
      raw,
      Math.cos(a) * r,
      y + Math.sin(a) * r * 0.9,
      rand(-0.05, 0.05),
      Math.random() < 0.3 ? sparkColor : edgeColor,
      rand(0.5, 1.4),
      rand(0.12, 0.4),
      1,
    );
  }
}

function topperCore(raw, y, radius, n, colors) {
  const [, coreColor, sparkColor] = colors;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const r = radius * Math.pow(Math.random(), 0.6);
    add(
      raw,
      Math.cos(a) * r,
      y + Math.sin(a) * r,
      rand(-0.02, 0.02),
      Math.random() < 0.5 ? sparkColor : coreColor,
      rand(2.0, 3.4),
      rand(0.7, 1),
      1,
    );
  }
}

// Segments are [x0, y0, x1, y1, weight] in the topper's own plane; a share of
// the points is mirrored into the perpendicular plane so the shape keeps its
// volume while the tree spins.
function topperStroke(raw, y, segments, n, colors, options = {}) {
  const { size = [1.5, 2.6], alpha = [0.6, 0.95], jitter = 0.008, flat = 0.74 } = options;
  const [edgeColor, coreColor] = colors;
  let total = 0;
  for (const seg of segments) total += seg[4];

  for (let i = 0; i < n; i++) {
    let pick_ = Math.random() * total;
    let seg = segments[0];
    for (const candidate of segments) {
      pick_ -= candidate[4];
      if (pick_ <= 0) {
        seg = candidate;
        break;
      }
    }
    const t = Math.random();
    const px = lerp(seg[0], seg[2], t) + rand(-jitter, jitter);
    const py = lerp(seg[1], seg[3], t) + rand(-jitter, jitter);
    const depth = rand(-jitter, jitter);
    const plane = Math.random() < flat ? 0 : 1;
    add(
      raw,
      plane === 0 ? px : depth,
      y + py,
      plane === 0 ? depth : px,
      Math.random() < 0.55 ? edgeColor : coreColor,
      rand(size[0], size[1]),
      rand(alpha[0], alpha[1]),
      1,
    );
  }
}

export function addStar(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.34,
    colors = palette('#ffc86e', '#fff3d6', '#ffffff'),
    count = STAR_COUNT,
    inner = 0.42,
    points = 5,
  } = options;

  const [edgeColor, coreColor, sparkColor] = colors;
  const edges = points * 2;
  const verts = [];
  for (let k = 0; k < edges; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / points;
    const r = k % 2 === 0 ? radius : radius * inner;
    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }

  const rimN = Math.round(count * 0.62);
  const fillN = Math.round(count * 0.25);
  const haloN = Math.max(0, count - rimN - fillN);

  for (let i = 0; i < rimN; i++) {
    const k = (Math.random() * edges) | 0;
    const t = Math.random();
    const v0 = verts[k];
    const v1 = verts[(k + 1) % edges];
    const px = lerp(v0[0], v1[0], t) + rand(-0.007, 0.007);
    const py = lerp(v0[1], v1[1], t) + rand(-0.007, 0.007);
    const plane = Math.random() < 0.74 ? 0 : 1;
    const jitter = rand(-0.012, 0.012);
    const color = Math.random() < 0.55 ? edgeColor : coreColor;
    add(
      raw,
      plane === 0 ? px : jitter,
      y + py,
      plane === 0 ? jitter : px,
      color,
      rand(1.5, 2.6),
      rand(0.6, 0.95),
      1,
    );
  }

  for (let i = 0; i < fillN; i++) {
    const k = (Math.random() * edges) | 0;
    const t = Math.random();
    const s = Math.sqrt(Math.random()) * 0.92;
    const v0 = verts[k];
    const v1 = verts[(k + 1) % edges];
    const px = lerp(v0[0], v1[0], t) * s;
    const py = lerp(v0[1], v1[1], t) * s;
    const plane = Math.random() < 0.74 ? 0 : 1;
    const jitter = rand(-0.01, 0.01);
    const nearCore = s < 0.22;
    add(
      raw,
      plane === 0 ? px : jitter,
      y + py,
      plane === 0 ? jitter : px,
      nearCore ? sparkColor : coreColor,
      nearCore ? rand(2.2, 3.6) : rand(0.8, 1.6),
      nearCore ? rand(0.7, 1) : rand(0.3, 0.7),
      1,
    );
  }

  topperHalo(raw, y, radius, haloN, colors);
}

export function addSnowflake(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.38,
    colors = palette('#cfeaff', '#ffffff', '#ffffff'),
    count = STAR_COUNT,
  } = options;

  const segments = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 + (k * TAU) / 6;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    segments.push([0, 0, dx * radius, dy * radius, radius]);
    for (const [at, len] of [
      [0.46, 0.3],
      [0.74, 0.2],
    ]) {
      const bx = dx * radius * at;
      const by = dy * radius * at;
      for (const side of [-1, 1]) {
        const ba = a + side * (Math.PI / 3);
        segments.push([
          bx,
          by,
          bx + Math.cos(ba) * radius * len,
          by + Math.sin(ba) * radius * len,
          radius * len,
        ]);
      }
    }
  }

  const lineN = Math.round(count * 0.68);
  const coreN = Math.round(count * 0.07);
  topperStroke(raw, y, segments, lineN, colors, { size: [1.4, 2.4], alpha: [0.6, 0.95] });
  topperCore(raw, y, radius * 0.2, coreN, colors);
  topperHalo(raw, y, radius, Math.max(0, count - lineN - coreN), colors);
}

export function addGem(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.44,
    colors = palette('#e3c37f', '#fff6e6', '#ffffff'),
    count = STAR_COUNT,
  } = options;

  const eq = radius * 0.58;
  const verts = [
    [0, radius, 0],
    [0, -radius, 0],
  ];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * TAU) / 4;
    verts.push([Math.cos(a) * eq, 0, Math.sin(a) * eq]);
  }

  const edges = [];
  for (let k = 0; k < 4; k++) {
    const v = verts[2 + k];
    const next = verts[2 + ((k + 1) % 4)];
    edges.push([verts[0], v], [verts[1], v], [v, next]);
  }

  const edgeN = Math.round(count * 0.68);
  const nodeN = Math.round(count * 0.14);
  const [edgeColor, coreColor, sparkColor] = colors;

  for (let i = 0; i < edgeN; i++) {
    const [a, b] = pick(edges);
    const t = Math.random();
    add(
      raw,
      lerp(a[0], b[0], t) + rand(-0.008, 0.008),
      y + lerp(a[1], b[1], t) + rand(-0.008, 0.008),
      lerp(a[2], b[2], t) + rand(-0.008, 0.008),
      Math.random() < 0.55 ? edgeColor : coreColor,
      rand(1.1, 1.9),
      rand(0.5, 0.85),
      1,
    );
  }

  for (let i = 0; i < nodeN; i++) {
    const v = pick(verts);
    add(
      raw,
      v[0] + rand(-0.025, 0.025),
      y + v[1] + rand(-0.025, 0.025),
      v[2] + rand(-0.025, 0.025),
      Math.random() < 0.5 ? sparkColor : coreColor,
      rand(1.5, 2.4),
      rand(0.55, 0.85),
      1,
    );
  }

  topperHalo(raw, y, radius, Math.max(0, count - edgeN - nodeN), colors);
}

export function addBow(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.4,
    colors = palette('#ffe0b0', '#fff8ee', '#ffffff'),
    count = STAR_COUNT,
  } = options;

  const segments = [];
  for (const side of [-1, 1]) {
    const cx = side * radius * 0.58;
    const cy = radius * 0.1;
    const tilt = side * 0.38;
    const ring = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU;
      const px = Math.cos(a) * radius * 0.46;
      const py = Math.sin(a) * radius * 0.3;
      ring.push([
        cx + px * Math.cos(tilt) - py * Math.sin(tilt),
        cy + px * Math.sin(tilt) + py * Math.cos(tilt),
      ]);
    }
    for (let i = 0; i < 14; i++) {
      segments.push([ring[i][0], ring[i][1], ring[i + 1][0], ring[i + 1][1], 1]);
    }
    segments.push([0, -radius * 0.06, side * radius * 0.44, -radius * 0.86, 1.5]);
  }

  const lineN = Math.round(count * 0.72);
  const coreN = Math.round(count * 0.1);
  topperStroke(raw, y, segments, lineN, colors, { size: [1.4, 2.4], alpha: [0.6, 0.95] });
  topperCore(raw, y, radius * 0.14, coreN, colors);
  topperHalo(raw, y, radius, Math.max(0, count - lineN - coreN), colors);
}

export function addComet(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.36,
    colors = palette('#eaf2ff', '#ffffff', '#fff4d6'),
    count = STAR_COUNT,
  } = options;

  const [edgeColor, coreColor, sparkColor] = colors;
  const headN = Math.round(count * 0.2);
  const tailN = Math.round(count * 0.58);

  for (let i = 0; i < headN; i++) {
    const a = Math.random() * TAU;
    const b = Math.asin(rand(-1, 1));
    const r = radius * 0.2 * Math.pow(Math.random(), 0.5);
    add(
      raw,
      Math.cos(b) * Math.cos(a) * r,
      y + Math.sin(b) * r,
      Math.cos(b) * Math.sin(a) * r,
      Math.random() < 0.5 ? sparkColor : coreColor,
      rand(1.4, 2.4),
      rand(0.6, 0.9),
      1,
    );
  }

  const p0 = [radius * 0.12, radius * 0.04];
  const p1 = [radius * 1.05, radius * 1.05];
  const p2 = [radius * 2.0, radius * 0.3];
  for (let i = 0; i < tailN; i++) {
    const t = Math.pow(Math.random(), 1.5);
    const u = 1 - t;
    const px = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const py = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const spread = 0.015 + t * 0.11;
    add(
      raw,
      px + rand(-spread, spread),
      y + py + rand(-spread, spread),
      rand(-spread, spread),
      Math.random() < 0.4 ? coreColor : edgeColor,
      lerp(2.0, 0.7, t),
      lerp(0.85, 0.22, t),
      1,
    );
  }

  topperHalo(raw, y, radius, Math.max(0, count - headN - tailN), colors);
}

export function addCrescent(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.38,
    colors = palette('#ffe0a6', '#fff7e8', '#ffffff'),
    count = STAR_COUNT,
  } = options;

  const [edgeColor, coreColor, sparkColor] = colors;
  const cx = radius * 0.36;
  const cy = radius * 0.06;
  const inner = radius * 0.84;
  const tilt = -0.38;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const place = (px, py, color, size, alpha) => {
    add(
      raw,
      px * cos - py * sin,
      y + px * sin + py * cos,
      rand(-0.02, 0.02),
      color,
      size,
      alpha,
      1,
    );
  };

  const rimN = Math.round(count * 0.4);
  const lipN = Math.round(count * 0.16);
  const bodyN = Math.round(count * 0.24);

  for (let i = 0; i < rimN; i++) {
    let a;
    do {
      a = Math.random() * TAU;
    } while (Math.hypot(Math.cos(a) * radius - cx, Math.sin(a) * radius - cy) < inner);
    place(
      Math.cos(a) * radius,
      Math.sin(a) * radius,
      Math.random() < 0.55 ? edgeColor : coreColor,
      rand(1.5, 2.6),
      rand(0.6, 0.95),
    );
  }

  for (let i = 0; i < lipN; i++) {
    let a;
    do {
      a = Math.random() * TAU;
    } while (Math.hypot(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner) > radius);
    place(
      cx + Math.cos(a) * inner,
      cy + Math.sin(a) * inner,
      coreColor,
      rand(1.2, 2.0),
      rand(0.5, 0.85),
    );
  }

  for (let i = 0; i < bodyN; i++) {
    let px;
    let py;
    do {
      px = rand(-radius, radius);
      py = rand(-radius, radius);
    } while (px * px + py * py > radius * radius || Math.hypot(px - cx, py - cy) < inner);
    place(px, py, Math.random() < 0.25 ? sparkColor : coreColor, rand(0.8, 1.7), rand(0.3, 0.7));
  }

  topperHalo(raw, y, radius, Math.max(0, count - rimN - lipN - bodyN), colors);
}

export function addAura(raw, n, options = {}) {
  const {
    colors = palette('#ffd9a0', '#9fc4ff'),
    baseY = TREE_BASE - 0.15,
    topY = TREE_TOP + 0.45,
    radius = TREE_RADIUS * 1.5,
    size = [0.5, 1.3],
    alpha = [0.08, 0.28],
  } = options;

  for (let i = 0; i < n; i++) {
    const t = Math.random();
    const a = Math.random() * TAU;
    const spread = radius * (0.55 + Math.pow(Math.random(), 0.6) * 0.55) * (1 - t * 0.3);
    const y = baseY + t * (topY - baseY);
    const c = shade(pick(colors), rand(0.5, 0.95));
    add(
      raw,
      Math.cos(a) * spread,
      y,
      Math.sin(a) * spread,
      c,
      rand(size[0], size[1]),
      rand(alpha[0], alpha[1]),
    );
  }
}

export function addSphereCluster(
  raw,
  cx,
  cy,
  cz,
  radius,
  n,
  colors,
  sizeRange = [1.2, 2.4],
  alphaRange = [0.7, 1],
) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const b = Math.asin(rand(-1, 1));
    const r = radius * Math.pow(Math.random(), 0.38) * (Math.random() < 0.25 ? 0.7 : 1);
    add(
      raw,
      cx + Math.cos(b) * Math.cos(a) * r,
      cy + Math.sin(b) * r,
      cz + Math.cos(b) * Math.sin(a) * r,
      pick(colors),
      rand(sizeRange[0], sizeRange[1]),
      rand(alphaRange[0], alphaRange[1]),
    );
  }
}

export function sampleSegment(raw, a, b, n, colors, sizeRange, alphaRange, jitter = 0.03) {
  for (let i = 0; i < n; i++) {
    const t = Math.random();
    add(
      raw,
      lerp(a[0], b[0], t) + rand(-jitter, jitter),
      lerp(a[1], b[1], t) + rand(-jitter, jitter),
      lerp(a[2], b[2], t) + rand(-jitter, jitter),
      pick(colors),
      rand(sizeRange[0], sizeRange[1]),
      rand(alphaRange[0], alphaRange[1]),
    );
  }
}

function writePoint(raw, src, dst, out, jitter) {
  const s3 = src * 3;
  const d3 = dst * 3;
  out.positions[d3] = raw.pos[s3] + (jitter ? rand(-0.02, 0.02) : 0);
  out.positions[d3 + 1] = raw.pos[s3 + 1] + (jitter ? rand(-0.02, 0.02) : 0);
  out.positions[d3 + 2] = raw.pos[s3 + 2] + (jitter ? rand(-0.02, 0.02) : 0);
  out.colors[d3] = raw.col[s3];
  out.colors[d3 + 1] = raw.col[s3 + 1];
  out.colors[d3 + 2] = raw.col[s3 + 2];
  out.sizes[dst] = raw.size[src];
  out.alphas[dst] = raw.alpha[src];
}

export function finalize(raw, count) {
  const starIdx = [];
  const bodyIdx = [];
  for (let i = 0; i < raw.tag.length; i++) {
    if (raw.tag[i] > 0) starIdx.push(i);
    else bodyIdx.push(i);
  }

  const out = {
    positions: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    sizes: new Float32Array(count),
    alphas: new Float32Array(count),
    tags: new Float32Array(count),
  };

  const starN = Math.min(starIdx.length, Math.max(0, count - 1));
  const bodyBudget = count - starN;

  let bodyOrder = bodyIdx.slice();
  let duplicatesFrom = bodyIdx.length;
  if (bodyOrder.length > bodyBudget) {
    for (let i = 0; i < bodyBudget; i++) {
      const j = i + ((Math.random() * (bodyOrder.length - i)) | 0);
      const tmp = bodyOrder[i];
      bodyOrder[i] = bodyOrder[j];
      bodyOrder[j] = tmp;
    }
    bodyOrder.length = bodyBudget;
  } else {
    const missing = bodyBudget - bodyOrder.length;
    for (let i = 0; i < missing; i++) {
      bodyOrder.push(bodyIdx[(Math.random() * bodyIdx.length) | 0]);
    }
    duplicatesFrom = bodyIdx.length;
  }

  let cursor = 0;
  for (let i = 0; i < starN; i++) {
    writePoint(raw, starIdx[i], cursor, out, false);
    out.tags[cursor] = 1;
    cursor++;
  }
  for (let i = 0; i < bodyOrder.length && cursor < count; i++) {
    const isDup = i + bodyOrder.length - bodyBudget >= duplicatesFrom ? true : false;
    writePoint(raw, bodyOrder[i], cursor, out, isDup);
    cursor++;
  }

  return out;
}

export function createIntroCloud(count) {
  const out = {
    positions: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    sizes: new Float32Array(count),
    alphas: new Float32Array(count),
    tags: new Float32Array(count),
  };

  const colors = palette('#7fa6ff', '#ffdba4', '#ffffff', '#b48cff');
  const arms = 4;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const arm = i % arms;
    const t = Math.pow(Math.random(), 0.65);
    const angle = arm * (TAU / arms) + t * 4.2 + rand(-0.4, 0.4);
    const radius = 4.2 + t * 3.4 + rand(-0.5, 0.5);
    const flatten = rand(-1, 1);

    out.positions[i3] = Math.cos(angle) * radius;
    out.positions[i3 + 1] = 0.55 + flatten * (0.35 + t * 1.1);
    out.positions[i3 + 2] = Math.sin(angle) * radius * 0.72;

    const c = shade(pick(colors), rand(0.18, 0.55));
    out.colors[i3] = c[0];
    out.colors[i3 + 1] = c[1];
    out.colors[i3 + 2] = c[2];

    const bokeh = Math.random() < 0.05;
    out.sizes[i] = bokeh ? rand(3.2, 5.2) : rand(0.7, 1.7);
    out.alphas[i] = bokeh ? rand(0.12, 0.25) : rand(0.25, 0.6);
    out.tags[i] = i < STAR_COUNT ? 1 : 0;
  }

  return out;
}
