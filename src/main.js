import './style.css';
import { SceneManager } from './core/SceneManager.js';
import { ParticleSystem } from './core/ParticleSystem.js';
import { MorphController } from './core/MorphController.js';
import { Interaction } from './core/Interaction.js';
import { Soundscape } from './core/Soundscape.js';
import { Background } from './background/Background.js';
import { Controls } from './ui/Controls.js';
import { CardDialog } from './ui/CardDialog.js';
import { cleanGreeting } from './ui/shareCard.js';
import { PORTRAIT_DISTANCE } from './core/PortraitRenderer.js';
import { showBootError } from './ui/boot.js';
import { QUALITY_LEVELS, TREES, detectQuality, saveQualityLevel } from './config.js';
import { BUILDERS } from './trees/index.js';
import { createIntroCloud } from './trees/helpers.js';

const urlParams = new URLSearchParams(window.location.search);
const linkedIndex = TREES.findIndex((tree) => tree.id === urlParams.get('tree'));
let greeting = cleanGreeting(urlParams.get('to'));
const shareKind =
  window.matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function'
    ? 'share'
    : 'save';

const stage = document.querySelector('#stage');
const quality = detectQuality();

let sceneMgr;
let bg;
let ps;
let morph;
let interaction;
let controls;
let cardDialog;
let sound;
let soundBusy = false;
let trees = [];
let currentIndex = linkedIndex >= 0 ? linkedIndex : 0;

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
      onRipple: (_local, xNorm) => sound?.ripple(xNorm),
      onToggleSound: () => toggleSound(),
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
    window.__noel = {
      sceneMgr,
      bg,
      ps,
      morph,
      interaction,
      controls,
      dialog: cardDialog,
      sound,
      trees,
      TREES,
    };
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

function syncUrl() {
  const params = new URLSearchParams(window.location.search);
  if (currentIndex === 0) params.delete('tree');
  else params.set('tree', TREES[currentIndex].id);
  if (greeting) params.set('to', greeting);
  else params.delete('to');
  const search = params.toString();
  const suffix = `${search ? `?${search}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', `${window.location.pathname}${suffix}`);
}

function selectTree(index) {
  currentIndex = index;
  const meta = TREES[index];
  controls.setTree(index, meta);
  bg.setAccent(meta.accent);
  sound?.setTree(meta.style);
  document.title = `${meta.name} · Christmas Tree`;
  syncUrl();
}

function setGreeting(value) {
  greeting = value;
  controls.setGreeting(value);
  syncUrl();
}

async function toggleSound() {
  if (!sound || soundBusy) return;
  soundBusy = true;
  const on = await sound.setEnabled(!sound.enabled);
  soundBusy = false;
  controls?.setSound(on);
}

// Particle and background shader sizes are expressed in canvas pixels against
// the live viewport height; remap them so the portrait card keeps the same
// visual density at preview and export resolutions.
function setPortraitScale(heightPx) {
  if (!ps || !bg) return;
  if (heightPx > 0) {
    const ratio = heightPx / Math.max(1, window.innerHeight);
    ps.setPixelRatio(ratio);
    ps.setSizeScale(PORTRAIT_DISTANCE / 9.4);
    bg.setPixelRatio(ratio);
  } else {
    ps.setPixelRatio(sceneMgr.dpr);
    ps.setSizeScale(sizeScale());
    bg.setPixelRatio(sceneMgr.dpr);
  }
}

function step(dir) {
  if (!morph) return;
  const changed = dir < 0 ? morph.prev() : morph.next();
  if (!changed) return;
  selectTree(morph.index);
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
    sound = new Soundscape();
    controls = new Controls({
      onPrev: () => step(-1),
      onNext: () => step(1),
      onQuality: (level) => applyQuality(level),
      onCard: () => cardDialog?.open(currentIndex, greeting),
      onSound: () => toggleSound(),
      soundAvailable: Soundscape.isSupported(),
      quality: quality.level,
      reducedMotion: quality.reducedMotion,
      greeting,
    });
    selectTree(currentIndex);
    cardDialog = new CardDialog({
      scene: sceneMgr.scene,
      quality,
      reducedMotion: quality.reducedMotion,
      preferShare: shareKind === 'share',
      onPickTree: (index) => {
        if (morph?.goTo(index)) selectTree(morph.index);
      },
      onGreetingChange: (value) => setGreeting(value),
      onOpen: () => sceneMgr.pause(),
      onClose: () => sceneMgr.resume(),
      onScale: (heightPx) => setPortraitScale(heightPx),
    });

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
