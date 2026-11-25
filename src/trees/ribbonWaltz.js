import {
  add,
  addAura,
  addStar,
  createRaw,
  finalize,
  palette,
  pick,
  rand,
  shade,
  TAU,
  TREE_BASE,
  TREE_HEIGHT,
  TREE_TOP,
  TREE_RADIUS,
  STAR_COUNT,
} from './helpers.js';

export function buildRibbonWaltz(count) {
  const raw = createRaw();
  const silks = [
    palette('#fff4e4', '#ffffff', '#ffd3ba'),
    palette('#ffe9bd', '#fffaf0', '#ffc794'),
    palette('#ffe2da', '#fff7f2', '#d8e9ff'),
  ];
  const glint = palette('#fff8ec', '#ffffff', '#ffdcb4');
  const RIBBONS = 3;
  const turns = 2.8;
  const bandN = Math.round(count * 0.64);

  const ribbonFrame = (t, ribbon) => {
    const taper = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.4);
    const width = (0.05 + 0.42 * taper) * (0.8 + 0.2 * Math.sin(t * TAU * 1.6 + ribbon * 2));
    const angle = t * turns * TAU + (ribbon / RIBBONS) * TAU + 0.18 * Math.sin(t * TAU * 1.2 + ribbon * 2.1);
    const radius = TREE_RADIUS * 0.92 * Math.pow(1 - t, 1.0) + 0.05;
    const tilt = 0.7 * Math.sin(t * TAU * 1.25 + ribbon * 2.2);
    return { taper, width, angle, radius, tilt };
  };

  for (let i = 0; i < bandN; i++) {
    const ribbon = i % RIBBONS;
    const silk = silks[ribbon];
    let t = Math.pow(Math.random(), 0.92);
    if (t > 0.94) t = rand(0.05, 0.9);
    const { width, angle, radius, tilt } = ribbonFrame(t, ribbon);
    const u = rand(-0.5, 0.5);
    const back = Math.random() < 0.2;
    const inward = back ? 0.03 : 0;
    const rx = Math.cos(angle);
    const rz = Math.sin(angle);
    const edge = Math.abs(u) * 2;

    let color = silk[0];
    if (edge > 0.72) color = silk[1];
    if (Math.random() < 0.05) color = silk[2];

    add(
      raw,
      rx * (radius - inward) + rx * Math.sin(tilt) * u * width + rand(-0.006, 0.006),
      TREE_BASE + t * TREE_HEIGHT + Math.cos(tilt) * u * width + rand(-0.006, 0.006),
      rz * (radius - inward) + rz * Math.sin(tilt) * u * width + rand(-0.006, 0.006),
      back ? shade(color, 0.75) : color,
      rand(0.9, 1.6),
      (back ? 0.22 : 0.42) + edge * 0.28
    );
  }

  // luminous rims along both edges of every ribbon
  const rimN = Math.round(count * 0.14);
  for (let i = 0; i < rimN; i++) {
    const ribbon = i % RIBBONS;
    const t = Math.random();
    const { width, angle, radius, tilt } = ribbonFrame(t, ribbon);
    const sign = Math.random() < 0.5 ? -0.5 : 0.5;
    const u = sign + rand(-0.02, 0.02);
    const rx = Math.cos(angle);
    const rz = Math.sin(angle);

    add(
      raw,
      rx * radius + rx * Math.sin(tilt) * u * width + rand(-0.008, 0.008),
      TREE_BASE + t * TREE_HEIGHT + Math.cos(tilt) * u * width + rand(-0.008, 0.008),
      rz * radius + rz * Math.sin(tilt) * u * width + rand(-0.008, 0.008),
      pick(glint),
      rand(1.4, 2.6),
      rand(0.65, 0.98)
    );
  }

  // ribbon tails drifting out across the floor
  const tailN = Math.round(count * 0.08);
  for (let streamer = 0; streamer < 3; streamer++) {
    const angle = (streamer / 3) * TAU + rand(-0.2, 0.2);
    const start = [Math.cos(angle) * 1.6, TREE_BASE + 0.5, Math.sin(angle) * 1.6];
    const control = [Math.cos(angle + 0.35) * 2.1, TREE_BASE - 0.25, Math.sin(angle + 0.35) * 2.1];
    const end = [Math.cos(angle + 0.65) * 2.4, TREE_BASE + 0.02, Math.sin(angle + 0.65) * 2.4];
    const n = Math.round(tailN / 3);
    for (let i = 0; i < n; i++) {
      const t = Math.random();
      const mt = 1 - t;
      const x = mt * mt * start[0] + 2 * mt * t * control[0] + t * t * end[0];
      const y = mt * mt * start[1] + 2 * mt * t * control[1] + t * t * end[1];
      const z = mt * mt * start[2] + 2 * mt * t * control[2] + t * t * end[2];
      add(
        raw,
        x + rand(-0.04, 0.04),
        y + rand(-0.03, 0.03),
        z + rand(-0.04, 0.04),
        pick(glint),
        rand(0.7, 1.5),
        rand(0.3, 0.65)
      );
    }
  }

  // fine shimmer floating between the ribbons
  const sparkN = Math.round(count * 0.06);
  for (let i = 0; i < sparkN; i++) {
    const t = Math.random();
    const angle = rand(0, TAU);
    const radius = TREE_RADIUS * rand(0.8, 1.45) * (1 - t * 0.35);
    add(
      raw,
      Math.cos(angle) * radius,
      TREE_BASE - 0.2 + t * (TREE_HEIGHT + 0.8),
      Math.sin(angle) * radius,
      shade(pick(glint), rand(0.5, 1)),
      rand(0.35, 1.0),
      rand(0.04, 0.18)
    );
  }

  addAura(raw, Math.round(count * 0.05), {
    colors: palette('#ffe7cf', '#ffd0c7', '#d8e6ff'),
    size: [0.35, 1.0],
    alpha: [0.03, 0.13],
  });

  addStar(raw, {
    y: TREE_TOP + 0.3,
    colors: palette('#ffe0b0', '#fff8ee', '#ffffff'),
    count: STAR_COUNT,
  });

  return finalize(raw, count);
}