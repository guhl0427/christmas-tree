import * as THREE from 'three';
import { gsap } from 'gsap';
import { MORPH_SPAN, STAR_COUNT, TREE_BASE, TREE_HEIGHT } from '../trees/helpers.js';

const GROUND_Y = -2.05;
const BASE_Y = TREE_BASE;
const HEIGHT = TREE_HEIGHT;
const PI = Math.PI;
const TAU = Math.PI * 2;
const ANGLE_6 = PI / 3;
const ANGLE_4 = PI / 2;
const QUARTER = PI / 4;

const frac = (v) => v - Math.floor(v);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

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
  uniform float uExitStyle;
  uniform float uEnterStyle;
  uniform float uIdleStyle;
  uniform float uIdleMix;
  uniform float uMotionScale;
  uniform vec3 uTintA;
  uniform vec3 uTintB;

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

  const float PI = 3.14159265359;
  const float BASE_Y = ${BASE_Y.toFixed(2)};
  const float HEIGHT = ${HEIGHT.toFixed(2)};

  vec2 radialOf(vec3 p) {
    return normalize(p.xz + vec2(0.0001));
  }

  vec3 exitField(float style, vec3 p, float t, float seed) {
    vec2 radial = radialOf(p);
    vec2 tang = vec2(-radial.y, radial.x);
    float ang = atan(p.z, p.x);
    float hN = clamp((p.y - BASE_Y) / HEIGHT, 0.0, 1.0);
    vec3 d = vec3(0.0);

    if (style < 0.5) {
      // golden spiral: unwind into a rising whirl
      float ph = seed * 6.2831853 + t * 4.2;
      d.xz = radial * (0.72 + 0.26 * sin(ph)) + tang * (1.05 + 0.4 * cos(ph * 1.3));
      d.y = (0.2 + 0.6 * fract(seed * 7.13)) * sin(t * 2.6 + seed * 6.2831853) + 0.25 + hN * 0.45;
    } else if (style < 1.5) {
      // frost crystal: shatter along six faceted rays
      float qa = floor(ang / 1.0471976 + 0.5) * 1.0471976;
      vec2 qd = vec2(cos(qa), sin(qa));
      float shard = fract(seed * 5.71);
      d.xz = qd * (0.7 + 1.1 * shard) * (0.55 + 0.45 * sin(t * 3.1)) + radial * 0.5;
      d.y = (fract(seed * 3.37) - 0.5) * 1.2 + 0.12;
    } else if (style < 2.5) {
      // prism lattice: snap apart along four straight corner lines
      float qa = floor(ang / 1.5707963) * 1.5707963 + 0.7853982;
      vec2 qd = vec2(cos(qa), sin(qa));
      float node = step(0.78, fract(seed * 11.0));
      d.xz = qd * (0.8 + 0.9 * node);
      d.y = (fract(seed * 6.19) - 0.5) * 1.3 + 0.2;
    } else if (style < 3.5) {
      // classic pine: shed downward like loosened needles
      float ph = seed * 6.2831853;
      d.xz = radial * (0.3 + 0.18 * sin(ph + t * 5.0)) + tang * (0.25 * cos(ph * 1.7));
      d.y = -1.25 - 0.6 * fract(seed * 9.7) + 0.22 * sin(ph + t * 3.2);
    } else if (style < 4.5) {
      // ribbon waltz: unfurl sideways in silk waves
      float ph = seed * 6.2831853;
      d.xz = tang * (1.25 + 0.5 * sin(ph + t * 3.4)) + radial * 0.3;
      d.y = 0.3 * sin(ph * 1.4 + t * 5.0) + 0.12 * sin(t * 2.2);
    } else if (style < 5.5) {
      // starlight cascade: pour straight down
      float ph = seed * 6.2831853;
      d.xz = radial * (0.2 + 0.14 * sin(ph + t * 4.0)) - tang * 0.16;
      d.y = -1.55 - 0.9 * fract(seed * 7.77);
    } else {
      // snow dream: puff upward into drifting flakes
      float ph = seed * 6.2831853;
      d.xz = radial * (0.5 + 0.2 * sin(t * 3.0)) + tang * 0.4 * sin(ph + t * 2.0);
      d.y = 0.75 + 0.4 * fract(seed * 5.31) + 0.2 * sin(ph);
    }
    return d;
  }

  vec3 enterField(float style, vec3 p, float t, float seed) {
    vec2 radial = radialOf(p);
    vec2 tang = vec2(-radial.y, radial.x);
    float ang = atan(p.z, p.x);
    vec3 d = vec3(0.0);

    if (style < 0.5) {
      // golden spiral: wind inward along the coil
      float ph = seed * 6.2831853;
      d.xz = tang * (1.15 + 0.5 * sin(ph + t * 3.8)) - radial * 0.35;
      d.y = 0.35 * sin(ph * 1.3 + t * 3.2) + 0.2;
    } else if (style < 1.5) {
      // frost crystal: fly in on faceted rays
      float qa = floor(ang / 1.0471976 + 0.5) * 1.0471976;
      vec2 qd = vec2(cos(qa), sin(qa));
      d.xz = qd * (0.7 + 0.7 * fract(seed * 8.33)) + radial * 0.45;
      d.y = (0.45 + 0.45 * sin(t * 2.1)) * (fract(seed * 4.91) - 0.25);
    } else if (style < 2.5) {
      // prism lattice: click together along the frame
      float qa = floor(ang / 1.5707963) * 1.5707963 + 0.7853982;
      vec2 qd = vec2(cos(qa), sin(qa));
      d.xz = qd * 0.9 * (0.35 + 0.65 * sin(t * 2.6)) - radial * 0.2;
      d.y = (fract(seed * 7.31) - 0.5) * 0.6 + 0.3;
    } else if (style < 3.5) {
      // classic pine: settle down from above
      float ph = seed * 6.2831853;
      d.xz = radial * 0.18 + tang * 0.14 * sin(ph + t * 2.2);
      d.y = 1.2 + 0.25 * sin(ph);
    } else if (style < 4.5) {
      // ribbon waltz: weave in on a silk wave
      float ph = seed * 6.2831853;
      d.xz = tang * 1.0 * sin(ph + t * 4.2);
      d.y = 0.25 * cos(ph * 1.2 + t * 4.0);
    } else if (style < 5.5) {
      // starlight cascade: rain in from the crown
      d.xz = radial * 0.18;
      d.y = 1.45 + 0.45 * fract(seed * 6.77);
    } else {
      // snow dream: gather softly out of the air
      float ph = seed * 6.2831853;
      d.xz = radial * 0.45 + tang * 0.2 * sin(ph + t * 2.4);
      d.y = 0.5 + 0.2 * sin(ph);
    }
    return d;
  }

  vec3 idleField(float style, vec3 p, float seed) {
    vec2 radial = radialOf(p);
    vec2 tang = vec2(-radial.y, radial.x);
    float ang = atan(p.z, p.x);
    float hN = clamp((p.y - BASE_Y) / HEIGHT, 0.0, 1.0);
    float edge = clamp(length(p.xz) / 1.6, 0.0, 1.0);
    vec3 d = vec3(0.0);

    if (style < 0.5) {
      // golden spiral: slow living swirl, embers rising
      float ph = uTime * 0.5 + hN * 3.2 + seed * 6.2831853;
      d.xz = tang * sin(ph) * 0.04 * (0.4 + hN * 0.8);
      d.y = sin(uTime * 0.7 + seed * 12.0) * 0.018 * (0.4 + hN);
    } else if (style < 1.5) {
      // frost crystal: held breath, sharp glints
      float glint = pow(0.5 + 0.5 * sin(uTime * 1.7 + seed * 25.0), 8.0);
      d.xz = radial * glint * 0.03;
      d.y = glint * 0.022 + sin(uTime * 9.0 + seed * 40.0) * 0.004;
    } else if (style < 2.5) {
      // prism lattice: electric tension between nodes
      float wave = sin(uTime * 2.0 + hN * 10.0 + seed * 3.0);
      d.y = wave * 0.025;
      d.xz = tang * sin(uTime * 1.6 + hN * 6.0 + seed * 2.0) * 0.016;
    } else if (style < 3.5) {
      // classic pine: branches swaying in the wind
      float swing = sin(uTime * 0.9 + ang * 2.0 + hN * 2.0);
      d.xz = vec2(swing, swing * 0.45) * 0.02 * (0.4 + edge);
      d.y = abs(swing) * 0.008;
    } else if (style < 4.5) {
      // ribbon waltz: a travelling wave up the ribbons
      float ph = uTime * 1.4 - hN * 6.5 + seed * 0.9;
      d.xz = tang * sin(ph) * 0.035 * (0.5 + 0.5 * hN);
      d.y = cos(ph) * 0.012;
    } else if (style < 5.5) {
      // starlight cascade: shimmering downward trickle
      float ph = uTime * 1.6 - hN * 9.0 + seed * 0.7;
      d.y = sin(ph) * 0.028 - 0.014;
      d.xz = tang * sin(ph * 0.7) * 0.012;
    } else {
      // snow dream: slow floating snowfall
      float ph = uTime * 0.35 + seed * 6.2831853;
      d.x = sin(ph) * 0.035;
      d.z = cos(ph * 0.8) * 0.028;
      d.y = sin(ph * 0.6) * 0.03;
    }
    return d;
  }

  void main() {
    float span = ${MORPH_SPAN.toFixed(2)};
    float rawT = clamp((uProgress - aDelay * (1.0 - span)) / span, 0.0, 1.0);
    float t = rawT * rawT * rawT * (rawT * (rawT * 6.0 - 15.0) + 10.0);

    float isStar = step(0.5, aTag);
    float starMask = mix(1.0, 0.3, isStar);

    vec3 pos = mix(aStart, aEnd, t);
    vec3 col = mix(aColorStart, aColorEnd, t);
    float size = mix(aSizeStart, aSizeEnd, t);
    float alpha = mix(aAlphaStart, aAlphaEnd, t);

    float env = sin(t * PI);
    vec3 flight = exitField(uExitStyle, aStart, t, aSeed) * (1.0 - t)
                + enterField(uEnterStyle, aEnd, t, aSeed) * t;
    pos += flight * env * uMotionScale * starMask;

    pos += idleField(uIdleStyle, pos, aSeed) * uIdleMix * uMotionScale * starMask;

    vec3 tint = mix(uTintA, uTintB, t);
    col += tint * env * 0.45 * uMotionScale;
    alpha *= 1.0 + env * 0.3 * uMotionScale;
    size *= 1.0 + env * 0.22 * uMotionScale;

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

// Field helpers write into a shared scratch array to avoid per-particle allocations.
// The math must stay in lockstep with the GLSL versions above.
const OUT = [0, 0, 0];

function exitField(style, x, y, z, t, seed) {
  if (style < 0.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU + t * 4.2;
    const rMul = 0.72 + 0.26 * Math.sin(ph);
    const tMul = 1.05 + 0.4 * Math.cos(ph * 1.3);
    const hN = Math.min(1, Math.max(0, (y - BASE_Y) / HEIGHT));
    OUT[0] = nx * rMul - nz * tMul;
    OUT[1] = (0.2 + 0.6 * frac(seed * 7.13)) * Math.sin(t * 2.6 + seed * TAU) + 0.25 + hN * 0.45;
    OUT[2] = nz * rMul + nx * tMul;
  } else if (style < 1.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ang = Math.atan2(z, x);
    const qa = Math.floor(ang / ANGLE_6 + 0.5) * ANGLE_6;
    const shard = frac(seed * 5.71);
    const len = (0.7 + 1.1 * shard) * (0.55 + 0.45 * Math.sin(t * 3.1));
    OUT[0] = Math.cos(qa) * len + nx * 0.5;
    OUT[1] = (frac(seed * 3.37) - 0.5) * 1.2 + 0.12;
    OUT[2] = Math.sin(qa) * len + nz * 0.5;
  } else if (style < 2.5) {
    const ang = Math.atan2(z, x);
    const qa = Math.floor(ang / ANGLE_4) * ANGLE_4 + QUARTER;
    const node = frac(seed * 11.0) >= 0.78 ? 1 : 0;
    const len = 0.8 + 0.9 * node;
    OUT[0] = Math.cos(qa) * len;
    OUT[1] = (frac(seed * 6.19) - 0.5) * 1.3 + 0.2;
    OUT[2] = Math.sin(qa) * len;
  } else if (style < 3.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const rMul = 0.3 + 0.18 * Math.sin(ph + t * 5.0);
    const tMul = 0.25 * Math.cos(ph * 1.7);
    OUT[0] = nx * rMul - nz * tMul;
    OUT[1] = -1.25 - 0.6 * frac(seed * 9.7) + 0.22 * Math.sin(ph + t * 3.2);
    OUT[2] = nz * rMul + nx * tMul;
  } else if (style < 4.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const tMul = 1.25 + 0.5 * Math.sin(ph + t * 3.4);
    OUT[0] = -nz * tMul + nx * 0.3;
    OUT[1] = 0.3 * Math.sin(ph * 1.4 + t * 5.0) + 0.12 * Math.sin(t * 2.2);
    OUT[2] = nx * tMul + nz * 0.3;
  } else if (style < 5.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const rMul = 0.2 + 0.14 * Math.sin(ph + t * 4.0);
    OUT[0] = nx * rMul + nz * 0.16;
    OUT[1] = -1.55 - 0.9 * frac(seed * 7.77);
    OUT[2] = nz * rMul - nx * 0.16;
  } else {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const rMul = 0.5 + 0.2 * Math.sin(t * 3.0);
    const tMul = 0.4 * Math.sin(ph + t * 2.0);
    OUT[0] = nx * rMul - nz * tMul;
    OUT[1] = 0.75 + 0.4 * frac(seed * 5.31) + 0.2 * Math.sin(ph);
    OUT[2] = nz * rMul + nx * tMul;
  }
  return OUT;
}

function enterField(style, x, y, z, t, seed) {
  if (style < 0.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const tMul = 1.15 + 0.5 * Math.sin(ph + t * 3.8);
    OUT[0] = -nz * tMul - nx * 0.35;
    OUT[1] = 0.35 * Math.sin(ph * 1.3 + t * 3.2) + 0.2;
    OUT[2] = nx * tMul - nz * 0.35;
  } else if (style < 1.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ang = Math.atan2(z, x);
    const qa = Math.floor(ang / ANGLE_6 + 0.5) * ANGLE_6;
    const len = 0.7 + 0.7 * frac(seed * 8.33);
    OUT[0] = Math.cos(qa) * len + nx * 0.45;
    OUT[1] = (0.45 + 0.45 * Math.sin(t * 2.1)) * (frac(seed * 4.91) - 0.25);
    OUT[2] = Math.sin(qa) * len + nz * 0.45;
  } else if (style < 2.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ang = Math.atan2(z, x);
    const qa = Math.floor(ang / ANGLE_4) * ANGLE_4 + QUARTER;
    const len = 0.9 * (0.35 + 0.65 * Math.sin(t * 2.6));
    OUT[0] = Math.cos(qa) * len - nx * 0.2;
    OUT[1] = (frac(seed * 7.31) - 0.5) * 0.6 + 0.3;
    OUT[2] = Math.sin(qa) * len - nz * 0.2;
  } else if (style < 3.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const tMul = 0.14 * Math.sin(ph + t * 2.2);
    OUT[0] = nx * 0.18 - nz * tMul;
    OUT[1] = 1.2 + 0.25 * Math.sin(ph);
    OUT[2] = nz * 0.18 + nx * tMul;
  } else if (style < 4.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const tMul = Math.sin(ph + t * 4.2);
    OUT[0] = -nz * tMul;
    OUT[1] = 0.25 * Math.cos(ph * 1.2 + t * 4.0);
    OUT[2] = nx * tMul;
  } else if (style < 5.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    OUT[0] = nx * 0.18;
    OUT[1] = 1.45 + 0.45 * frac(seed * 6.77);
    OUT[2] = nz * 0.18;
  } else {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const ph = seed * TAU;
    const tMul = 0.2 * Math.sin(ph + t * 2.4);
    OUT[0] = nx * 0.45 - nz * tMul;
    OUT[1] = 0.5 + 0.2 * Math.sin(ph);
    OUT[2] = nz * 0.45 + nx * tMul;
  }
  return OUT;
}

function idleField(style, x, y, z, time, seed) {
  if (style < 0.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const hN = Math.min(1, Math.max(0, (y - BASE_Y) / HEIGHT));
    const ph = time * 0.5 + hN * 3.2 + seed * TAU;
    const tMul = Math.sin(ph) * 0.04 * (0.4 + hN * 0.8);
    OUT[0] = -nz * tMul;
    OUT[1] = Math.sin(time * 0.7 + seed * 12.0) * 0.018 * (0.4 + hN);
    OUT[2] = nx * tMul;
  } else if (style < 1.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const glint = Math.pow(0.5 + 0.5 * Math.sin(time * 1.7 + seed * 25.0), 8);
    OUT[0] = nx * glint * 0.03;
    OUT[1] = glint * 0.022 + Math.sin(time * 9.0 + seed * 40.0) * 0.004;
    OUT[2] = nz * glint * 0.03;
  } else if (style < 2.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const hN = Math.min(1, Math.max(0, (y - BASE_Y) / HEIGHT));
    const wave = Math.sin(time * 2.0 + hN * 10.0 + seed * 3.0);
    const tMul = Math.sin(time * 1.6 + hN * 6.0 + seed * 2.0) * 0.016;
    OUT[0] = -nz * tMul;
    OUT[1] = wave * 0.025;
    OUT[2] = nx * tMul;
  } else if (style < 3.5) {
    const ang = Math.atan2(z, x);
    const hN = Math.min(1, Math.max(0, (y - BASE_Y) / HEIGHT));
    const edge = Math.min(1, Math.sqrt(x * x + z * z) / 1.6);
    const swing = Math.sin(time * 0.9 + ang * 2.0 + hN * 2.0);
    const amt = 0.02 * (0.4 + edge);
    OUT[0] = swing * amt;
    OUT[1] = Math.abs(swing) * 0.008;
    OUT[2] = swing * 0.45 * amt;
  } else if (style < 4.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const hN = Math.min(1, Math.max(0, (y - BASE_Y) / HEIGHT));
    const ph = time * 1.4 - hN * 6.5 + seed * 0.9;
    const tMul = Math.sin(ph) * 0.035 * (0.5 + 0.5 * hN);
    OUT[0] = -nz * tMul;
    OUT[1] = Math.cos(ph) * 0.012;
    OUT[2] = nx * tMul;
  } else if (style < 5.5) {
    const rx = x + 0.0001;
    const rz = z + 0.0001;
    const rl = Math.sqrt(rx * rx + rz * rz);
    const nx = rx / rl;
    const nz = rz / rl;
    const hN = Math.min(1, Math.max(0, (y - BASE_Y) / HEIGHT));
    const ph = time * 1.6 - hN * 9.0 + seed * 0.7;
    const tMul = Math.sin(ph * 0.7) * 0.012;
    OUT[0] = -nz * tMul;
    OUT[1] = Math.sin(ph) * 0.028 - 0.014;
    OUT[2] = nx * tMul;
  } else {
    const ph = time * 0.35 + seed * TAU;
    OUT[0] = Math.sin(ph) * 0.035;
    OUT[1] = Math.sin(ph * 0.6) * 0.03;
    OUT[2] = Math.cos(ph * 0.8) * 0.028;
  }
  return OUT;
}

export class ParticleSystem {
  constructor({ count, pixelRatio = 1, mobile = false }) {
    this.count = count;
    this.mobile = mobile;
    this.geometry = new THREE.BufferGeometry();
    this.morphing = false;

    const attr = (name, size, usage = THREE.DynamicDrawUsage) => {
      const a = new THREE.BufferAttribute(new Float32Array(count * size), size);
      a.setUsage(usage);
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
      seed: attr('aSeed', 1, THREE.StaticDrawUsage),
      phase: attr('aPhase', 1, THREE.StaticDrawUsage),
      tag: attr('aTag', 1, THREE.StaticDrawUsage),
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
      uExitStyle: { value: 0 },
      uEnterStyle: { value: 0 },
      uIdleStyle: { value: 0 },
      uIdleMix: { value: 0 },
      uMotionScale: { value: 1 },
      uTintA: { value: new THREE.Color(0, 0, 0) },
      uTintB: { value: new THREE.Color(0, 0, 0) },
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
    this.matchCache = new WeakMap();
  }

  setSizeScale(scale) {
    this.shared.uSizeScale.value = scale;
  }

  setPixelRatio(ratio) {
    this.shared.uPixelRatio.value = ratio;
  }

  setMotionScale(scale) {
    this.shared.uMotionScale.value = scale;
  }

  setTransition({ exitStyle, enterStyle, idleStyle, tintA, tintB }) {
    const s = this.shared;
    s.uExitStyle.value = exitStyle;
    s.uEnterStyle.value = enterStyle;
    s.uIdleStyle.value = idleStyle;
    if (tintA) s.uTintA.value.setRGB(tintA[0], tintA[1], tintA[2]);
    if (tintB) s.uTintB.value.setRGB(tintB[0], tintB[1], tintB[2]);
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

  _writeEnd(tree, order = null) {
    const count = this.count;
    const pos = this.attrs.end.array;
    const col = this.attrs.colorEnd.array;
    const size = this.attrs.sizeEnd.array;
    const alpha = this.attrs.alphaEnd.array;

    if (!order) {
      pos.set(tree.positions);
      col.set(tree.colors);
      size.set(tree.sizes);
      alpha.set(tree.alphas);
    } else {
      const srcPos = tree.positions;
      const srcCol = tree.colors;
      const srcSize = tree.sizes;
      const srcAlpha = tree.alphas;
      for (let i = 0; i < count; i++) {
        const j = order[i];
        const i3 = i * 3;
        const j3 = j * 3;
        pos[i3] = srcPos[j3];
        pos[i3 + 1] = srcPos[j3 + 1];
        pos[i3 + 2] = srcPos[j3 + 2];
        col[i3] = srcCol[j3];
        col[i3 + 1] = srcCol[j3 + 1];
        col[i3 + 2] = srcCol[j3 + 2];
        size[i] = srcSize[j];
        alpha[i] = srcAlpha[j];
      }
    }

    this.attrs.end.needsUpdate = true;
    this.attrs.colorEnd.needsUpdate = true;
    this.attrs.sizeEnd.needsUpdate = true;
    this.attrs.alphaEnd.needsUpdate = true;
  }

  prepareIntro(cloud, tree, style) {
    this._writeStart(cloud);
    this._writeEnd(tree);
    this.attrs.tag.array.set(tree.tags);
    this.attrs.tag.needsUpdate = true;
    this.randomizeDelays(tree, style, 0.85);
    this.shared.uProgress.value = 0;
    this.shared.uStarGlow.value = 0;
    this.shared.uIdleMix.value = 0;
    this._markAll();
  }

  randomizeDelays(tree, style, spread = 0.5) {
    const count = this.count;
    const arr = this.attrs.delay.array;
    const pos = tree ? tree.positions : null;

    for (let i = 0; i < count; i++) {
      let base = Math.random() * 0.85;
      if (pos) {
        const i3 = i * 3;
        if (style === 0 || style === 4) {
          const a = (Math.atan2(pos[i3 + 2], pos[i3]) + PI) / TAU;
          base = 0.12 + a * 0.66;
        } else if (style === 1) {
          const r = Math.min(1, Math.hypot(pos[i3], pos[i3 + 2]) / 1.6);
          base = 0.12 + (1 - r) * 0.6;
        } else if (style === 2 || style === 3) {
          const hN = clamp01((pos[i3 + 1] - BASE_Y) / HEIGHT);
          base = 0.1 + hN * 0.7;
        } else if (style === 5) {
          const hN = clamp01((pos[i3 + 1] - BASE_Y) / HEIGHT);
          base = 0.1 + (1 - hN) * 0.7;
        }
      }
      arr[i] = Math.min(0.95, base * spread + Math.random() * 0.05);
    }
    this.attrs.delay.needsUpdate = true;
  }

  _targetOrder(tree) {
    const cached = this.matchCache.get(tree);
    if (cached) return cached;

    const count = this.count;
    const tags = this.attrs.tag.array;
    const target = tree.positions;
    let starCount = 0;
    while (starCount < count && tags[starCount] > 0.5) starCount++;

    const bodyCount = count - starCount;
    const keys = new Float32Array(bodyCount);
    const order = new Array(bodyCount);
    for (let k = 0; k < bodyCount; k++) {
      const j3 = (k + starCount) * 3;
      const band = Math.min(
        47,
        Math.max(0, Math.floor(((target[j3 + 1] - BASE_Y) / HEIGHT) * 48))
      );
      keys[k] = band * 128 + (Math.atan2(target[j3 + 2], target[j3]) + PI) / TAU;
      order[k] = k + starCount;
    }
    order.sort((a, b) => keys[a - starCount] - keys[b - starCount]);

    const cachedOrder = { starCount, order };
    this.matchCache.set(tree, cachedOrder);
    return cachedOrder;
  }

  _buildOrder(tree) {
    const count = this.count;
    const tags = this.attrs.tag.array;
    const start = this.attrs.start.array;
    const order = new Uint32Array(count);

    const { starCount, order: dstOrder } = this._targetOrder(tree);
    for (let i = 0; i < starCount; i++) order[i] = i;

    const bodyCount = count - starCount;
    if (bodyCount <= 0) return order;

    const srcKeys = new Float32Array(bodyCount);
    const srcOrder = new Array(bodyCount);
    for (let k = 0; k < bodyCount; k++) {
      const i3 = (k + starCount) * 3;
      const band = Math.min(47, Math.max(0, Math.floor(((start[i3 + 1] - BASE_Y) / HEIGHT) * 48)));
      srcKeys[k] = band * 128 + (Math.atan2(start[i3 + 2], start[i3]) + PI) / TAU;
      srcOrder[k] = k;
    }
    srcOrder.sort((a, b) => srcKeys[a] - srcKeys[b]);

    for (let k = 0; k < bodyCount; k++) {
      order[srcOrder[k] + starCount] = dstOrder[k];
    }
    return order;
  }

  snapshotAsStart() {
    const settled =
      this.shared.uProgress.value >= 0.999999 &&
      this.shared.uHoverStrength.value < 1e-3 &&
      this.shared.uBurstStrength.value < 1e-3;
    if (settled) this._snapshotSettled();
    else this._snapshotFull();
  }

  // When a morph has settled (progress = 1) every particle's t is 1 and the
  // exit/enter fields vanish (env = sin(pi) = 0), so the visible state is
  // simply aEnd + idle. Copy that back into the start buffers directly.
  _snapshotSettled() {
    const { uIdleMix, uIdleStyle, uMotionScale, uTime } = this.shared;
    const idleMix = uIdleMix.value;

    this.attrs.start.array.set(this.attrs.end.array);
    this.attrs.colorStart.array.set(this.attrs.colorEnd.array);
    this.attrs.sizeStart.array.set(this.attrs.sizeEnd.array);
    this.attrs.alphaStart.array.set(this.attrs.alphaEnd.array);

    if (idleMix > 0.0001) {
      const idleStyle = uIdleStyle.value;
      const motion = uMotionScale.value;
      const time = uTime.value;
      const start = this.attrs.start.array;
      const seeds = this.attrs.seed.array;
      const tags = this.attrs.tag.array;

      for (let i = 0; i < this.count; i++) {
        const i3 = i * 3;
        idleField(idleStyle, start[i3], start[i3 + 1], start[i3 + 2], time, seeds[i]);
        const k = idleMix * motion * (tags[i] > 0.5 ? 0.3 : 1);
        start[i3] += OUT[0] * k;
        start[i3 + 1] += OUT[1] * k;
        start[i3 + 2] += OUT[2] * k;
      }
    }

    this.attrs.start.needsUpdate = true;
    this.attrs.colorStart.needsUpdate = true;
    this.attrs.sizeStart.needsUpdate = true;
    this.attrs.alphaStart.needsUpdate = true;

    if (import.meta.env.DEV) this._devCheckSettled();
  }

  _devCheckSettled() {
    const { uProgress, uIdleMix, uIdleStyle, uMotionScale, uTime } = this.shared;
    const span = MORPH_SPAN;
    const start = this.attrs.start.array;
    const end = this.attrs.end.array;
    const seeds = this.attrs.seed.array;
    const tags = this.attrs.tag.array;
    const delays = this.attrs.delay.array;
    const idleMix = uIdleMix.value;
    let maxErr = 0;

    for (let s = 0; s < 200; s++) {
      const i = (s * 7919) % this.count;
      const i3 = i * 3;
      const rawT = Math.min(1, Math.max(0, (uProgress.value - delays[i] * (1 - span)) / span));
      maxErr = Math.max(maxErr, 1 - rawT);

      const starMask = tags[i] > 0.5 ? 0.3 : 1;
      let fx = end[i3];
      let fy = end[i3 + 1];
      let fz = end[i3 + 2];
      if (idleMix > 0.0001) {
        idleField(uIdleStyle.value, fx, fy, fz, uTime.value, seeds[i]);
        const k = idleMix * uMotionScale.value * starMask;
        fx += OUT[0] * k;
        fy += OUT[1] * k;
        fz += OUT[2] * k;
      }
      maxErr = Math.max(
        maxErr,
        Math.abs(start[i3] - fx),
        Math.abs(start[i3 + 1] - fy),
        Math.abs(start[i3 + 2] - fz)
      );
    }

    if (maxErr > 1e-4) console.error('snapshotSettled mismatch vs full formula:', maxErr);
  }

  _snapshotFull() {
    const {
      uProgress,
      uTime,
      uHover,
      uHoverStrength,
      uBurst,
      uBurstStrength,
      uExitStyle,
      uEnterStyle,
      uIdleStyle,
      uIdleMix,
      uMotionScale,
    } = this.shared;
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
    const exitStyle = uExitStyle.value;
    const enterStyle = uEnterStyle.value;
    const idleStyle = uIdleStyle.value;
    const idleMix = uIdleMix.value;
    const motion = uMotionScale.value;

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
    const tags = this.attrs.tag.array;
    const span = MORPH_SPAN;

    for (let i = 0; i < this.count; i++) {
      let rawT = (global - delays[i] * (1 - span)) / span;
      rawT = Math.min(1, Math.max(0, rawT));
      const t = rawT * rawT * rawT * (rawT * (rawT * 6 - 15) + 10);

      const i3 = i * 3;
      const sx = start[i3];
      const sy = start[i3 + 1];
      const sz = start[i3 + 2];
      const ex = end[i3];
      const ey = end[i3 + 1];
      const ez = end[i3 + 2];

      let x = sx + (ex - sx) * t;
      let y = sy + (ey - sy) * t;
      let z = sz + (ez - sz) * t;

      const seed = seeds[i];
      const starMask = tags[i] > 0.5 ? 0.3 : 1;
      const env = Math.sin(t * PI);

      if (env > 1e-6) {
        exitField(exitStyle, sx, sy, sz, t, seed);
        const dax = OUT[0];
        const day = OUT[1];
        const daz = OUT[2];
        enterField(enterStyle, ex, ey, ez, t, seed);
        const k = env * motion * starMask;
        x += (dax * (1 - t) + OUT[0] * t) * k;
        y += (day * (1 - t) + OUT[1] * t) * k;
        z += (daz * (1 - t) + OUT[2] * t) * k;
      }

      if (idleMix > 0.0001) {
        idleField(idleStyle, x, y, z, time, seed);
        const k = idleMix * motion * starMask;
        x += OUT[0] * k;
        y += OUT[1] * k;
        z += OUT[2] * k;
      }

      if (hs > 0.001) {
        let dx = x - hx;
        let dy = y - hy;
        let dz = z - hz;
        const hd = Math.max(Math.hypot(dx, dy, dz), 0.001);
        const infl = (1 - smoothstepInverted(hd, 0, 1.4)) * hs * 0.32;
        x += (dx / hd) * infl;
        y += (dy / hd) * infl;
        z += (dz / hd) * infl;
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

  beginMorph(tree, enterStyle) {
    this.snapshotAsStart();
    const order = this._buildOrder(tree);
    this._writeEnd(tree, order);
    this.randomizeDelays(tree, enterStyle);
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