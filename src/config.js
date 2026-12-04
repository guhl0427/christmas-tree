export const TREES = [
  {
    id: 'golden-spiral',
    name: '黄金螺旋',
    en: 'Golden Spiral',
    accent: '#ffcf7a',
    style: 0,
  },
  {
    id: 'frost-crystal',
    name: '冰雪水晶',
    en: 'Frost Crystal',
    accent: '#9fd9ff',
    style: 1,
  },
  {
    id: 'prism-lattice',
    name: '几何晶体',
    en: 'Prism Lattice',
    accent: '#bcc6ff',
    style: 2,
  },
  {
    id: 'classic-pine',
    name: '经典松树',
    en: 'Classic Pine',
    accent: '#ffd98c',
    style: 3,
  },
  {
    id: 'ribbon-waltz',
    name: '丝带艺术',
    en: 'Ribbon Waltz',
    accent: '#ffdcc6',
    style: 4,
  },
  {
    id: 'starlight-cascade',
    name: '星光瀑布',
    en: 'Starlight Cascade',
    accent: '#e4edff',
    style: 5,
  },
  {
    id: 'snow-dream',
    name: '梦幻雪夜',
    en: 'Snow Dream',
    accent: '#ffb9bf',
    style: 6,
  },
];

export const QUALITY_LEVELS = {
  high: { count: 32000, dprCap: 1.75, snowCount: 1500, starCount: 760, moteCount: 150 },
  medium: { count: 13000, dprCap: 1.5, snowCount: 750, starCount: 420, moteCount: 70 },
  low: { count: 9000, dprCap: 1, snowCount: 450, starCount: 300, moteCount: 45 },
};

export const QUALITY_ORDER = ['high', 'medium', 'low'];

const QUALITY_KEY = 'noel.quality';

export function detectQuality() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < 760;
  const mobile = coarse || narrow;
  const cores = navigator.hardwareConcurrency || 8;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = mobile && cores <= 4;
  const auto = lowPower ? 'low' : mobile ? 'medium' : 'high';

  let level = auto;
  try {
    const saved = window.localStorage.getItem(QUALITY_KEY);
    if (saved && QUALITY_LEVELS[saved]) level = saved;
  } catch {
    /* storage unavailable — fall back to the detected tier */
  }

  return { mobile, lowPower, reducedMotion, auto, level, ...QUALITY_LEVELS[level] };
}

export function saveQualityLevel(level) {
  try {
    window.localStorage.setItem(QUALITY_KEY, level);
  } catch {
    /* storage unavailable — the choice simply will not persist */
  }
}
