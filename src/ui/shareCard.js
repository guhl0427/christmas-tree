export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

const SERIF = "'Cormorant Garamond', 'Times New Roman', serif";
const SANS =
  "'Avenir Next', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

// MP4 first: it plays everywhere (iOS, chat apps, QuickTime) and carries a
// proper duration, while MediaRecorder's WebM stream omits it.
const VIDEO_FORMATS = [
  { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
  { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
  { mime: 'video/mp4', ext: 'mp4' },
  { mime: 'video/webm;codecs=vp9', ext: 'webm' },
  { mime: 'video/webm;codecs=vp8', ext: 'webm' },
  { mime: 'video/webm', ext: 'webm' },
];

function spacedWidth(ctx, text, spacing) {
  let width = 0;
  for (const ch of text) width += ctx.measureText(ch).width + spacing;
  return Math.max(0, width - spacing);
}

// Canvas has no portable letter-spacing, so glyphs are placed one by one.
function drawSpaced(ctx, text, x, y, spacing, align = 'left') {
  const width = spacedWidth(ctx, text, spacing);
  let cursor = align === 'right' ? x - width : x;
  ctx.textAlign = 'left';
  for (const ch of text) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  return width;
}

function formatDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function cleanGreeting(raw) {
  return [
    ...String(raw ?? '')
      .replace(/\s+/g, ' ')
      .trim(),
  ]
    .slice(0, 24)
    .join('');
}

export function cardFileBase(meta) {
  return `christmas-tree-${meta.id}-${formatDate().replace(/\./g, '')}`;
}

// Portrait 9:16 card typography, drawn on a transparent overlay above the
// rendered scene frame.
export function paintCardOverlay(ctx, w, h, { meta, greeting }) {
  const u = w / 1080;
  const pad = Math.round(76 * u);

  ctx.clearRect(0, 0, w, h);

  const top = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  top.addColorStop(0, 'rgba(2, 3, 9, 0.46)');
  top.addColorStop(1, 'rgba(2, 3, 9, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h * 0.24);

  const bottom = ctx.createLinearGradient(0, h * 0.62, 0, h);
  bottom.addColorStop(0, 'rgba(2, 3, 9, 0)');
  bottom.addColorStop(0.5, 'rgba(2, 3, 9, 0.26)');
  bottom.addColorStop(1, 'rgba(2, 3, 9, 0.76)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  const vignette = ctx.createRadialGradient(w / 2, h * 0.44, w * 0.3, w / 2, h * 0.46, h * 0.62);
  vignette.addColorStop(0, 'rgba(2, 3, 9, 0)');
  vignette.addColorStop(1, 'rgba(2, 3, 9, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(2, 3, 8, 0.55)';
  ctx.shadowBlur = 16 * u;
  ctx.shadowOffsetY = 1 * u;

  const brandSize = Math.round(42 * u);
  const starSize = Math.round(46 * u);
  const topY = Math.round(pad + brandSize * 0.82);

  ctx.fillStyle = meta.accent;
  ctx.font = `400 ${starSize}px ${SANS}`;
  ctx.fillText('✦', pad, topY + Math.round(brandSize * 0.05));
  const starWidth = ctx.measureText('✦').width;

  const brandX = pad + starWidth + Math.round(18 * u);
  const brandGap = brandSize * 0.05;
  ctx.fillStyle = '#f4ecd9';
  ctx.font = `400 ${brandSize}px ${SERIF}`;
  const firstWidth = drawSpaced(ctx, 'Christmas', brandX, topY, brandGap);
  ctx.font = `italic 300 ${brandSize}px ${SERIF}`;
  ctx.fillText('Tree', brandX + firstWidth + brandGap + Math.round(3 * u), topY);

  const dateSize = Math.round(32 * u);
  ctx.font = `400 ${dateSize}px ${SERIF}`;
  ctx.fillStyle = 'rgba(240, 233, 215, 0.72)';
  drawSpaced(ctx, formatDate(), w - pad, topY, dateSize * 0.12, 'right');

  // Greeting sits centered at the bottom, away from the two top corners.
  if (greeting) {
    const nameSize = Math.round(56 * u);
    const labelSize = Math.round(42 * u);
    const spacing = nameSize * 0.12;
    const gap = Math.round(20 * u);

    ctx.font = `italic 300 ${labelSize}px ${SERIF}`;
    const labelWidth = ctx.measureText('To').width;
    ctx.font = `300 ${nameSize}px ${SANS}`;
    const nameWidth = spacedWidth(ctx, greeting, spacing);
    const startX = Math.round((w - (labelWidth + gap + nameWidth)) / 2);
    const baseY = h - Math.round(110 * u);

    ctx.font = `italic 300 ${labelSize}px ${SERIF}`;
    ctx.fillStyle = meta.accent;
    ctx.fillText('To', startX, baseY);

    ctx.font = `300 ${nameSize}px ${SANS}`;
    ctx.fillStyle = '#f6efe1';
    drawSpaced(ctx, greeting, startX + labelWidth + gap, baseY, spacing);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const ruleW = Math.round(160 * u);
    const ruleX = Math.round((w - ruleW) / 2);
    const ruleY = Math.round(baseY - nameSize - 32 * u);
    const rule = ctx.createLinearGradient(ruleX, 0, ruleX + ruleW, 0);
    rule.addColorStop(0, 'rgba(255, 222, 170, 0)');
    rule.addColorStop(0.5, 'rgba(255, 222, 170, 0.42)');
    rule.addColorStop(1, 'rgba(255, 222, 170, 0)');
    ctx.fillStyle = rule;
    ctx.fillRect(ruleX, ruleY, ruleW, Math.max(1, Math.round(2 * u)));
  }
}

export function drawCard(ctx, sceneCanvas, overlay) {
  ctx.drawImage(sceneCanvas, 0, 0, overlay.width, overlay.height);
  ctx.drawImage(overlay, 0, 0);
}

export function composeCard(sceneCanvas, overlay) {
  const canvas = document.createElement('canvas');
  canvas.width = overlay.width;
  canvas.height = overlay.height;
  drawCard(canvas.getContext('2d'), sceneCanvas, overlay);
  return canvas;
}

export function encodePng(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Card export failed'))),
      'image/png',
    );
  });
}

export function pickVideoFormat() {
  if (typeof MediaRecorder === 'undefined') return null;
  if (!('captureStream' in HTMLCanvasElement.prototype)) return null;
  return VIDEO_FORMATS.find((format) => MediaRecorder.isTypeSupported(format.mime)) ?? null;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function deliverBlob(blob, { filename, title, text, preferShare = false }) {
  if (preferShare && typeof File === 'function' && typeof navigator.canShare === 'function') {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title, text });
        return 'shared';
      } catch (error) {
        if (error?.name === 'AbortError') return 'cancelled';
        /* other share failures fall through to a plain download */
      }
    }
  }

  downloadBlob(blob, filename);
  return 'saved';
}
