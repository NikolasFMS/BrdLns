import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { SheetLayer } from '../types/game';
import { CANVAS_SIZE } from '../utils/geometry';
import { renderCompositeEasel, renderSingleLayerCanvas } from '../utils/canvasRenderer';

interface EaselCanvasProps {
  layers: SheetLayer[];
  animateLatest?: boolean;
  compact?: boolean;
  className?: string;
}

export const EaselCanvas: React.FC<EaselCanvasProps> = ({
  layers,
  animateLatest = false,
  compact = false,
  className = '',
}) => {
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const topLayerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const shouldAnimateTop = animateLatest && layers.length > 0;
  const latestLayer = layers.length > 0 ? layers[layers.length - 1] : null;
  const previousLayers = shouldAnimateTop ? layers.slice(0, -1) : layers;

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

  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Easel top wooden clamp */}
      {!compact && (
        <div className="w-20 h-2.5 rounded-t-md wood-ledge opacity-95 -mb-0.5 z-10" />
      )}

      {/* Square Easel Board holding stacked acrylic sheets */}
      <div
        className={`relative w-full aspect-square rounded-xl overflow-hidden bg-[#F9F8F3] ring-2 ring-[#7D4525]/70 dark:ring-[#9E5C35]/60 shadow-xl`}
      >
        {/* Base composite canvas */}
        <canvas
          ref={baseCanvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="w-full h-full block"
        />

        {/* Newly snapped transparent sheet overlay with smooth drop-in animation */}
        {shouldAnimateTop && latestLayer && (
          <motion.div
            key={latestLayer.id}
            initial={{ y: -42, opacity: 0, scale: 1.04 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 pointer-events-none"
          >
            {/* Subtle glossy acrylic sheen sweeping across the newly placed sheet */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#26B0C4]/10 via-transparent to-white/25" />
            <canvas
              ref={topLayerCanvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="w-full h-full block"
            />
          </motion.div>
        )}

        {/* Stacked plastic sheet edge highlight on right/top for physical depth */}
        {layers.length > 0 && (
          <div
            className="absolute inset-0 pointer-events-none rounded-xl"
            style={{
              boxShadow: 'inset 0 0 0 2px rgba(38, 176, 196, 0.22), inset 0 12px 24px rgba(255,255,255,0.45)',
            }}
          />
        )}
      </div>

      {/* Wooden tabletop easel bottom shelf & mini legs */}
      <div className={`w-[105%] ${compact ? 'h-3 rounded-md' : 'h-4 rounded-lg'} wood-ledge -mt-1 z-10 relative flex items-center justify-center`}>
        <div className="w-1/2 h-[2px] rounded-full bg-white/20" />
      </div>
      {!compact && (
        <div className="w-[74%] flex justify-between px-3 -mt-0.5 pointer-events-none">
          <div className="w-2.5 h-3.5 rounded-b-sm bg-[#6B391D] dark:bg-[#542B14] -skew-x-12 shadow" />
          <div className="w-2.5 h-3.5 rounded-b-sm bg-[#6B391D] dark:bg-[#542B14] skew-x-12 shadow" />
        </div>
      )}
    </div>
  );
};
