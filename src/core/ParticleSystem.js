import * as THREE from 'three';
import { gsap } from 'gsap';
import { MORPH_SPAN, STAR_COUNT } from '../trees/helpers.js';

const GROUND_Y = -2.05;

const vertexShader = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  uniform vec3 uHover;
  uniform float uHoverStrength;
  uniform vec3 uBurst;
  uniform float uBurstStrength;
  uniform float uStarGlow;
  uniform float uBrightness;
  uniform float uMirror;

  attribute vec3 aStart;
  attribute vec3 aEnd;
  attribute vec3 aColorStart;
  attribute vec3 aColorEnd;
  attribute float aSizeStart;
  attribute float aSizeEnd;
  attribute float aAlphaStart;
  attribute float aAlphaEnd;
  attribute float aDelay;
  attribute float aSeed;
  attribute float aPhase;
  attribute float aTag;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float span = ${MORPH_SPAN.toFixed(2)};
    float t = clamp((uProgress - aDelay * (1.0 - span)) / span, 0.0, 1.0);
    t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);

    vec3 pos = mix(aStart, aEnd, t);
    vec3 col = mix(aColorStart, aColorEnd, t);
    float size = mix(aSizeStart, aSizeEnd, t);
    float alpha = mix(aAlphaStart, aAlphaEnd, t);

    float arc = sin(t * 3.14159265);
    float seed = fract(aSeed * 7.137);
    float spin = arc * (0.3 + aSeed * 1.25);

    float rl = max(length(pos.xz), 0.0001);
    vec2 radial = pos.xz / rl;
    vec2 tangent = vec2(-radial.y, radial.x);
    pos.xz += radial * (spin * 0.55);
    pos.xz += tangent * (sin(aSeed * 6.2831853 + uTime * 0.55) * spin * 0.35);
    pos.y += (seed - 0.5) * spin * 1.25;

    float rot = spin * (fract(aSeed * 3.71) - 0.5) * 1.1;
    float cs = cos(rot);
    float sn = sin(rot);
    pos.xz = vec2(cs * pos.x - sn * pos.z, sn * pos.x + cs * pos.z);

    float vortex = arc * 1.7;
    float vc = cos(vortex);
    float vs = sin(vortex);
    pos.xz = vec2(vc * pos.x - vs * pos.z, vs * pos.x + vc * pos.z);

    float armAngle = atan(pos.z, pos.x);
    float arms = sin(armAngle * 3.0 + pos.y * 0.9 - uTime * 0.8);
    pos.xz *= 1.0 + arc * 0.3 * arms;
    pos.y += arc * 0.22 * sin(armAngle * 2.0 + pos.y * 1.3 + uTime * 0.5);

    col += vec3(0.3, 0.24, 0.14) * arc * 0.5;

    vec3 hoverDelta = pos - uHover;
    float hd = length(hoverDelta);
    float hover = (1.0 - smoothstep(0.0, 1.4, hd)) * uHoverStrength;
    pos += (hoverDelta / max(hd, 0.001)) * hover * 0.32;
    alpha *= 1.0 + hover * 0.8;
    size *= 1.0 + hover * 0.45;

    vec3 burstDelta = pos - uBurst;
    float bd = length(burstDelta);
    float burst = (1.0 - smoothstep(0.0, 1.9, bd)) * uBurstStrength;
    pos += (burstDelta / max(bd, 0.001)) * burst * 1.0;
    pos.y += burst * 0.35;
    alpha *= 1.0 + burst * 0.9;
    size *= 1.0 + burst * 0.7;

    float twinkle = 0.76 + 0.24 * sin(uTime * (0.8 + aSeed * 2.2) + aPhase * 6.2831853);
    float isStar = step(0.5, aTag);
    alpha *= mix(1.0, uStarGlow, isStar) * twinkle;
    size *= mix(1.0, 0.55 + uStarGlow * 0.9, isStar) * twinkle;
    col += vec3(0.35, 0.28, 0.14) * isStar * uStarGlow;
    col *= uBrightness;
    alpha *= uBrightness;

    if (uMirror > 0.5) {
      float height = pos.y - (${GROUND_Y.toFixed(2)});
      pos.y = ${GROUND_Y.toFixed(2)} - height;
      alpha *= 0.2 * smoothstep(0.0, 0.4, height) * (1.0 - smoothstep(2.4, 4.8, height));
      size *= 1.2;
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(size * uPixelRatio * uSizeScale * (12.0 / max(0.12, -mv.z)), 0.6, 26.0);

    vColor = col;
    vAlpha = alpha;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = 1.0 - smoothstep(0.0, 0.5, d);
    float glow = pow(soft, 2.2);
    float core = pow(1.0 - smoothstep(0.0, 0.22, d), 2.0);
    vec3 col = vColor + vec3(0.85, 0.8, 0.7) * core * 0.22;
    float a = glow * vAlpha * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(col, a);
  }
