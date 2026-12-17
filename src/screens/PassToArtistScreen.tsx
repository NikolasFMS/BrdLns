import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EyeOff, Paintbrush } from 'lucide-react';
import { motion } from 'motion/react';
import { MatchStatusLine } from '../components/MatchStatusLine';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';

const HOLD_REVEAL_MS = 520;

interface PassToArtistScreenProps {
  language: Language;
  artistName: string;
  sheetNumber: number;
  totalSheets: number;
  sheetsRemaining: number;
  score: number;
  layersOnEasel: number;
  onReady: () => void;
}

export const PassToArtistScreen: React.FC<PassToArtistScreenProps> = ({
  language,
  artistName,
  sheetNumber,
  totalSheets,
  sheetsRemaining,
  score,
  layersOnEasel,
  onReady,
}) => {
  const t = TRANSLATIONS[language];
  const [holding, setHolding] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHolding(false);
  }, []);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const beginHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (triggeredRef.current) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setHolding(true);
    hapticsEngine.tap();

    holdTimerRef.current = window.setTimeout(() => {
      triggeredRef.current = true;
      setHolding(false);
      onReady();
    }, HOLD_REVEAL_MS);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !triggeredRef.current) {
      e.preventDefault();
      setHolding(true);
      hapticsEngine.tap();
      holdTimerRef.current = window.setTimeout(() => {
        triggeredRef.current = true;
        setHolding(false);
        onReady();
      }, HOLD_REVEAL_MS);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      cancelHold();
    }
  };

  return (
    <section className="flex-1 min-h-0 w-full max-w-lg mx-auto px-4 py-4 sm:py-6 flex flex-col justify-between items-center text-center">
      {/* Top quiet match status & sheet indicator */}
      <div className="shrink-0 flex flex-col items-center gap-1.5">
        <MatchStatusLine
          language={language}
          score={score}
          sheetsRemaining={sheetsRemaining}
          totalSheets={totalSheets}
        />
        <div className="font-mono-num text-xs font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
          {t.sheetNumber} {sheetNumber}/{totalSheets}
          {layersOnEasel > 0 && (
            <>
              {' '}· {t.layersOnEasel}: {layersOnEasel}
            </>
          )}
        </div>
      </div>

      {/* Central Privacy Handoff Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full cardboard-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-4 my-auto"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#1898AA]/15 text-[#1898AA] dark:text-[#6EE0F0] flex items-center justify-center">
          <EyeOff className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wide text-[#0F3544]/65 dark:text-[#F1ECE1]/65">
            {t.passToArtistTitle}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F3544] dark:text-[#F4B93B] text-balance break-words">
            {artistName}
          </h1>
        </div>

        <p className="text-sm text-[#0F3544]/75 dark:text-[#F1ECE1]/75 max-w-xs leading-relaxed">
          {t.passToArtistHint}
        </p>
      </motion.div>

      {/* Bottom Thumb-Zone Hold-to-Reveal CTA */}
      <div className="shrink-0 w-full pt-3">
        <button
          type="button"
          onPointerDown={beginHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onContextMenu={(e) => e.preventDefault()}
          className={`relative overflow-hidden w-full min-h-[54px] px-5 rounded-xl font-bold text-base flex items-center justify-center gap-2.5 shadow-md select-none canvas-lock transition-transform whitespace-nowrap ${
            holding
              ? 'bg-[#0F3544] dark:bg-[#23323B] text-[#F1ECE1] scale-[0.985]'
              : 'bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E]'
          }`}
        >
          {/* Smooth golden fill sweep during hold */}
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ scaleX: holding ? 1 : 0 }}
            transition={
              holding
                ? { duration: HOLD_REVEAL_MS / 1000, ease: 'linear' }
                : { duration: 0.14, ease: 'easeOut' }
            }
            className="absolute inset-0 bg-[#F4B93B] origin-left pointer-events-none"
          />

          <Paintbrush
            className={`relative z-10 w-5 h-5 shrink-0 transition-colors ${
              holding ? 'text-[#131A1E]' : ''
            }`}
          />
          <span
            className={`relative z-10 transition-colors ${
              holding ? 'text-[#131A1E]' : ''
            }`}
          >
            {holding ? t.holdToRevealShort : t.iAmReady}
          </span>
        </button>
      </div>
    </section>
  );
};
