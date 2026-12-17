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
const CELEBRATION_RAYS = [-70, -42, -14, 14, 42, 70];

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
  const [scoreSettled, setScoreSettled] = useState(score <= 0);

  const isHighTier = score >= 6;

  // Smooth final score count-up with crisp landing beat
  useEffect(() => {
    if (score <= 0) {
      setDisplayScore(0);
      setScoreSettled(true);
      return;
    }
    setScoreSettled(false);
    let current = 0;
    const stepMs = Math.max(45, Math.min(105, Math.round(540 / score)));
    const timer = window.setInterval(() => {
      current += 1;
      setDisplayScore(current);
      if (current >= score) {
        window.clearInterval(timer);
        setScoreSettled(true);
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
      {/* Gallery Exhibition Plaque: Choreographed Score & Rating Card */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden shrink-0 lg:col-span-6 cardboard-panel rounded-2xl p-3.5 sm:p-6 text-center lg:text-left space-y-2"
      >
        {/* Warm golden exhibition sweep across plaque */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '-130%', opacity: isHighTier ? 0.85 : 0.45 }}
          animate={{ x: '160%', opacity: 0 }}
          transition={{ duration: 0.9, delay: 0.16, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-18 bg-gradient-to-r from-transparent via-[#F4B93B]/25 to-transparent"
        />

        {/* Trophy Header with geometric halo pulse */}
        <div className="flex items-center justify-center lg:justify-start gap-2 text-xs font-mono-num font-bold text-[#1898AA] dark:text-[#6EE0F0]">
          <span className="relative inline-flex items-center justify-center">
            {isHighTier && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.7, opacity: 0.75 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.85, delay: 0.2, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border border-[#F4B93B]"
              />
            )}
            <motion.span
              initial={{ scale: 0.6, rotate: -14 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.08 }}
              className="inline-flex"
            >
              <Trophy className="w-4 h-4 text-[#F4B93B]" />
            </motion.span>
          </span>
          <span>{t.gameOverTitle}</span>
        </div>

        {/* Score Count-up & Rating Tier */}
        <div className="relative flex items-baseline justify-center lg:justify-start gap-3">
          <div className="relative inline-flex items-center justify-center">
            {/* Subtle geometric burst behind the score right when count-up settles */}
            {scoreSettled && score > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {CELEBRATION_RAYS.map((deg, idx) => (
                  <motion.span
                    key={deg}
                    initial={{ opacity: 0, scaleY: 0, rotate: deg }}
                    animate={{
                      opacity: [0, isHighTier ? 0.9 : 0.55, 0],
                      scaleY: [0.3, 1.2, 0.4],
                      y: [0, -24, -34],
                    }}
                    transition={{ duration: 0.72, delay: idx * 0.03, ease: 'easeOut' }}
                    className="absolute w-0.5 h-3.5 rounded-full bg-[#F4B93B] origin-bottom"
                  />
                ))}
              </div>
            )}

            <motion.span
              animate={scoreSettled && score > 0 ? { scale: [1, 1.16, 1] } : undefined}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-5xl sm:text-6xl font-bold text-[#0F3544] dark:text-[#F4B93B] font-mono-num leading-none"
            >
              {displayScore}
            </motion.span>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="text-left"
          >
            <div className="text-xs opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">
              {t.finalScoreLabel}
            </div>
            <div className="font-display text-xl sm:text-2xl font-bold text-[#0F3544] dark:text-[#F1ECE1] leading-tight">
              {rating.label}
            </div>
          </motion.div>
        </div>

        {/* Animated exhibition plaque divider */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.42, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto lg:mx-0 w-24 h-[2px] rounded-full bg-gradient-to-r from-[#F4B93B] via-[#1898AA] to-transparent origin-center lg:origin-left"
        />

        <motion.p
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.24 }}
          className="text-xs sm:text-sm leading-snug text-[#0F3544]/80 dark:text-[#F1ECE1]/80"
        >
          {rating.description}
        </motion.p>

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
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 min-h-0 lg:col-span-6 flex flex-col items-center justify-center gap-2 perspective-card"
      >
        {selectedRound ? (
          <>
            <div className="relative w-full max-w-[min(56vw,calc(100dvh-348px))] sm:max-w-[270px] lg:max-w-[360px] overflow-visible">
              <AnimatePresence mode="wait" custom={swipeDir}>
                <motion.div
                  key={selectedRound.roundNumber}
                  custom={swipeDir}
                  initial={{ opacity: 0, x: swipeDir * 36, rotateY: swipeDir * -8 }}
                  animate={{ opacity: 1, x: 0, rotateY: 0 }}
                  exit={{ opacity: 0, x: swipeDir * -36, rotateY: swipeDir * 8 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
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
      </motion.div>

      {/* Mobile Bottom Actions */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.18 }}
        className="shrink-0 lg:hidden flex items-center gap-2"
      >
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
      </motion.div>
    </section>
  );
};
