const OUTPUT_SIZE = 600;

/**
 * Extracts ONLY dark drawn marker/pen strokes from a photo of white/light paper
 * onto a transparent 600x600 HTMLCanvasElement using adaptive local illumination compensation.
 * Synchronous — zero async Image decode overhead or race conditions.
 *
 * @param source Video element, Image element, or Canvas to crop to a centered square
 * @param sensitivity 0..100 (default 55; higher captures fainter pencil/pen lines)
 */
export function extractLinesToCanvas(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  sensitivity = 55
): HTMLCanvasElement | null {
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

  if (!srcW || !srcH) return null;

  // 1. Center square crop onto working canvas
  const side = Math.min(srcW, srcH);
  const sx = (srcW - side) / 2;
  const sy = (srcH - side) / 2;

  const workCanvas = document.createElement('canvas');
  workCanvas.width = OUTPUT_SIZE;
  workCanvas.height = OUTPUT_SIZE;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(source, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const imgData = ctx.getImageData(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const data = imgData.data;

  // 2. Estimate local paper illumination via downsampled background copy
  // Using 36x36 downscale works reliably even on Safari versions where ctx.filter is ignored
  const blurSize = 36;
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = blurSize;
  bgCanvas.height = blurSize;
  const bgCtx = bgCanvas.getContext('2d', { willReadFrequently: true });
  if (!bgCtx) return null;

  bgCtx.imageSmoothingEnabled = true;
  if ('filter' in bgCtx) {
    bgCtx.filter = 'blur(2px)';
  }
  bgCtx.drawImage(workCanvas, 0, 0, blurSize, blurSize);
  if ('filter' in bgCtx) {
    bgCtx.filter = 'none';
  }

  // Scale local background estimate back up smoothly
  const upBgCanvas = document.createElement('canvas');
  upBgCanvas.width = OUTPUT_SIZE;
  upBgCanvas.height = OUTPUT_SIZE;
  const upBgCtx = upBgCanvas.getContext('2d', { willReadFrequently: true });
  if (!upBgCtx) return null;
  upBgCtx.imageSmoothingEnabled = true;
  upBgCtx.drawImage(bgCanvas, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const bgData = upBgCtx.getImageData(0, 0, OUTPUT_SIZE, OUTPUT_SIZE).data;

  // Sensitivity maps to darkness delta threshold (higher sensitivity = smaller delta needed)
  const minDelta = Math.max(8, 62 - sensitivity * 0.58);
  const softRange = 28;

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const bgLum = 0.299 * bgData[i] + 0.587 * bgData[i + 1] + 0.114 * bgData[i + 2];

    const diff = bgLum - lum;
    const absDarkness = Math.max(0, 110 - lum);
    const inkStrength = Math.max(diff, absDarkness * 0.75);

    if (inkStrength <= minDelta) {
      data[i] = 17;
      data[i + 1] = 27;
      data[i + 2] = 34;
      data[i + 3] = 0;
    } else {
      const norm = Math.min(1, (inkStrength - minDelta) / softRange);
      const alpha = Math.round(Math.pow(norm, 0.85) * 245);
      data[i] = 17;
      data[i + 1] = 27;
      data[i + 2] = 34;
      data[i + 3] = alpha;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return workCanvas;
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
