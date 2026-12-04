import './style.css';
import { SceneManager } from './core/SceneManager.js';
import { ParticleSystem } from './core/ParticleSystem.js';
import { MorphController } from './core/MorphController.js';
import { Interaction } from './core/Interaction.js';
import { Background } from './background/Background.js';
import { Controls } from './ui/Controls.js';
import { showBootError } from './ui/boot.js';
import { QUALITY_LEVELS, TREES, detectQuality, saveQualityLevel } from './config.js';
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
let trees = [];
let currentIndex = 0;

function remainingOrder(length) {
  const order = [];
  for (let d = 1; order.length < length - 1; d++) {
    if (d < length) order.push(d);
    if (length - d > 0 && order.length < length - 1) order.push(length - d);
  }
  return order;
}

function buildRemainingTrees(count) {
  const queue = remainingOrder(TREES.length);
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

function sizeScale() {
  return (sceneMgr.dist / 9.4) * (quality.mobile ? 1.04 : 1);
}

function mountParticles(count) {
  morph?.destroy();
  ps?.dispose();

  // Only the current tree blocks the first light; the rest are built in the
  // background and fall back to a synchronous build if navigated to early.
  trees = new Array(TREES.length);
  trees[currentIndex] = BUILDERS[currentIndex](count);
  const ensureTree = (index) => {
    if (!trees[index]) trees[index] = BUILDERS[index](count);
    return trees[index];
  };

  ps = new ParticleSystem({ count, pixelRatio: sceneMgr.dpr, mobile: quality.mobile });
  ps.setSizeScale(sizeScale());
  sceneMgr.treeGroup.add(ps.group);

  if (interaction) {
    interaction.ps = ps;
  } else {
    interaction = new Interaction({
      dom: sceneMgr.renderer.domElement,
      treeGroup: sceneMgr.treeGroup,
      camera: sceneMgr.camera,
      particleSystem: ps,
      onPrev: () => step(-1),
      onNext: () => step(1),
      reducedMotion: quality.reducedMotion,
    });
  }

  morph = new MorphController({
    particleSystem: ps,
    trees,
    metas: TREES,
    reducedMotion: quality.reducedMotion,
    ensureTree,
  });

  let settled = false;
  morph.onSettled = () => {
    if (settled) return;
    settled = true;
    buildRemainingTrees(count);
  };

  morph.intro(createIntroCloud(count), currentIndex);
}

function exposeDev() {
  if (import.meta.env.DEV) {
    window.__noel = { sceneMgr, bg, ps, morph, interaction, controls, trees, TREES };
  }
}

function applyQuality(level) {
  Object.assign(quality, QUALITY_LEVELS[level], { level });
  saveQualityLevel(level);

  sceneMgr.setDprCap(quality.dprCap);
  bg.dispose();
  bg = new Background(sceneMgr.scene, quality);
  bg.setAccent(TREES[currentIndex].accent);
  bg.setPixelRatio(sceneMgr.dpr);

  mountParticles(quality.count);
  controls.setTree(currentIndex, TREES[currentIndex]);
  exposeDev();
}

function step(dir) {
  if (!morph) return;
  const changed = dir < 0 ? morph.prev() : morph.next();
  if (!changed) return;
  currentIndex = morph.index;
  controls.setTree(currentIndex, TREES[currentIndex]);
  bg.setAccent(TREES[currentIndex].accent);
}

async function buildParticles() {
  await new Promise((resolve) => requestAnimationFrame(resolve));
  mountParticles(quality.count);
  controls.ready();
  exposeDev();
}

function init() {
  try {
    sceneMgr = new SceneManager(stage, quality);
    bg = new Background(sceneMgr.scene, quality);
    bg.setAccent(TREES[0].accent);
    controls = new Controls({
      onPrev: () => step(-1),
      onNext: () => step(1),
      onQuality: (level) => applyQuality(level),
      quality: quality.level,
      reducedMotion: quality.reducedMotion,
    });
    controls.setTree(0, TREES[0]);

    sceneMgr.onResize = (dpr) => {
      ps?.setPixelRatio(dpr);
      if (ps) ps.setSizeScale(sizeScale());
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
      showBootError(error);
    });
  } catch (error) {
    showBootError(error);
  }
}

init();
