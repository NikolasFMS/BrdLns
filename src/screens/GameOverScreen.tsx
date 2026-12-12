import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Home,
  Play,
  RotateCcw,
  Square,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { EaselCanvas } from '../components/EaselCanvas';
import { WORD_CARDS } from '../data/cards';
import { getRatingForScore, TRANSLATIONS } from '../i18n/translations';
import type { CompletedRound, Language } from '../types/game';
import { downloadArtworkPng } from '../utils/canvasRenderer';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface GameOverScreenProps {
  language: Language;
  score: number;
  history: CompletedRound[];
  onPlayAgain: () => void;
  onHome: () => void;
}

const SWIPE_THRESHOLD_PX = 45;

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  language,
  score,
  history,
  onPlayAgain,
  onHome,
}) => {
  const t = TRANSLATIONS[language];
  const rating = getRatingForScore(score, language);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [swipeDir, setSwipeDir] = useState(1);
  const [replayCount, setReplayCount] = useState<number | null>(null);
  const [displayScore, setDisplayScore] = useState(0);

  // Smooth final score count-up on entry
  useEffect(() => {
    if (score <= 0) {
      setDisplayScore(0);
      return;
    }
    let current = 0;
    const stepMs = Math.max(45, Math.min(110, Math.round(520 / score)));
    const timer = window.setInterval(() => {
      current += 1;
      setDisplayScore(current);
      if (current >= score) {
        window.clearInterval(timer);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [score]);

  const selectedRound = history[galleryIdx] ?? null;
  const selectedWord = selectedRound
    ? WORD_CARDS[selectedRound.cardId]?.[language]?.[selectedRound.wordIndex] ?? ''
    : '';
  const canReplay = Boolean(selectedRound && selectedRound.layers.length > 1);
  const isReplaying = replayCount !== null;

  // Stop timelapse if user switches gallery artwork
  useEffect(() => {
    setReplayCount(null);
  }, [galleryIdx]);

  useEffect(() => {
    if (replayCount === null || !selectedRound) return;
    if (replayCount >= selectedRound.layers.length) {
      const doneTimer = window.setTimeout(() => setReplayCount(null), 900);
      return () => window.clearTimeout(doneTimer);
    }
    const stepTimer = window.setTimeout(() => {
      setReplayCount((prev) => (prev !== null ? prev + 1 : null));
    }, 620);
    return () => window.clearTimeout(stepTimer);
  }, [replayCount, selectedRound]);

  const stepGallery = (delta: number) => {
    if (history.length <= 1) return;
    soundEngine.playTap();
    hapticsEngine.tap();
    setSwipeDir(delta >= 0 ? 1 : -1);
    setGalleryIdx((prev) => (prev + delta + history.length) % history.length);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (history.length <= 1) return;
    if (info.offset.x <= -SWIPE_THRESHOLD_PX || info.velocity.x < -300) {
      stepGallery(1);
    } else if (info.offset.x >= SWIPE_THRESHOLD_PX || info.velocity.x > 300) {
      stepGallery(-1);
    }
  };

  const toggleReplay = () => {
    if (!canReplay) return;
    soundEngine.playTap();
    hapticsEngine.tap();
    setReplayCount((prev) => (prev !== null ? null : 1));
  };

  const displayedLayers = selectedRound
    ? replayCount !== null
      ? selectedRound.layers.slice(0, replayCount)
      : selectedRound.layers
    : [];
  const activeReplayLayer =
    selectedRound && replayCount !== null
      ? selectedRound.layers[replayCount - 1] ?? null
      : null;

  return (
    <section className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 py-2.5 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2">
      {/* Score & Official Rating Tier Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26 }}
        className="shrink-0 lg:col-span-6 cardboard-panel rounded-2xl p-3.5 sm:p-6 text-center lg:text-left space-y-2"
      >
        <div className="flex items-center justify-center lg:justify-start gap-2 text-xs font-mono-num font-bold text-[#1898AA] dark:text-[#6EE0F0]">
          <Trophy className="w-4 h-4 text-[#F4B93B]" />
          <span>{t.gameOverTitle}</span>
        </div>

        <div className="flex items-baseline justify-center lg:justify-start gap-3">
          <span className="font-display text-5xl sm:text-6xl font-bold text-[#0F3544] dark:text-[#F4B93B] font-mono-num leading-none">
            {displayScore}
          </span>
          <div className="text-left">
            <div className="text-xs opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">
              {t.finalScoreLabel}
            </div>
            <div className="font-display text-xl sm:text-2xl font-bold text-[#0F3544] dark:text-[#F1ECE1]">
              {rating.label}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm leading-snug text-[#0F3544]/80 dark:text-[#F1ECE1]/80">
          {rating.description}
        </p>

        {/* Desktop Buttons */}
        <div className="hidden lg:grid grid-cols-2 gap-2.5 pt-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[48px] px-4 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{t.playAgain}</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="min-h-[48px] px-4 rounded-xl border border-[#0F3544]/18 dark:border-white/16 text-[#0F3544] dark:text-[#F1ECE1] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/8 active:scale-[0.98] transition whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>{t.homeMenu}</span>
          </button>
        </div>
      </motion.div>

      {/* Interactive Swipeable Match Artwork Gallery */}
      <div className="flex-1 min-h-0 lg:col-span-6 flex flex-col items-center justify-center gap-2">
        {selectedRound ? (
          <>
            <div className="relative w-full max-w-[min(56vw,calc(100dvh-344px))] sm:max-w-[270px] lg:max-w-[360px] overflow-visible">
              <AnimatePresence mode="wait" custom={swipeDir}>
                <motion.div
                  key={selectedRound.roundNumber}
                  custom={swipeDir}
                  initial={{ opacity: 0, x: swipeDir * 36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: swipeDir * -36 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  drag={history.length > 1 ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.22}
                  onDragEnd={handleDragEnd}
                  className={history.length > 1 ? 'cursor-grab active:cursor-grabbing touch-pan-y' : ''}
                >
                  <EaselCanvas
                    layers={displayedLayers}
                    animateLatest={isReplaying}
                    playSnapSound={isReplaying}
                    compact
                  />
                </motion.div>
              </AnimatePresence>

              {/* Timelapse artist overlay */}
              <AnimatePresence>
                {activeReplayLayer && (
                  <motion.div
                    key={activeReplayLayer.id}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="pointer-events-none absolute top-2 inset-x-2 flex justify-center"
                  >
                    <div className="px-2 py-0.5 rounded-md bg-[#131A1E]/85 text-[#F1ECE1] text-[11px] font-semibold font-mono-num shadow truncate max-w-full">
                      {replayCount}/{selectedRound.layers.length} · {activeReplayLayer.artistName}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="w-full max-w-sm flex items-center justify-between gap-1.5 px-1">
              <button
                type="button"
                onClick={() => stepGallery(-1)}
                disabled={history.length <= 1}
                aria-label="Previous"
                className="min-h-[40px] min-w-[40px] shrink-0 rounded-xl border border-[#0F3544]/15 dark:border-white/15 flex items-center justify-center text-[#0F3544] dark:text-[#F1ECE1] disabled:opacity-30 active:scale-95 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="min-w-0 flex-1 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  {selectedRound.guessed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  )}
                  <span className="font-display text-base sm:text-lg font-bold text-[#0F3544] dark:text-[#F4B93B] truncate">
                    {selectedWord}
                  </span>
                </div>
                <div className="text-[11px] font-mono-num opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">
                  {galleryIdx + 1}/{history.length} · {selectedRound.sheetsUsed} {t.sheets.toLowerCase()}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {canReplay && (
                  <button
                    type="button"
                    onClick={toggleReplay}
                    aria-label={isReplaying ? t.stopReplay : t.replayLayers}
                    title={isReplaying ? t.stopReplay : t.replayLayers}
                    className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center active:scale-95 transition ${
                      isReplaying
                        ? 'border-[#1898AA] bg-[#1898AA] text-white'
                        : 'border-[#0F3544]/15 dark:border-white/15 text-[#1898AA] dark:text-[#6EE0F0]'
                    }`}
                  >
                    {isReplaying ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    downloadArtworkPng(
                      selectedRound.layers,
                      selectedWord,
                      selectedRound.roundNumber,
                      language
                    );
                  }}
                  aria-label={t.saveArtwork}
                  title={t.saveArtwork}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0F3544]/15 dark:border-white/15 flex items-center justify-center text-[#0F3544] dark:text-[#F1ECE1] active:scale-95 transition"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => stepGallery(1)}
                  disabled={history.length <= 1}
                  aria-label="Next"
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0F3544]/15 dark:border-white/15 flex items-center justify-center text-[#0F3544] dark:text-[#F1ECE1] disabled:opacity-30 active:scale-95 transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">{t.galleryEmpty}</p>
        )}
      </div>

      {/* Mobile Bottom Actions */}
      <div className="shrink-0 lg:hidden flex items-center gap-2">
        <button
          type="button"
          onClick={onHome}
          className="shrink-0 min-h-[48px] px-3.5 rounded-xl border border-[#0F3544]/18 dark:border-white/16 bg-[#FBF9F4] dark:bg-[#1B252B] text-[#0F3544] dark:text-[#F1ECE1] font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>{t.homeMenu}</span>
        </button>
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>{t.playAgain}</span>
        </button>
      </div>
    </section>
  );
};
