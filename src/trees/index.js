import { buildGoldenSpiral } from './goldenSpiral.js';
import { buildFrostCrystal } from './frostCrystal.js';
import { buildPrismLattice } from './prismLattice.js';
import { buildClassicPine } from './classicPine.js';
import { buildRibbonWaltz } from './ribbonWaltz.js';
import { buildStarlightCascade } from './starfall.js';
import { buildSnowDream } from './snowDream.js';

export const BUILDERS = [
  buildGoldenSpiral,
  buildFrostCrystal,
  buildPrismLattice,
  buildClassicPine,
  buildRibbonWaltz,
  buildStarlightCascade,
  buildSnowDream,
];

export function buildTrees(count) {
  return BUILDERS.map((build) => build(count));
}

export async function buildTreesProgressive(count) {
  const trees = [];
  for (const build of BUILDERS) {
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    trees.push(build(count));
  }
  return trees;
}