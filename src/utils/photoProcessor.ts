const OUTPUT_SIZE = 600;

/**
 * Extracts ONLY dark drawn marker/pen strokes from a photo of white/light paper,
 * turning the paper background 100% transparent using adaptive local illumination compensation.
 * Handles uneven tabletop lighting and shadows so layers stack cleanly via multiply/alpha blend.
 *
 * @param source Video element or Image element to crop to a centered square
 * @param sensitivity 0..100 (default 55; higher captures fainter pencil/pen lines)
 */
export function extractLinesFromPaper(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  sensitivity = 55
): string {
  const srcW =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
      ? source.naturalWidth
      : source.width;
  const srcH =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
      ? source.naturalHeight
      : source.height;

  if (!srcW || !srcH) return '';

  // 1. Center square crop onto working canvas
  const side = Math.min(srcW, srcH);
  const sx = (srcW - side) / 2;
  const sy = (srcH - side) / 2;

  const workCanvas = document.createElement('canvas');
  workCanvas.width = OUTPUT_SIZE;
  workCanvas.height = OUTPUT_SIZE;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';

  ctx.drawImage(source, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const imgData = ctx.getImageData(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const data = imgData.data;

  // 2. Estimate local paper illumination using a downsampled blurred copy (fast adaptive background)
  const blurSize = 48;
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = blurSize;
  bgCanvas.height = blurSize;
  const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
  if (!bgCtx) return '';

  bgCtx.filter = 'blur(3px)';
  bgCtx.drawImage(workCanvas, 0, 0, blurSize, blurSize);
  bgCtx.filter = 'none';

  // Scale local background estimate back up smoothly
  const upBgCanvas = document.createElement('canvas');
  upBgCanvas.width = OUTPUT_SIZE;
  upBgCanvas.height = OUTPUT_SIZE;
  const upBgCtx = upBgCanvas.getContext('2d', { willReadFrequently: true });
  if (!upBgCtx) return '';
  upBgCtx.imageSmoothingEnabled = true;
  upBgCtx.drawImage(bgCanvas, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const bgData = upBgCtx.getImageData(0, 0, OUTPUT_SIZE, OUTPUT_SIZE).data;

  // Sensitivity maps to darkness delta threshold (higher sensitivity = smaller delta needed)
  // sensitivity 20 -> delta ~52 (only bold thick black marker)
  // sensitivity 55 -> delta ~28 (standard marker/pen)
  // sensitivity 90 -> delta ~12 (light pencil)
  const minDelta = Math.max(8, 62 - sensitivity * 0.58);
  const softRange = 28;

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const bgLum = 0.299 * bgData[i] + 0.587 * bgData[i + 1] + 0.114 * bgData[i + 2];

    // How much darker this pixel is compared to the local surrounding paper
    const diff = bgLum - lum;
    // Also support very dark absolute strokes even if ink area is wide
    const absDarkness = Math.max(0, 110 - lum);
    const inkStrength = Math.max(diff, absDarkness * 0.75);

    if (inkStrength <= minDelta) {
      // Paper background -> fully transparent
      data[i] = 17;
      data[i + 1] = 27;
      data[i + 2] = 34;
      data[i + 3] = 0;
    } else {
      // Smooth anti-aliased ink ramp
      const norm = Math.min(1, (inkStrength - minDelta) / softRange);
      const alpha = Math.round(Math.pow(norm, 0.85) * 245);
      data[i] = 17; // Crisp dry-erase ink charcoal (#111B22)
      data[i + 1] = 27;
      data[i + 2] = 34;
      data[i + 3] = alpha;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return workCanvas.toDataURL('image/png');
}

/**
 * Captures a clean square raw canvas snapshot from a video or uploaded image
 * so the user can interactively adjust sensitivity without retaking the photo.
 */
export function captureSquareSnapshot(
  source: HTMLVideoElement | HTMLImageElement
): HTMLCanvasElement | null {
  const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!srcW || !srcH) return null;

  const side = Math.min(srcW, srcH);
  const sx = (srcW - side) / 2;
  const sy = (srcH - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(source, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  return canvas;
}
