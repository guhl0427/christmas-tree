import * as THREE from 'three';

const linear = (hex) => {
  const c = new THREE.Color(hex).convertSRGBToLinear();
  return new THREE.Vector3(c.r, c.g, c.b);
};

const backdropVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const backdropFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 uv = vUv;

    vec3 low = vec3(0.0006, 0.001, 0.0024);
    vec3 mid = vec3(0.0022, 0.0042, 0.0115);
    vec3 high = vec3(0.0012, 0.0016, 0.0052);
    vec3 col = mix(low, mid, smoothstep(0.0, 0.6, uv.y));
    col = mix(col, high, smoothstep(0.6, 1.0, uv.y));

    float veil = smoothstep(0.8, 0.0, distance(uv, vec2(0.5, 0.82)));
    col += vec3(0.006, 0.003, 0.012) * veil;

    float n = noise(uv * vec2(5.0, 3.0) + vec2(uTime * 0.006, uTime * 0.002));
    n *= noise(uv * vec2(9.0, 6.0) - vec2(uTime * 0.004, 0.0));
    col += vec3(0.003, 0.006, 0.012) * n * smoothstep(0.2, 0.9, uv.y);

    float horizon = smoothstep(0.34, 0.0, abs(uv.y - 0.32));
    col += vec3(0.005, 0.008, 0.016) * horizon * (0.6 + 0.4 * noise(uv * 4.0));

    float center = smoothstep(0.6, 0.0, distance(uv, vec2(0.5, 0.44)));
    col += vec3(0.004, 0.006, 0.012) * center;

    float vig = smoothstep(0.98, 0.3, distance(uv, vec2(0.5, 0.5)));
    col *= 0.45 + 0.55 * vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const starsVertex = /* glsl */ `
  uniform float uTime;
  uniform float uDpr;
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uDpr * (26.0 / max(2.0, -mv.z)), 0.5, 9.0);
    float tw = 0.5 + 0.5 * sin(uTime * (0.35 + aPhase * 1.4) + aPhase * 6.2831853);
    vAlpha = 0.35 + 0.55 * tw;
    vColor = aColor;
  }
`;

const starsFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.2);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const snowVertex = /* glsl */ `
  uniform float uTime;
  uniform float uDpr;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float range = 13.0;
    float fall = mod(position.y - uTime * aSpeed, range);
    float y = fall - 4.6;
    float sway = sin(uTime * (0.16 + aPhase * 0.22) + aPhase * 6.2831853) * (0.35 + aPhase * 0.55);
    vec4 mv = modelViewMatrix * vec4(position.x + sway, y, position.z, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uDpr * (14.0 / max(1.0, -mv.z)), 0.5, 12.0);
    float edge = smoothstep(0.0, 1.4, fall) * (1.0 - smoothstep(range - 2.2, range, fall));
    float shimmer = 0.55 + 0.45 * sin(uTime * (0.5 + aPhase) + aPhase * 12.0);
    vAlpha = (0.16 + 0.28 * shimmer) * edge;
    vColor = aColor;
  }
`;

const snowFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 1.7);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const mistVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const mistFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    float drift = 0.04 * sin(uTime * 0.05 + uPhase) + 0.018 * sin(uTime * 0.021 + uPhase * 3.1);
    vec2 p = vec2(vUv.x + drift, vUv.y * 1.08);
    float d = distance(p, vec2(0.5, 0.44));
    float a = smoothstep(0.52, 0.04, d);
    a = pow(a, 1.7) * uOpacity;
    a *= 0.72 + 0.28 * sin(vUv.x * 7.0 + uTime * 0.06 + uPhase * 4.0);
    vec3 col = mix(uColorA, uColorB, vUv.y);
    gl_FragColor = vec4(col, a);
  }
`;

const motesVertex = /* glsl */ `
  uniform float uTime;
  uniform float uDpr;
  attribute float aAngle;
  attribute float aRadius;
  attribute float aHeight;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aPhase;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float ang = aAngle + uTime * aSpeed;
    float r = aRadius + sin(uTime * 0.3 + aPhase * 6.2831853) * 0.18;
    vec3 p = vec3(
      cos(ang) * r,
      aHeight + sin(uTime * 0.55 + aPhase * 6.2831853) * 0.5,
      sin(ang) * r * 0.9
    );
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uDpr * (14.0 / max(1.0, -mv.z)), 0.6, 10.0);
    float tw = pow(0.5 + 0.5 * sin(uTime * (0.7 + aPhase * 1.2) + aPhase * 6.2831853), 3.0);
    vAlpha = 0.18 + 0.6 * tw;
    vColor = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.92, 0.72), aPhase);
  }
`;

const motesFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.0);
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const groundVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const groundFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uAccent;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p * vec2(1.0, 0.9));
    vec3 cool = vec3(0.02, 0.036, 0.078);
    vec3 col = cool * exp(-r * r * 1.5) * 0.75;
    float pool = exp(-r * r * 20.0);
    col += uAccent * pool * 0.085;
    float ring = smoothstep(0.02, 0.0, abs(sin(r * 9.5 - uTime * 0.35)));
    col += uAccent * ring * 0.03 * smoothstep(0.8, 0.15, r);
    float a = smoothstep(0.62, 0.03, r) * 0.32 + pool * 0.14;
    gl_FragColor = vec4(col, a);
  }
`;

export class Background {
  constructor(scene, quality) {
    this.scene = scene;
    this.quality = quality;
    this.group = new THREE.Group();
    this.timeUniforms = [];
    this.dprMaterials = [];
    this.accent = linear('#ffcf7a');
    this.accentTarget = this.accent.clone();
    scene.add(this.group);

    const dpr = Math.min(window.devicePixelRatio || 1, quality.dprCap);
    this.dpr = dpr;

    this._backdrop();
    this._stars();
    this._snow();
    this._mist();
    this._motes();
    this._ground();
  }

