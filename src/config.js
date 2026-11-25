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

export function detectQuality() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < 760;
  const mobile = coarse || narrow;
  const cores = navigator.hardwareConcurrency || 8;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = mobile && cores <= 4;

  let count = 32000;
  if (mobile) count = 13000;
  if (lowPower) count = 9000;

  return {
    mobile,
    lowPower,
    reducedMotion,
    count,
    dprCap: mobile ? 1.5 : 1.75,
    snowCount: mobile ? 750 : 1500,
    starCount: mobile ? 420 : 760,
    moteCount: mobile ? 70 : 150,
  };
}