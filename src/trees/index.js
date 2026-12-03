import { TREES } from '../config.js';
import { buildGoldenSpiral } from './goldenSpiral.js';
import { buildFrostCrystal } from './frostCrystal.js';
import { buildPrismLattice } from './prismLattice.js';
import { buildClassicPine } from './classicPine.js';
import { buildRibbonWaltz } from './ribbonWaltz.js';
import { buildStarlightCascade } from './starfall.js';
import { buildSnowDream } from './snowDream.js';

const BUILDERS_BY_ID = {
  'golden-spiral': buildGoldenSpiral,
  'frost-crystal': buildFrostCrystal,
  'prism-lattice': buildPrismLattice,
  'classic-pine': buildClassicPine,
  'ribbon-waltz': buildRibbonWaltz,
  'starlight-cascade': buildStarlightCascade,
  'snow-dream': buildSnowDream,
};

export const BUILDERS = TREES.map(({ id }) => {
  const build = BUILDERS_BY_ID[id];
  if (!build) throw new Error(`No tree builder registered for id "${id}"`);
  return build;
});

