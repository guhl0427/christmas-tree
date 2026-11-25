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

export function addStar(raw, options = {}) {
  const {
    y = TREE_TOP + 0.3,
    radius = 0.34,
    colors = palette('#ffc86e', '#fff3d6', '#ffffff'),
    count = STAR_COUNT,
    inner = 0.42,
  } = options;

  const [edgeColor, coreColor, sparkColor] = colors;
  const verts = [];
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 === 0 ? radius : radius * inner;
    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }

  const rimN = Math.round(count * 0.62);
  const fillN = Math.round(count * 0.25);
  const haloN = Math.max(0, count - rimN - fillN);

  for (let i = 0; i < rimN; i++) {
    const k = (Math.random() * 10) | 0;
    const t = Math.random();
    const v0 = verts[k];
    const v1 = verts[(k + 1) % 10];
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
      1
    );
  }

  for (let i = 0; i < fillN; i++) {
    const k = (Math.random() * 10) | 0;
    const t = Math.random();
    const s = Math.sqrt(Math.random()) * 0.92;
    const v0 = verts[k];
    const v1 = verts[(k + 1) % 10];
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
      1
    );
  }

  for (let i = 0; i < haloN; i++) {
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
      1
    );
  }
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
    add(raw, Math.cos(a) * spread, y, Math.sin(a) * spread, c, rand(size[0], size[1]), rand(alpha[0], alpha[1]));
  }
}

export function addSphereCluster(raw, cx, cy, cz, radius, n, colors, sizeRange = [1.2, 2.4], alphaRange = [0.7, 1]) {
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
      rand(alphaRange[0], alphaRange[1])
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
      rand(alphaRange[0], alphaRange[1])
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