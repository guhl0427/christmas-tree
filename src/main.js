import './style.css';
import { SceneManager } from './core/SceneManager.js';
import { ParticleSystem } from './core/ParticleSystem.js';
import { MorphController } from './core/MorphController.js';
import { Interaction } from './core/Interaction.js';
import { Background } from './background/Background.js';
import { Controls } from './ui/Controls.js';
import { TREES, detectQuality } from './config.js';
import { BUILDERS } from './trees/index.js';
import { createIntroCloud } from './trees/helpers.js';

const stage = document.querySelector('#stage');
const quality = detectQuality();

let sceneMgr;
let bg;
let ps;
let morph;
let interaction;
let controls;

function showFatal(error) {
  const boot = document.querySelector('#boot');
  if (boot) {
    boot.classList.remove('done');
    const inner = boot.querySelector('.boot__inner');
    if (inner) {
      inner.innerHTML = `
        <div class="boot__title">Christmas <em>Tree</em></div>
        <div class="boot__line"></div>
        <div class="boot__error">场景未能点亮。<br/>请确认浏览器已开启 WebGL，并尝试刷新页面。</div>
      `;
    }
  }
  console.error(error);
}

function remainingOrder(length) {
  const order = [];
  for (let d = 1; order.length < length - 1; d++) {
    if (d < length) order.push(d);
    if (length - d > 0 && order.length < length - 1) order.push(length - d);
  }
  return order;
}

function buildRemainingTrees(trees, count) {
  const queue = remainingOrder(trees.length);
  const schedule = window.requestIdleCallback
    ? (fn) => window.requestIdleCallback(fn, { timeout: 200 })
    : (fn) => setTimeout(fn, 80);

  const buildNext = () => {
    const index = queue.shift();
    if (index === undefined) return;
    if (!trees[index]) trees[index] = BUILDERS[index](count);
    if (queue.length) schedule(buildNext);
  };
  schedule(buildNext);
}

async function buildParticles() {
  await new Promise((resolve) => requestAnimationFrame(resolve));

  // Only the first tree blocks the first light; the rest are built in the
  // background and fall back to a synchronous build if navigated to early.
  const trees = new Array(TREES.length);
  trees[0] = BUILDERS[0](quality.count);
  const ensureTree = (index) => {
    if (!trees[index]) trees[index] = BUILDERS[index](quality.count);
    return trees[index];
  };
  let bgBuildStarted = false;

  ps = new ParticleSystem({
    count: quality.count,
    pixelRatio: sceneMgr.dpr,
    mobile: quality.mobile,
  });
  ps.setSizeScale((sceneMgr.dist / 9.4) * (quality.mobile ? 1.04 : 1));
  sceneMgr.treeGroup.add(ps.group);

  morph = new MorphController({
    particleSystem: ps,
    trees,
    metas: TREES,
    reducedMotion: quality.reducedMotion,
    ensureTree,
  });

  interaction = new Interaction({
    dom: sceneMgr.renderer.domElement,
    treeGroup: sceneMgr.treeGroup,
    camera: sceneMgr.camera,
    particleSystem: ps,
    onPrev: () => step(-1),
    onNext: () => step(1),
    reducedMotion: quality.reducedMotion,
  });

  morph.intro(createIntroCloud(quality.count));
  morph.onSettled = () => {
    if (bgBuildStarted) return;
    bgBuildStarted = true;
    buildRemainingTrees(trees, quality.count);
  };
  controls.ready();

  if (import.meta.env.DEV) {
    window.__noel = { sceneMgr, bg, ps, morph, interaction, controls, trees };
  }
}

function step(dir) {
  if (!morph) return;
  const changed = dir < 0 ? morph.prev() : morph.next();
  if (changed) controls.setTree(morph.index, TREES[morph.index]);
}

function init() {
  try {
    sceneMgr = new SceneManager(stage, quality);
    bg = new Background(sceneMgr.scene, quality);
    controls = new Controls({
      onPrev: () => step(-1),
      onNext: () => step(1),
      reducedMotion: quality.reducedMotion,
    });
    controls.setTree(0, TREES[0]);

    sceneMgr.onResize = (dpr, dist) => {
      ps?.setPixelRatio(dpr);
      if (ps) ps.setSizeScale((dist / 9.4) * (quality.mobile ? 1.04 : 1));
      bg.setPixelRatio(dpr);
      interaction?.invalidate();
    };

    sceneMgr.setLoop((dt, time) => {
      ps?.update(dt, time);
      interaction?.update(dt);
      bg.update(dt, time);
    });

    sceneMgr.start();

    buildParticles().catch((error) => {
      console.error(error);
      if (controls) controls.showError(error);
      else showFatal(error);
    });
  } catch (error) {
    showFatal(error);
  }
}

init();