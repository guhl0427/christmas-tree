import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const PORTRAIT_ASPECT = 9 / 16;
export const PORTRAIT_DISTANCE = 10.6;

// Renders the shared scene through a second, 9:16-framed camera. It owns its
// own GL context so the live page canvas is never resized or blurred by a card
// capture; the main render loop is paused while a card dialog is open.
export class PortraitRenderer {
  constructor(scene, quality) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !quality.mobile,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor('#04050e', 1);

    this.camera = new THREE.PerspectiveCamera(42, PORTRAIT_ASPECT, 0.1, 160);
    this.camera.position.set(0, 0.78, PORTRAIT_DISTANCE);
    this.camera.lookAt(0, 0.36, 0);

    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(1);
    this.composer.addPass(new RenderPass(scene, this.camera));
    this.composer.addPass(
      new UnrealBloomPass(new THREE.Vector2(1, 1), quality.mobile ? 0.62 : 0.72, 0.55, 0.38),
    );
    this.composer.addPass(new OutputPass());

    this.width = 0;
    this.height = 0;
    this.setSize(540, 960);
  }

  setSize(width, height) {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
  }

  render() {
    this.composer.render();
    return this.renderer.domElement;
  }

  dispose() {
    this.composer.dispose();
    this.renderer.dispose();
  }
}
