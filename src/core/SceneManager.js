import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export class SceneManager {
  constructor(container, quality) {
    this.container = container;
    this.quality = quality;

    const renderer = new THREE.WebGLRenderer({
      antialias: !quality.mobile,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.dpr = Math.min(window.devicePixelRatio || 1, quality.dprCap);
    renderer.setPixelRatio(this.dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', '七种形态的粒子圣诞树');
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#04050e');

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
    this.camera.position.set(0, 0.72, 9.4);
    this.camera.lookAt(0, 0.3, 0);
    this.dist = 9.4;

    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(window.innerWidth, window.innerHeight);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      quality.mobile ? 0.62 : 0.72,
      0.55,
      0.38,
    );

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.loop = null;
    this.onResize = null;
    this.paused = false;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this._resizeScheduled = false;
    this._composerTimer = 0;
    this._composerSized = this.width > 0 && this.height > 0;

    this._handleResize = this.resize.bind(this);
    window.addEventListener('resize', this._handleResize);

    this.placeCamera();
  }

  placeCamera() {
    const aspect = window.innerWidth / window.innerHeight;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    const dist = Math.max(9.4, 2.02 / (Math.tan(halfFov) * aspect));
    this.dist = dist;
    this.camera.position.set(0, 0.72, dist);
    this.camera.lookAt(0, 0.3, 0);
  }

  setDprCap(cap) {
    this.quality.dprCap = cap;
    this._applyResize(true);
  }

  resize() {
    if (this._resizeScheduled) return;
    this._resizeScheduled = true;
    requestAnimationFrame(() => {
      this._resizeScheduled = false;
      this._applyResize();
    });
  }

  _applyResize(force = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.dprCap);
    if (!force && w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.placeCamera();
    this.camera.updateProjectionMatrix();
    this.onResize?.(dpr, this.dist);

    // Render target reallocation is the expensive part; defer it until the
    // viewport has stopped changing (e.g. mobile address bar collapse).
    // The first valid size must apply immediately, though: a zero-sized
    // composer renders nothing and spams GL framebuffer warnings.
    const firstValid = !this._composerSized && w > 0 && h > 0;
    if (force || firstValid) {
      clearTimeout(this._composerTimer);
      if (w > 0 && h > 0) {
        this._composerSized = true;
        this.composer.setPixelRatio(dpr);
        this.composer.setSize(w, h);
      }
      return;
    }

    clearTimeout(this._composerTimer);
    this._composerTimer = setTimeout(() => {
      this.composer.setPixelRatio(this.dpr);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }, 150);
  }

  setLoop(fn) {
    this.loop = fn;
  }

  // Stops drawing the main viewport while a modal capture renderer is active;
  // the simulation loop keeps running so the shared scene stays alive.
  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  start() {
    this.renderer.setAnimationLoop(() => {
      this.timer.update();
      const dt = Math.min(this.timer.getDelta(), 0.05);
      const time = this.timer.getElapsed();
      this.loop?.(dt, time);
      if (!this.paused) this.composer.render();
    });
  }
}