`;

function makeMaterial(shared, overrides) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, ...overrides },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
}

function smoothstepInverted(x, edge0, edge1) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export class ParticleSystem {
  constructor({ count, pixelRatio = 1, mobile = false }) {
    this.count = count;
    this.mobile = mobile;
    this.geometry = new THREE.BufferGeometry();
    this.morphing = false;

    const attr = (name, size) => {
      const a = new THREE.BufferAttribute(new Float32Array(count * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      this.geometry.setAttribute(name, a);
      return a;
    };

    this.attrs = {
      start: attr('aStart', 3),
      end: attr('aEnd', 3),
      colorStart: attr('aColorStart', 3),
      colorEnd: attr('aColorEnd', 3),
      sizeStart: attr('aSizeStart', 1),
      sizeEnd: attr('aSizeEnd', 1),
      alphaStart: attr('aAlphaStart', 1),
      alphaEnd: attr('aAlphaEnd', 1),
      delay: attr('aDelay', 1),
      seed: attr('aSeed', 1),
      phase: attr('aPhase', 1),
      tag: attr('aTag', 1),
    };

    for (let i = 0; i < count; i++) {
      this.attrs.seed.array[i] = Math.random();
      this.attrs.phase.array[i] = Math.random();
    }
    this.attrs.seed.needsUpdate = true;
    this.attrs.phase.needsUpdate = true;

    // give the renderer a vertex count reference without a duplicate buffer
    this.geometry.setAttribute('position', this.attrs.start);
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 8);

    this.shared = {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSizeScale: { value: 1 },
      uHover: { value: new THREE.Vector3(0, 2, 0) },
      uHoverStrength: { value: 0 },
      uBurst: { value: new THREE.Vector3(0, 0, 0) },
      uBurstStrength: { value: 0 },
      uStarGlow: { value: 0 },
      uBrightness: { value: 1 },
    };
    this.starGlow = this.shared.uStarGlow;

    this.material = makeMaterial(this.shared, {
      uOpacity: { value: 1 },
      uMirror: { value: 0 },
    });
    this.mirrorMaterial = makeMaterial(this.shared, {
      uOpacity: { value: 1 },
      uMirror: { value: 1 },
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;

    this.mirror = new THREE.Points(this.geometry, this.mirrorMaterial);
    this.mirror.frustumCulled = false;
    this.mirror.renderOrder = 1;

    this.group = new THREE.Group();
    this.group.add(this.mirror, this.points);

    this.hoverTarget = 0;
  }

  setSizeScale(scale) {
    this.shared.uSizeScale.value = scale;
  }

  setPixelRatio(ratio) {
    this.shared.uPixelRatio.value = ratio;
  }

  _markAll() {
    for (const key of Object.keys(this.attrs)) {
      this.attrs[key].needsUpdate = true;
    }
  }

  _writeStart(data) {
    this.attrs.start.array.set(data.positions);
    this.attrs.start.needsUpdate = true;
    this.attrs.colorStart.array.set(data.colors);
    this.attrs.colorStart.needsUpdate = true;
    this.attrs.sizeStart.array.set(data.sizes);
    this.attrs.sizeStart.needsUpdate = true;
    this.attrs.alphaStart.array.set(data.alphas);
    this.attrs.alphaStart.needsUpdate = true;
  }

  _writeEnd(data) {
    this.attrs.end.array.set(data.positions);
    this.attrs.end.needsUpdate = true;
    this.attrs.colorEnd.array.set(data.colors);
    this.attrs.colorEnd.needsUpdate = true;
    this.attrs.sizeEnd.array.set(data.sizes);
    this.attrs.sizeEnd.needsUpdate = true;
    this.attrs.alphaEnd.array.set(data.alphas);
    this.attrs.alphaEnd.needsUpdate = true;
  }

  prepareIntro(cloud, tree) {
    this._writeStart(cloud);
    this._writeEnd(tree);
    this.attrs.tag.array.set(tree.tags);
    this.attrs.tag.needsUpdate = true;
    this.randomizeDelays();
    this.shared.uProgress.value = 0;
    this.shared.uStarGlow.value = 0;
    this._markAll();
  }

  randomizeDelays() {
    const arr = this.attrs.delay.array;
    for (let i = 0; i < this.count; i++) {
      arr[i] = Math.random() * 0.95;
    }
    this.attrs.delay.needsUpdate = true;
  }

  snapshotAsStart() {
    const { uProgress, uTime, uHover, uHoverStrength, uBurst, uBurstStrength } = this.shared;
    const global = uProgress.value;
    const time = uTime.value;
    const hs = uHoverStrength.value;
    const bs = uBurstStrength.value;
    const hx = uHover.value.x;
    const hy = uHover.value.y;
    const hz = uHover.value.z;
    const bx = uBurst.value.x;
    const by = uBurst.value.y;
    const bz = uBurst.value.z;

    const start = this.attrs.start.array;
    const end = this.attrs.end.array;
    const colorStart = this.attrs.colorStart.array;
    const colorEnd = this.attrs.colorEnd.array;
    const sizeStart = this.attrs.sizeStart.array;
    const sizeEnd = this.attrs.sizeEnd.array;
    const alphaStart = this.attrs.alphaStart.array;
    const alphaEnd = this.attrs.alphaEnd.array;
    const delays = this.attrs.delay.array;
    const seeds = this.attrs.seed.array;
    const span = MORPH_SPAN;
    const TAU = Math.PI * 2;

    for (let i = 0; i < this.count; i++) {
      let t = (global - delays[i] * (1 - span)) / span;
      t = Math.min(1, Math.max(0, t));
      t = t * t * t * (t * (t * 6 - 15) + 10);

      const i3 = i * 3;
      let x = start[i3] + (end[i3] - start[i3]) * t;
      let y = start[i3 + 1] + (end[i3 + 1] - start[i3 + 1]) * t;
      let z = start[i3 + 2] + (end[i3 + 2] - start[i3 + 2]) * t;

      const seedRaw = seeds[i];
      const arc = Math.sin(t * Math.PI);
      const seed = (seedRaw * 7.137) % 1;
      const spin = arc * (0.3 + seedRaw * 1.25);

      const rl = Math.max(Math.hypot(x, z), 0.0001);
      const rx = x / rl;
      const rz = z / rl;
      const tx = -rz;
      const tz = rx;

      x += rx * spin * 0.55 + tx * Math.sin(seedRaw * TAU + time * 0.55) * spin * 0.35;
      z += rz * spin * 0.55 + tz * Math.sin(seedRaw * TAU + time * 0.55) * spin * 0.35;
      y += (seed - 0.5) * spin * 1.25;

      const rot = spin * (((seedRaw * 3.71) % 1) - 0.5) * 1.1;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      let nx = cs * x - sn * z;
      let nz = sn * x + cs * z;

      const vortex = arc * 1.7;
      const vc = Math.cos(vortex);
      const vs = Math.sin(vortex);
      const vx = vc * nx - vs * nz;
      const vz = vs * nx + vc * nz;
      x = vx;
      z = vz;

      const armAngle = Math.atan2(z, x);
      const arms = Math.sin(armAngle * 3 + y * 0.9 - time * 0.8);
      const armScale = 1 + arc * 0.3 * arms;
      x *= armScale;
      z *= armScale;
      y += arc * 0.22 * Math.sin(armAngle * 2 + y * 1.3 + time * 0.5);

      if (hs > 0.001) {
        let dx = x - hx;
        let dy = y - hy;
        let dz = z - hz;
        const hd = Math.max(Math.hypot(dx, dy, dz), 0.001);
        const infl = (1 - smoothstepInverted(hd, 0, 1.4)) * hs;
        x += (dx / hd) * infl * 0.32;
        y += (dy / hd) * infl * 0.32;
        z += (dz / hd) * infl * 0.32;
      }

      if (bs > 0.001) {
        let dx = x - bx;
        let dy = y - by;
        let dz = z - bz;
        const bd = Math.max(Math.hypot(dx, dy, dz), 0.001);
        const infl = (1 - smoothstepInverted(bd, 0, 1.9)) * bs;
        x += (dx / bd) * infl;
        y += (dy / bd) * infl + infl * 0.35;
        z += (dz / bd) * infl;
      }

      start[i3] = x;
      start[i3 + 1] = y;
      start[i3 + 2] = z;

      colorStart[i3] = colorStart[i3] + (colorEnd[i3] - colorStart[i3]) * t;
      colorStart[i3 + 1] = colorStart[i3 + 1] + (colorEnd[i3 + 1] - colorStart[i3 + 1]) * t;
      colorStart[i3 + 2] = colorStart[i3 + 2] + (colorEnd[i3 + 2] - colorStart[i3 + 2]) * t;

      sizeStart[i] = sizeStart[i] + (sizeEnd[i] - sizeStart[i]) * t;
      alphaStart[i] = alphaStart[i] + (alphaEnd[i] - alphaStart[i]) * t;
    }

    this.attrs.start.needsUpdate = true;
    this.attrs.colorStart.needsUpdate = true;
    this.attrs.sizeStart.needsUpdate = true;
    this.attrs.alphaStart.needsUpdate = true;
  }

  beginMorph(tree) {
    this.snapshotAsStart();
    this._writeEnd(tree);
    this.randomizeDelays();
    this.shared.uProgress.value = 0;
  }

  setHoverPoint(point) {
    this.shared.uHover.value.copy(point);
  }

  setHoverTarget(value) {
    this.hoverTarget = value;
  }

  burst(pointLocal) {
    if (!pointLocal) return;
    this.shared.uBurst.value.copy(pointLocal);
    gsap.killTweensOf(this.shared.uBurstStrength);
    const strength = this.shared.uBurstStrength;
    strength.value = 0;
    gsap
      .timeline()
      .to(strength, { value: 1, duration: 0.24, ease: 'power2.out' })
      .to(strength, { value: 0, duration: 1.1, ease: 'power2.inOut' });
  }

  update(dt, time) {
    this.shared.uTime.value = time;
    const u = this.shared.uHoverStrength;
    u.value += (this.hoverTarget - u.value) * Math.min(1, dt * 7);
  }
}

export { STAR_COUNT };