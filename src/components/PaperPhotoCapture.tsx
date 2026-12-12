import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Camera,
  Eraser,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Upload,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, Point } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { captureSquareSnapshot, extractLinesToCanvas } from '../utils/photoProcessor';
import { soundEngine } from '../utils/sound';

const PHOTO_CANVAS_SIZE = 600;
const ERASER_SIZES = [22, 42, 68] as const;

interface EraserStroke {
  size: number;
  points: Point[];
}

interface PaperPhotoCaptureProps {
  language: Language;
  extractedPhotoUrl: string | null;
  onPhotoChange: (dataUrl: string | null) => void;
}

function drawEraserPath(ctx: CanvasRenderingContext2D, stroke: EraserStroke) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = 'rgba(0,0,0,1)';
  ctx.fillStyle = 'rgba(0,0,0,1)';
  ctx.lineWidth = stroke.size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.points.length === 1) {
    ctx.beginPath();
    ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.size / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export const PaperPhotoCapture: React.FC<PaperPhotoCaptureProps> = ({
  language,
  extractedPhotoUrl,
  onPhotoChange,
}) => {
  const t = TRANSLATIONS[language];
  // Single source of truth: parent's extractedPhotoUrl determines camera vs editor view.
  // Makes it impossible for "Place on Easel" to be active while the camera is still shown.
  const isEditing = Boolean(extractedPhotoUrl);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraSessionRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const rawSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const baseExtractedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isErasingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const currentStrokeRef = useRef<EraserStroke | null>(null);
  const sensitivityRafRef = useRef<number | null>(null);
  const sensitivityEmitTimerRef = useRef<number | null>(null);
  const pendingSensitivityRef = useRef<number | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [sensitivity, setSensitivity] = useState(55);
  const [eraserSize, setEraserSize] = useState<number>(ERASER_SIZES[1]);
  const [eraserStrokes, setEraserStrokes] = useState<EraserStroke[]>([]);
  const [eraserCursor, setEraserCursor] = useState<Point | null>(null);
  const [paintRevision, setPaintRevision] = useState(0);

  useEffect(() => {
    return () => {
      if (sensitivityRafRef.current !== null) {
        window.cancelAnimationFrame(sensitivityRafRef.current);
      }
      if (sensitivityEmitTimerRef.current !== null) {
        window.clearTimeout(sensitivityEmitTimerRef.current);
      }
    };
  }, []);

  const stopCamera = useCallback(() => {
    // Invalidate any in-flight getUserMedia request
    cameraSessionRef.current += 1;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.enabled = false;
        track.stop();
      });
      streamRef.current = null;
    }

    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // ignore
      }
      video.srcObject = null;
      video.removeAttribute('src');
    }
    setCameraReady(false);
  }, []);

  // Reset local editor buffers when parent clears photo back to null
  useEffect(() => {
    if (!isEditing) {
      rawSnapshotRef.current = null;
      baseExtractedCanvasRef.current = null;
      currentStrokeRef.current = null;
      isErasingRef.current = false;
      activePointerIdRef.current = null;
      setEraserStrokes([]);
    }
  }, [isEditing]);

  // Manage live camera lifecycle strictly from isEditing
  useEffect(() => {
    if (isEditing) {
      stopCamera();
      return;
    }

    const sessionId = ++cameraSessionRef.current;

    const initCamera = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (cameraSessionRef.current === sessionId) setCameraError(true);
        return;
      }

      try {
        if (cameraSessionRef.current === sessionId) {
          setCameraError(false);
          setCameraReady(false);
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1080 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        // If snapshot was taken or component unmounted while waiting for camera, kill stream immediately
        if (cameraSessionRef.current !== sessionId) {
          stream.getTracks().forEach((track) => {
            track.enabled = false;
            track.stop();
          });
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        if (cameraSessionRef.current !== sessionId) {
          stopCamera();
          return;
        }

        if (video.videoWidth > 0 && video.videoHeight > 0) {
          setCameraReady(true);
        } else {
          const onReady = () => {
            if (cameraSessionRef.current === sessionId && video.videoWidth > 0) {
              setCameraReady(true);
            }
          };
          video.addEventListener('loadedmetadata', onReady, { once: true });
          video.addEventListener('loadeddata', onReady, { once: true });
          video.addEventListener('playing', onReady, { once: true });
        }
      } catch {
        if (cameraSessionRef.current === sessionId) {
          setCameraError(true);
        }
      }
    };

    initCamera();

    return () => {
      stopCamera();
    };
  }, [isEditing, stopCamera]);

  const paintToEditCanvas = useCallback((strokes: EraserStroke[]) => {
    const canvas = editCanvasRef.current;
    const baseCanvas = baseExtractedCanvasRef.current;
    if (!canvas || !baseCanvas) return false;

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.clearRect(0, 0, PHOTO_CANVAS_SIZE, PHOTO_CANVAS_SIZE);
    ctx.drawImage(baseCanvas, 0, 0, PHOTO_CANVAS_SIZE, PHOTO_CANVAS_SIZE);

    for (const stroke of strokes) {
      drawEraserPath(ctx, stroke);
    }
    if (currentStrokeRef.current) {
      drawEraserPath(ctx, currentStrokeRef.current);
    }
    return true;
  }, []);

  const emitCurrentCanvas = useCallback(() => {
    const canvas = editCanvasRef.current;
    if (!canvas) return;
    onPhotoChange(canvas.toDataURL('image/png'));
  }, [onPhotoChange]);

  // Synchronously paint extracted lines BEFORE browser paint as soon as editor mounts or updates
  useLayoutEffect(() => {
    if (!isEditing) return;

    if (baseExtractedCanvasRef.current && editCanvasRef.current) {
      paintToEditCanvas(eraserStrokes);
      return;
    }

    // Fallback hydration if component mounted with an existing extractedPhotoUrl
    if (!baseExtractedCanvasRef.current && extractedPhotoUrl && editCanvasRef.current) {
      const img = new Image();
      img.onload = () => {
        const off = document.createElement('canvas');
        off.width = PHOTO_CANVAS_SIZE;
        off.height = PHOTO_CANVAS_SIZE;
        const ctx = off.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, PHOTO_CANVAS_SIZE, PHOTO_CANVAS_SIZE);
        baseExtractedCanvasRef.current = off;
        paintToEditCanvas(eraserStrokes);
      };
      img.src = extractedPhotoUrl;
    }
  }, [isEditing, paintRevision, eraserStrokes, extractedPhotoUrl, paintToEditCanvas]);

  const commitNewSnapshot = useCallback(
    (snapshot: HTMLCanvasElement, sens: number) => {
      const extractedCanvas = extractLinesToCanvas(snapshot, sens);
      if (!extractedCanvas) return;

      rawSnapshotRef.current = snapshot;
      baseExtractedCanvasRef.current = extractedCanvas;
      currentStrokeRef.current = null;

      // Immediately release hardware camera before switching to editor
      stopCamera();
      setEraserStrokes([]);
      setPaintRevision((v) => v + 1);
      onPhotoChange(extractedCanvas.toDataURL('image/png'));
    },
    [onPhotoChange, stopCamera]
  );

  const handleSnapFromVideo = () => {
    const video = videoRef.current;
    if (!video || !cameraReady || video.videoWidth === 0 || video.videoHeight === 0) return;
    const snapshot = captureSquareSnapshot(video);
    if (!snapshot) return;
    soundEngine.playStrokeCommit();
    hapticsEngine.commit();
    commitNewSnapshot(snapshot, sensitivity);
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const snapshot = captureSquareSnapshot(img);
        if (!snapshot) return;
        soundEngine.playStrokeCommit();
        hapticsEngine.commit();
        commitNewSnapshot(snapshot, sensitivity);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSensitivityChange = (nextVal: number) => {
    setSensitivity(nextVal);
    pendingSensitivityRef.current = nextVal;

    // Throttle expensive 600x600 pixel extraction to 1 frame per paint via RAF
    if (sensitivityRafRef.current === null) {
      sensitivityRafRef.current = window.requestAnimationFrame(() => {
        sensitivityRafRef.current = null;
        const val = pendingSensitivityRef.current;
        if (val === null || !rawSnapshotRef.current) return;
        const extractedCanvas = extractLinesToCanvas(rawSnapshotRef.current, val);
        if (!extractedCanvas) return;
        baseExtractedCanvasRef.current = extractedCanvas;
        paintToEditCanvas(eraserStrokes);
      });
    }

    // Defer expensive PNG encoding until slider drag settles
    if (sensitivityEmitTimerRef.current !== null) {
      window.clearTimeout(sensitivityEmitTimerRef.current);
    }
    sensitivityEmitTimerRef.current = window.setTimeout(() => {
      sensitivityEmitTimerRef.current = null;
      if (editCanvasRef.current) {
        emitCurrentCanvas();
      } else if (baseExtractedCanvasRef.current) {
        onPhotoChange(baseExtractedCanvasRef.current.toDataURL('image/png'));
      }
    }, 140);
  };

  const handleRetake = () => {
    soundEngine.playErase();
    hapticsEngine.tap();
    rawSnapshotRef.current = null;
    baseExtractedCanvasRef.current = null;
    currentStrokeRef.current = null;
    setEraserStrokes([]);
    onPhotoChange(null);
  };

  const applyStrokesAndEmit = useCallback(
    (nextStrokes: EraserStroke[]) => {
      setEraserStrokes(nextStrokes);
      if (paintToEditCanvas(nextStrokes)) {
        emitCurrentCanvas();
      }
    },
    [emitCurrentCanvas, paintToEditCanvas]
  );

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = editCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * PHOTO_CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * PHOTO_CANVAS_SIZE,
    };
  };

  const handleEraseDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isEditing || activePointerIdRef.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    isErasingRef.current = true;

    const pt = getCanvasPoint(e);
    setEraserCursor(pt);
    currentStrokeRef.current = { size: eraserSize, points: [pt] };
    paintToEditCanvas(eraserStrokes);
  };

  const handleEraseMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isEditing) return;
    const pt = getCanvasPoint(e);
    if (e.pointerType === 'mouse' || isErasingRef.current) {
      setEraserCursor(pt);
    }
    if (!isErasingRef.current || activePointerIdRef.current !== e.pointerId || !currentStrokeRef.current) {
      return;
    }
    e.preventDefault();
    currentStrokeRef.current.points.push(pt);
    paintToEditCanvas(eraserStrokes);
  };

  const handleEraseEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse') {
      setEraserCursor(null);
    }
    if (!isErasingRef.current || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    isErasingRef.current = false;
    activePointerIdRef.current = null;

    if (currentStrokeRef.current) {
      const committed = currentStrokeRef.current;
      currentStrokeRef.current = null;
      hapticsEngine.tap();
      applyStrokesAndEmit([...eraserStrokes, committed]);
    }
  };

  return (
    <div className="w-full flex flex-col gap-1.5">
      {/* Omit capture="environment" so mobile OS lets users pick from Gallery OR Camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFilePicked}
        className="hidden"
      />

      {/* Square Viewfinder OR Interactive Pixel-Eraser Canvas */}
      <div className="relative w-full aspect-square rounded-2xl overflow-hidden acrylic-sheet">
        {!isEditing ? (
          <>
            {!cameraError ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center text-[#0F3544] bg-[#F4F1E8] gap-3">
                <Camera className="w-10 h-10 opacity-40" />
                <p className="text-xs sm:text-sm font-medium opacity-75 max-w-[230px]">
                  {t.cameraUnavailable}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0F3544] text-white text-xs font-bold inline-flex items-center gap-2 active:scale-95 transition"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.uploadPhotoBtn}</span>
                </button>
              </div>
            )}

            <div className="pointer-events-none absolute inset-4 border-2 border-dashed border-[#F4B93B]/75 rounded-xl" />

            {!cameraError && (
              <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3 rounded-xl bg-[#131A1E]/80 backdrop-blur-xs text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.uploadPhotoBtn}</span>
                </button>

                <button
                  type="button"
                  disabled={!cameraReady}
                  onClick={handleSnapFromVideo}
                  className="min-h-[42px] px-4 rounded-xl bg-[#F4B93B] text-[#131A1E] text-xs font-bold inline-flex items-center gap-1.5 shadow-lg disabled:opacity-45 active:scale-95 transition"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t.takePhotoBtn}</span>
                </button>
              </div>
            )}
          </>
        ) : (
          /* Interactive Eraser Canvas over subtle transparency checkerboard */
          <div className="relative w-full h-full bg-[#F9F8F3]">
            <div
              className="absolute inset-0 opacity-28 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            />

            <canvas
              ref={editCanvasRef}
              width={PHOTO_CANVAS_SIZE}
              height={PHOTO_CANVAS_SIZE}
              onPointerDown={handleEraseDown}
              onPointerMove={handleEraseMove}
              onPointerUp={handleEraseEnd}
              onPointerCancel={handleEraseEnd}
              onPointerLeave={() => {
                if (!isErasingRef.current) setEraserCursor(null);
              }}
              className="relative w-full h-full block canvas-lock cursor-none"
            />

            {/* Visual circular eraser size cursor */}
            {eraserCursor && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full border-2 border-[#1898AA] bg-[#1898AA]/15 -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${(eraserCursor.x / PHOTO_CANVAS_SIZE) * 100}%`,
                  top: `${(eraserCursor.y / PHOTO_CANVAS_SIZE) * 100}%`,
                  width: `${(eraserSize / PHOTO_CANVAS_SIZE) * 100}%`,
                  height: `${(eraserSize / PHOTO_CANVAS_SIZE) * 100}%`,
                }}
              />
            )}

            <button
              type="button"
              onClick={handleRetake}
              aria-label={t.retakePhotoBtn}
              className="absolute top-2 right-2 min-h-[34px] px-2.5 rounded-xl bg-[#131A1E]/85 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow active:scale-95 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.retakePhotoBtn}</span>
            </button>
          </div>
        )}
      </div>

      {/* Compact Photo Cleanup Toolbar: Eraser Brush + Undo + Contrast Slider */}
      {isEditing && (
        <div className="space-y-1.5">
          {/* Eraser size & undo/restore row */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-[#0F3544]/6 dark:bg-white/6">
            <div className="flex items-center gap-1.5">
              <Eraser className="w-3.5 h-3.5 text-[#1898AA] dark:text-[#6EE0F0] shrink-0" />
              <span className="text-[11px] font-semibold text-[#0F3544]/80 dark:text-[#F1ECE1]/80 whitespace-nowrap">
                {t.eraserSizeLabel}
              </span>
              <div className="flex items-center gap-1 ml-1">
                {ERASER_SIZES.map((sz, i) => {
                  const dotPx = i === 0 ? 'w-2 h-2' : i === 1 ? 'w-3 h-3' : 'w-4 h-4';
                  const active = eraserSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        hapticsEngine.tap();
                        setEraserSize(sz);
                      }}
                      aria-label={`${t.eraserSizeLabel} ${i + 1}`}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                        active
                          ? 'bg-[#F4B93B] text-[#131A1E] shadow-xs'
                          : 'bg-[#0F3544]/10 dark:bg-white/10 text-[#0F3544] dark:text-[#F1ECE1]'
                      }`}
                    >
                      <span className={`rounded-full bg-current ${dotPx}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={eraserStrokes.length === 0}
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  applyStrokesAndEmit(eraserStrokes.slice(0, -1));
                }}
                aria-label={t.eraserUndo}
                className="min-h-[30px] px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 bg-[#0F3544]/10 dark:bg-white/10 text-[#0F3544] dark:text-[#F1ECE1] disabled:opacity-30 active:scale-95 transition whitespace-nowrap"
              >
                <Undo2 className="w-3 h-3" />
                <span className="hidden sm:inline">{t.eraserUndo}</span>
              </button>
              <button
                type="button"
                disabled={eraserStrokes.length === 0}
                onClick={() => {
                  soundEngine.playErase();
                  hapticsEngine.tap();
                  applyStrokesAndEmit([]);
                }}
                aria-label={t.eraserReset}
                className="min-h-[30px] px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 bg-[#0F3544]/10 dark:bg-white/10 text-[#0F3544] dark:text-[#F1ECE1] disabled:opacity-30 active:scale-95 transition whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">{t.eraserReset}</span>
              </button>
            </div>
          </div>

          {/* Contrast / Line threshold slider */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[#0F3544]/6 dark:bg-white/6">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#1898AA] dark:text-[#6EE0F0] shrink-0" />
            <span className="text-[11px] font-semibold text-[#0F3544]/80 dark:text-[#F1ECE1]/80 whitespace-nowrap">
              {t.sensitivityLabel}
            </span>
            <input
              type="range"
              min={15}
              max={90}
              value={sensitivity}
              onChange={(e) => handleSensitivityChange(Number(e.target.value))}
              className="flex-1 accent-[#F4B93B] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-[11px] font-bold w-6 text-right text-[#0F3544] dark:text-[#F1ECE1]">
              {sensitivity}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
