import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { SheetLayer } from '../types/game';
import { renderCompositeEasel, renderSingleLayerCanvas } from '../utils/canvasRenderer';
import { CANVAS_SIZE } from '../utils/geometry';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface EaselCanvasProps {
  layers: SheetLayer[];
  animateLatest?: boolean;
  playSnapSound?: boolean;
  compact?: boolean;
  className?: string;
}

export const EaselCanvas: React.FC<EaselCanvasProps> = ({
  layers,
  animateLatest = false,
  playSnapSound = false,
  compact = false,
  className = '',
}) => {
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const topLayerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playedLayerIdRef = useRef<string | null>(null);

  const shouldAnimateTop = animateLatest && layers.length > 0;
  const latestLayer = layers.length > 0 ? layers[layers.length - 1] : null;
  const previousLayers = shouldAnimateTop ? layers.slice(0, -1) : layers;

  // Number of subtle stacked acrylic edge lines (capped so layout never expands)
  const visibleStackEdges = Math.min(4, Math.max(0, layers.length - 1));

  useEffect(() => {
    if (baseCanvasRef.current) {
      renderCompositeEasel(baseCanvasRef.current, previousLayers, !shouldAnimateTop);
    }
  }, [previousLayers, shouldAnimateTop]);

  useEffect(() => {
    if (shouldAnimateTop && latestLayer && topLayerCanvasRef.current) {
      renderSingleLayerCanvas(topLayerCanvasRef.current, latestLayer);
    }
  }, [shouldAnimateTop, latestLayer]);

  // Trigger audio + haptic snap strictly synchronized with the visual sheet drop
  useEffect(() => {
    if (!shouldAnimateTop || !playSnapSound || !latestLayer) return;
    if (playedLayerIdRef.current === latestLayer.id) return;
    playedLayerIdRef.current = latestLayer.id;
    soundEngine.playSheetSnap();
    hapticsEngine.snap();
  }, [shouldAnimateTop, playSnapSound, latestLayer]);

  return (
    <motion.div
      key={shouldAnimateTop && latestLayer ? `recoil-${latestLayer.id}` : 'static-easel'}
      animate={shouldAnimateTop ? { y: [0, 0, 2.5, 0] } : undefined}
      transition={
        shouldAnimateTop
          ? { duration: 0.36, times: [0, 0.56, 0.78, 1], ease: 'easeOut' }
          : undefined
      }
      className={`relative flex flex-col items-center select-none perspective-card ${className}`}
    >
      {/* Easel top wooden clamp + metallic rivet (seated cleanly above sheet) */}
      {!compact && (
        <div className="w-20 h-3 rounded-t-md wood-ledge opacity-95 mb-0.5 z-10 flex items-center justify-center">
          <span className="w-5 h-1 rounded-full bg-[#F4B93B]/65 shadow-xs" />
        </div>
      )}

      {/* Square Easel Board holding stacked acrylic sheets */}
      <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#F9F8F3] ring-2 ring-[#7D4525]/75 dark:ring-[#A6633B]/65 shadow-xl">
        {/* Base composite canvas */}
        <canvas
          ref={baseCanvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="w-full h-full block"
        />

        {/* Newly snapped transparent sheet overlay with 3D tilt drop + specular sheen sweep */}
        {shouldAnimateTop && latestLayer && (
          <motion.div
            key={latestLayer.id}
            initial={{ y: -34, opacity: 0, scale: 1.03, rotateX: 12 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotateX: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'center top' }}
            className="absolute inset-0 pointer-events-none"
          >
            {/* Diagonal sweeping gloss highlight simulating clear acrylic glass catching light */}
            <motion.div
              initial={{ x: '-115%', opacity: 0.85 }}
              animate={{ x: '135%', opacity: 0 }}
              transition={{ duration: 0.52, ease: 'easeOut', delay: 0.06 }}
              className="absolute inset-y-0 -left-1/3 w-2/3 -skew-x-18 bg-gradient-to-r from-transparent via-white/55 to-transparent"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#26B0C4]/10 via-transparent to-white/20" />
            <canvas
              ref={topLayerCanvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="w-full h-full block"
            />
          </motion.div>
        )}

        {/* Stacked acrylic edge sheen & stepped glass-thickness rim */}
        {layers.length > 0 && (
          <div
            className="absolute inset-0 pointer-events-none rounded-xl"
            style={{
              boxShadow: `inset 0 0 0 ${1.5 + visibleStackEdges * 0.45}px rgba(24, 152, 170, ${
                0.24 + visibleStackEdges * 0.05
              }), inset 0 12px 24px rgba(255,255,255,0.42), inset -${
                visibleStackEdges * 1.5
              }px -${visibleStackEdges * 1.5}px 0 rgba(15, 53, 68, 0.09)`,
            }}
          />
        )}
      </div>

      {/* Wooden tabletop easel bottom shelf & mini legs (positioned cleanly beneath the acrylic sheet) */}
      <div
        className={`w-[105%] ${
          compact ? 'h-3 rounded-md mt-0.5' : 'h-4 rounded-lg mt-1'
        } wood-ledge z-10 relative flex items-center justify-center`}
      >
        <div className="w-1/2 h-[1.5px] rounded-full bg-white/25" />
      </div>
      {!compact && (
        <div className="w-[74%] flex justify-between px-3 -mt-0.5 pointer-events-none">
          <div className="w-2.5 h-3.5 rounded-b-sm bg-[#6B391D] dark:bg-[#542B14] -skew-x-12 shadow" />
          <div className="w-2.5 h-3.5 rounded-b-sm bg-[#6B391D] dark:bg-[#542B14] skew-x-12 shadow" />
        </div>
      )}
    </motion.div>
  );
};
