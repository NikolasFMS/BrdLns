import type { Language, Point, SheetLayer, StraightSegment } from '../types/game';
import { CANVAS_SIZE } from './geometry';

export const STROKE_WIDTH = 16;

// Cache decoded Image elements for photographed transparent ink layers
const photoImageCache = new Map<string, HTMLImageElement>();

/**
 * Removes unused decoded images from memory (e.g. when starting a new match).
 */
export function prunePhotoImageCache(keepUrls?: Set<string>) {
  if (!keepUrls || keepUrls.size === 0) {
    photoImageCache.clear();
    return;
  }
  for (const key of photoImageCache.keys()) {
    if (!keepUrls.has(key)) {
      photoImageCache.delete(key);
    }
  }
}

function getCachedPhotoImage(
  dataUrl: string,
  onLoad?: () => void
): HTMLImageElement | null {
  let img = photoImageCache.get(dataUrl);
  if (!img) {
    img = new Image();
    img.src = dataUrl;
    photoImageCache.set(dataUrl, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  if (onLoad) {
    img.addEventListener('load', onLoad, { once: true });
  }
  return null;
}

function loadPhotoImageAsync(dataUrl: string): Promise<HTMLImageElement | null> {
  const cached = getCachedPhotoImage(dataUrl);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = photoImageCache.get(dataUrl);
    if (!img) {
      resolve(null);
      return;
    }
    if (img.complete && img.naturalWidth > 0) {
      resolve(img);
      return;
    }
    const onDone = () => resolve(img.naturalWidth > 0 ? img : null);
    img.addEventListener('load', onDone, { once: true });
    img.addEventListener('error', () => resolve(null), { once: true });
  });
}

export function drawStraightSegment(
  ctx: CanvasRenderingContext2D,
  seg: StraightSegment,
  color = '#121B22',
  width = STROKE_WIDTH
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(seg.start.x, seg.start.y);
  ctx.lineTo(seg.end.x, seg.end.y);
  ctx.stroke();
  ctx.restore();
}

export function drawSmoothCurve(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  color = '#121B22',
  width = STROKE_WIDTH
) {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y);
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLayer(
  ctx: CanvasRenderingContext2D,
  layer: SheetLayer,
  alpha = 1,
  color = '#121B22',
  onAsyncImageReady?: () => void
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (layer.mode === 'straight' && layer.lines) {
    for (const seg of layer.lines) {
      drawStraightSegment(ctx, seg, color, STROKE_WIDTH);
    }
  } else if (layer.mode === 'curve' && layer.curve) {
    drawSmoothCurve(ctx, layer.curve, color, STROKE_WIDTH);
  } else if (layer.mode === 'photo' && layer.photoDataUrl) {
    const img = getCachedPhotoImage(layer.photoDataUrl, onAsyncImageReady);
    if (img) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
  }
  ctx.restore();
}

/**
 * Renders all stacked transparent acetate sheets onto the composite easel canvas.
 * Older layers appear slightly softer behind subsequent plastic films, matching the physical board game.
 */
export function renderCompositeEasel(
  canvas: HTMLCanvasElement,
  layers: SheetLayer[],
  emphasizeLatest = true
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Clean matte white easel backboard
  ctx.fillStyle = '#F9F8F3';
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Subtle registration corner ticks (very light, like a physical sheet slot)
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 53, 68, 0.09)';
  ctx.lineWidth = 4;
  const m = 34;
  const len = 28;
  const corners = [
    [m, m, 1, 1],
    [CANVAS_SIZE - m, m, -1, 1],
    [m, CANVAS_SIZE - m, 1, -1],
    [CANVAS_SIZE - m, CANVAS_SIZE - m, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * len, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * len);
    ctx.stroke();
  }
  ctx.restore();

  const total = layers.length;
  const redrawOnLoad = () => renderCompositeEasel(canvas, layers, emphasizeLatest);

  layers.forEach((layer, idx) => {
    const isLatest = idx === total - 1;
    // Slight translucent plastic film veil between stacked sheets (authentic physical feel)
    if (idx > 0) {
      ctx.fillStyle = 'rgba(226, 243, 248, 0.1)';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    const alpha = emphasizeLatest && total > 1 && !isLatest ? 0.72 : 0.96;
    drawLayer(ctx, layer, alpha, '#111B22', redrawOnLoad);
  });
}

/**
 * Renders a single layer onto a transparent canvas (for animated slide-in overlay).
 */
export function renderSingleLayerCanvas(canvas: HTMLCanvasElement, layer: SheetLayer) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const redrawOnLoad = () => renderSingleLayerCanvas(canvas, layer);
  if (layer.mode === 'photo' && layer.photoDataUrl) {
    const img = getCachedPhotoImage(layer.photoDataUrl, redrawOnLoad);
    if (img) {
      ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    return;
  }
  drawLayer(ctx, layer, 0.98, '#111B22', redrawOnLoad);
}

/**
 * Exports a completed round drawing as a crisp PNG file, awaiting any async photo layers first.
 */
export async function downloadArtworkPng(
  layers: SheetLayer[],
  word: string,
  roundNumber: number,
  language: Language = 'ru'
) {
  // Ensure all photo layers are fully decoded before painting onto the export canvas
  await Promise.all(
    layers.map((layer) =>
      layer.mode === 'photo' && layer.photoDataUrl
        ? loadPhotoImageAsync(layer.photoDataUrl)
        : Promise.resolve(null)
    )
  );

  const out = document.createElement('canvas');
  out.width = 1080;
  out.height = 1220;
  const ctx = out.getContext('2d');
  if (!ctx) return;

  // Board-game dark cardboard frame
  ctx.fillStyle = '#14232B';
  ctx.fillRect(0, 0, out.width, out.height);

  // White easel surface
  ctx.fillStyle = '#F9F8F3';
  ctx.fillRect(40, 40, 1000, 1000);

  ctx.save();
  ctx.translate(40, 40);
  layers.forEach((layer, idx) => {
    if (idx > 0) {
      ctx.fillStyle = 'rgba(226, 243, 248, 0.08)';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    const alpha = idx === layers.length - 1 ? 0.98 : 0.8;
    drawLayer(ctx, layer, alpha, '#111B22');
  });
  ctx.restore();

  // Wooden ledge accent
  ctx.fillStyle = '#8E4E2A';
  ctx.fillRect(26, 1040, 1028, 28);
  ctx.fillStyle = 'rgba(255, 226, 190, 0.25)';
  ctx.fillRect(26, 1040, 1028, 4);

  // Caption bar
  ctx.fillStyle = '#F4B93B';
  ctx.font = '700 44px Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(word.toUpperCase(), 540, 1142);

  const sheetsCaption =
    language === 'ru'
      ? `В ОБЩИХ ЧЕРТАХ · Раунд #${roundNumber} · слоёв: ${layers.length}`
      : `BROAD LINES · Round #${roundNumber} · ${layers.length} ${layers.length === 1 ? 'sheet' : 'sheets'}`;

  ctx.fillStyle = 'rgba(241, 236, 225, 0.68)';
  ctx.font = '500 22px Manrope, sans-serif';
  ctx.fillText(sheetsCaption, 540, 1184);

  const link = document.createElement('a');
  link.download = `broad-lines-${roundNumber}-${word.toLowerCase().replace(/\s+/g, '-')}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
}