  _track(material) {
    if (material.uniforms.uTime) this.timeUniforms.push(material.uniforms.uTime);
    if (material.uniforms.uDpr) this.dprMaterials.push(material.uniforms.uDpr);
    return material;
  }

  _backdrop() {
    const material = this._track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: backdropVertex,
        fragmentShader: backdropFragment,
        depthWrite: false,
        depthTest: false,
      }),
    );
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(150, 90), material);
    mesh.position.set(0, 1.5, -32);
    mesh.renderOrder = -20;
    this.group.add(mesh);
  }

  _stars() {
    const n = this.quality.starCount;
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const phases = new Float32Array(n);
    const sizes = new Float32Array(n);
    const cool = linear('#cfe2ff');
    const warm = linear('#ffe0ad');
    const white = linear('#ffffff');

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 92;
      positions[i3 + 1] = -8 + Math.random() * 36;
      positions[i3 + 2] = -38 + Math.random() * 28;
      const roll = Math.random();
      const c = roll < 0.68 ? cool : roll < 0.9 ? white : warm;
      colors[i3] = c.x;
      colors[i3 + 1] = c.y;
      colors[i3 + 2] = c.z;
      phases[i] = Math.random();
      sizes[i] = Math.random() < 0.06 ? 2.2 + Math.random() * 1.2 : 0.55 + Math.random() * 1.5;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = this._track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uDpr: { value: this.dpr } },
        vertexShader: starsVertex,
        fragmentShader: starsFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    const points = new THREE.Points(geometry, material);
    points.renderOrder = -15;
    points.frustumCulled = false;
    this.group.add(points);
  }

  _snow() {
    const n = this.quality.snowCount;
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const speeds = new Float32Array(n);
    const sizes = new Float32Array(n);
    const phases = new Float32Array(n);
    const white = linear('#eef6ff');
    const blue = linear('#bcd8ff');

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 26;
      positions[i3 + 1] = Math.random() * 13;
      positions[i3 + 2] = -8 + Math.random() * 11;
      const c = Math.random() < 0.7 ? white : blue;
      colors[i3] = c.x;
      colors[i3 + 1] = c.y;
      colors[i3 + 2] = c.z;
      speeds[i] = 0.24 + Math.random() * 0.55;
      const bokeh = Math.random() < 0.012;
      sizes[i] = bokeh ? 3.2 + Math.random() * 2.6 : 0.5 + Math.random() * 1.2;
      phases[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const material = this._track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uDpr: { value: this.dpr } },
        vertexShader: snowVertex,
        fragmentShader: snowFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    const points = new THREE.Points(geometry, material);
    points.renderOrder = 4;
    points.frustumCulled = false;
    this.group.add(points);
  }

  _mist() {
    const configs = [
      {
        pos: [-3.6, 0.4, -11.5],
        scale: [30, 10],
        opacity: 0.05,
        phase: 0.4,
        a: '#0b1526',
        b: '#170f24',
      },
      {
        pos: [4.2, -0.4, -13],
        scale: [34, 11],
        opacity: 0.045,
        phase: 2.2,
        a: '#081021',
        b: '#1d122c',
      },
      {
        pos: [0, -1.2, -8.5],
        scale: [26, 7],
        opacity: 0.04,
        phase: 4.1,
        a: '#0d172c',
        b: '#140d22',
      },
    ];

    for (const cfg of configs) {
      const material = this._track(
        new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uPhase: { value: cfg.phase },
            uOpacity: { value: cfg.opacity },
            uColorA: { value: linear(cfg.a) },
            uColorB: { value: linear(cfg.b) },
          },
          vertexShader: mistVertex,
          fragmentShader: mistFragment,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.scale[0], cfg.scale[1]), material);
      mesh.position.set(...cfg.pos);
      mesh.renderOrder = -8;
      this.group.add(mesh);
    }
  }

  _motes() {
    const n = this.quality.moteCount;
    const positions = new Float32Array(n * 3);
    const angles = new Float32Array(n);
    const radii = new Float32Array(n);
    const heights = new Float32Array(n);
    const speeds = new Float32Array(n);
    const sizes = new Float32Array(n);
    const phases = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      angles[i] = Math.random() * Math.PI * 2;
      radii[i] = 2.2 + Math.random() * 1.9;
      heights[i] = -1.4 + Math.random() * 4.0;
      speeds[i] = (0.04 + Math.random() * 0.1) * (Math.random() < 0.5 ? -1 : 1);
      sizes[i] = 1.0 + Math.random() * 2.2;
      phases[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geometry.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
    geometry.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const material = this._track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uDpr: { value: this.dpr } },
        vertexShader: motesVertex,
        fragmentShader: motesFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 3;
    this.group.add(points);
  }

  _ground() {
    const material = this._track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uAccent: { value: this.accent } },
        vertexShader: groundVertex,
        fragmentShader: groundFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, -2.05, 1);
    mesh.renderOrder = -6;
    this.group.add(mesh);
  }

  setAccent(hex) {
    const next = linear(hex);
    this.accentTarget.set(next.x, next.y, next.z);
  }

  setPixelRatio(dpr) {
    for (const u of this.dprMaterials) u.value = dpr;
  }

  update(dt, time) {
    for (const u of this.timeUniforms) u.value = time;
    this.accent.lerp(this.accentTarget, Math.min(1, dt * 2.2));
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
    this.timeUniforms.length = 0;
    this.dprMaterials.length = 0;
  }
}
