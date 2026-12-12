import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DrawMode, Point, SheetLayer, StraightSegment } from '../types/game';
import { drawSmoothCurve, drawStraightSegment, STROKE_WIDTH } from '../utils/canvasRenderer';
import {
  CANVAS_SIZE,
  validateCurve,
  validateStraightLine,
  type ValidationErrorCode,
} from '../utils/geometry';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';
import { EaselCanvas } from './EaselCanvas';

export type PeekVisualPhase = 'sheet' | 'blank' | 'easel';

interface DrawingSheetCanvasProps {
  mode: DrawMode;
  lines: StraightSegment[];
  curve: Point[] | null;
  easelLayers: SheetLayer[];
  peekPhase: PeekVisualPhase;
  peekingBannerText: string;
  peekTransitionText?: string;
  onLinesChange: (lines: StraightSegment[]) => void;
  onCurveChange: (curve: Point[] | null) => void;
  onValidationError: (code: ValidationErrorCode) => void;
}

export const DrawingSheetCanvas: React.FC<DrawingSheetCanvasProps> = ({
  mode,
  lines,
  curve,
  easelLayers,
  peekPhase,
  peekingBannerText,
  peekTransitionText = '',
  onLinesChange,
  onCurveChange,
  onValidationError,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const draftLineRef = useRef<StraightSegment | null>(null);
  const draftCurveRef = useRef<Point[]>([]);
  const errorFlashTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const [errorFlashStroke, setErrorFlashStroke] = useState<{
    type: DrawMode;
    line?: StraightSegment;
    curve?: Point[];
    errorPoint?: Point;
  } | null>(null);
  const [shaking, setShaking] = useState(false);

  const isSheetInteractive = peekPhase === 'sheet';

  useEffect(() => {
    return () => {
      if (errorFlashTimerRef.current) window.clearTimeout(errorFlashTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const getLogicalPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE;
    return {
      x: Math.max(12, Math.min(CANVAS_SIZE - 12, x)),
      y: Math.max(12, Math.min(CANVAS_SIZE - 12, y)),
    };
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Subtle registration marks & faint center dot on blank acrylic sheet
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 152, 170, 0.17)';
    ctx.lineWidth = 3;
    const m = 34;
    const len = 30;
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

    ctx.fillStyle = 'rgba(24, 152, 170, 0.17)';
    ctx.beginPath();
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Committed geometry
    if (mode === 'straight') {
      lines.forEach((seg) => drawStraightSegment(ctx, seg, '#111B22', STROKE_WIDTH));
      if (draftLineRef.current) {
        drawStraightSegment(ctx, draftLineRef.current, '#1898AA', STROKE_WIDTH);
        ctx.save();
        ctx.fillStyle = '#1898AA';
        ctx.beginPath();
        ctx.arc(draftLineRef.current.start.x, draftLineRef.current.start.y, 11, 0, Math.PI * 2);
        ctx.arc(draftLineRef.current.end.x, draftLineRef.current.end.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      if (curve && curve.length >= 2) {
        drawSmoothCurve(ctx, curve, '#111B22', STROKE_WIDTH);
      }
      if (draftCurveRef.current.length >= 2) {
        drawSmoothCurve(ctx, draftCurveRef.current, '#1898AA', STROKE_WIDTH);
      }
    }

    // Red flash stroke on geometric violation
    if (errorFlashStroke) {
      if (errorFlashStroke.type === 'straight' && errorFlashStroke.line) {
        drawStraightSegment(ctx, errorFlashStroke.line, '#E11D48', STROKE_WIDTH + 2);
      } else if (errorFlashStroke.type === 'curve' && errorFlashStroke.curve) {
        drawSmoothCurve(ctx, errorFlashStroke.curve, '#E11D48', STROKE_WIDTH + 2);
      }
    }
  }, [mode, lines, curve, errorFlashStroke]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  const triggerErrorFeedback = useCallback(
    (
      code: ValidationErrorCode,
      flash: { type: DrawMode; line?: StraightSegment; curve?: Point[]; errorPoint?: Point }
    ) => {
      soundEngine.playError();
      hapticsEngine.error();
      onValidationError(code);
      setErrorFlashStroke(flash);
      setShaking(true);

      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (errorFlashTimerRef.current) window.clearTimeout(errorFlashTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 300);
      errorFlashTimerRef.current = window.setTimeout(() => setErrorFlashStroke(null), 780);
    },
    [onValidationError]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isSheetInteractive) return;
    if (activePointerIdRef.current !== null) return;

    if (mode === 'straight' && lines.length >= 2) {
      hapticsEngine.tap();
      return;
    }
    if (mode === 'curve' && curve && curve.length > 0) {
      hapticsEngine.tap();
      return;
    }

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;
    setErrorFlashStroke(null);

    const pt = getLogicalPoint(e);
    if (mode === 'straight') {
      draftLineRef.current = { start: pt, end: pt };
    } else {
      draftCurveRef.current = [pt];
    }
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const pt = getLogicalPoint(e);

    if (mode === 'straight' && draftLineRef.current) {
      draftLineRef.current = { ...draftLineRef.current, end: pt };
    } else if (mode === 'curve') {
      const pts = draftCurveRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 6) {
        pts.push(pt);
      }
    }
    redraw();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    isDrawingRef.current = false;
    activePointerIdRef.current = null;

    if (mode === 'straight' && draftLineRef.current) {
      const seg = draftLineRef.current;
      draftLineRef.current = null;
      const result = validateStraightLine(seg);
      if (result.ignoreTap) {
        // Silently ignore accidental taps without jarring error buzz
        redraw();
        return;
      }
      if (!result.valid && result.error) {
        triggerErrorFeedback(result.error, {
          type: 'straight',
          line: seg,
          errorPoint: result.errorPoint,
        });
      } else {
        soundEngine.playStrokeCommit();
        hapticsEngine.commit();
        onLinesChange([...lines, seg]);
      }
    } else if (mode === 'curve') {
      const pts = [...draftCurveRef.current];
      draftCurveRef.current = [];
      const result = validateCurve(pts);
      if (!result.valid && result.error) {
        triggerErrorFeedback(result.error, {
          type: 'curve',
          curve: pts,
          errorPoint: result.errorPoint,
        });
      } else if (result.points) {
        soundEngine.playStrokeCommit();
        hapticsEngine.commit();
        onCurveChange(result.points);
      }
    }
    redraw();
  };

  return (
    <div className={`relative w-full aspect-square ${shaking ? 'animate-shake' : ''}`}>
      {/* Active transparent plastic drawing sheet: dissolves smoothly away so it NEVER overlaps the easel */}
      <div
        className={`absolute inset-0 rounded-2xl overflow-hidden acrylic-sheet transition-[opacity,transform,filter] duration-300 ease-out ${
          peekPhase === 'sheet'
            ? 'opacity-100 translate-y-0 scale-100 blur-0 pointer-events-auto'
            : 'opacity-0 translate-y-3 scale-[0.95] blur-[2px] pointer-events-none'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="w-full h-full block canvas-lock cursor-crosshair"
        />

        {/* Pinpoint visual marker showing exact spot where curve/line violated rules */}
        <AnimatePresence>
          {errorFlashStroke?.errorPoint && (
            <motion.div
              key={`${errorFlashStroke.errorPoint.x}-${errorFlashStroke.errorPoint.y}`}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.35 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${(errorFlashStroke.errorPoint.x / CANVAS_SIZE) * 100}%`,
                top: `${(errorFlashStroke.errorPoint.y / CANVAS_SIZE) * 100}%`,
              }}
            >
              <motion.span
                initial={{ scale: 0.6, opacity: 0.9 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="block w-9 h-9 rounded-full border-2 border-[#E11D48]"
              />
              <span className="absolute inset-0 m-auto w-3.5 h-3.5 rounded-full bg-[#E11D48] ring-3 ring-white shadow-md" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Intentional Frosted Transition Cue during the anti-flicker blank beat */}
      <AnimatePresence>
        {peekPhase === 'blank' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-[#0F3544]/14 dark:border-white/12 bg-[#FBF9F4]/60 dark:bg-[#1B252B]/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-[#0F3544]/75 dark:text-[#F1ECE1]/80"
          >
            <Eye className="w-6 h-6 text-[#1898AA] dark:text-[#6EE0F0]" />
            {peekTransitionText && (
              <span className="text-xs font-semibold tracking-wide">{peekTransitionText}</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hold-to-Peek Easel layer: emerges only AFTER blank delay to break visual persistence */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center transition-[opacity,transform,filter] duration-300 ease-out pointer-events-none ${
          peekPhase === 'easel'
            ? 'opacity-100 translate-y-0 scale-100 blur-0'
            : 'opacity-0 -translate-y-3 scale-[0.94] blur-[3px]'
        }`}
      >
        <div className="w-full">
          <EaselCanvas layers={easelLayers} compact />
        </div>
        <div className="absolute top-2.5 inset-x-3 py-1.5 px-3 rounded-lg bg-[#131A1E]/90 text-[#F4B93B] text-xs font-semibold text-center shadow-lg">
          {peekingBannerText}
        </div>
      </div>
    </div>
  );
};
