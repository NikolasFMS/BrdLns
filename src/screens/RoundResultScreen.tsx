import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Download,
  Flag,
  ListOrdered,
  Play,
  Square,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EaselCanvas } from '../components/EaselCanvas';
import { MatchStatusLine } from '../components/MatchStatusLine';
import { WordCardModal } from '../components/WordCardModal';
import { TRANSLATIONS } from '../i18n/translations';
import type { CompletedRound, Language } from '../types/game';
import { downloadArtworkPng } from '../utils/canvasRenderer';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface RoundResultScreenProps {
  language: Language;
  round: CompletedRound;
  word: string;
  usedWordsOnCard: number[];
  outcome: 'guessed' | 'surrendered' | 'out_of_sheets';
  score: number;
  sheetsRemaining: number;
  totalSheets: number;
  nextCriticName: string;
  onProceed: () => void;
}

const VICTORY_RAYS = [-62, -31, 0, 31, 62];

export const RoundResultScreen: React.FC<RoundResultScreenProps> = ({
  language,
  round,
  word,
  usedWordsOnCard,
  outcome,
  score,
  sheetsRemaining,
  totalSheets,
  nextCriticName,
  onProceed,
}) => {
  const t = TRANSLATIONS[language];
  const [showCardModal, setShowCardModal] = useState(false);
  const [replayCount, setReplayCount] = useState<number | null>(null);

  const isGameOverNext = sheetsRemaining <= 0;
  const isWin = outcome === 'guessed';
  const canReplay = round.layers.length > 1;
  const isReplaying = replayCount !== null;

  useEffect(() => {
    setReplayCount(null);
  }, [round.roundNumber]);

  useEffect(() => {
    if (replayCount === null) return;
    if (replayCount >= round.layers.length) {
      const doneTimer = window.setTimeout(() => setReplayCount(null), 900);
      return () => window.clearTimeout(doneTimer);
    }
    const stepTimer = window.setTimeout(() => {
      setReplayCount((prev) => (prev !== null ? prev + 1 : null));
    }, 620);
    return () => window.clearTimeout(stepTimer);
  }, [replayCount, round.layers.length]);

  const displayedLayers =
    replayCount !== null ? round.layers.slice(0, replayCount) : round.layers;
  const activeReplayLayer =
    replayCount !== null ? round.layers[replayCount - 1] ?? null : null;

  const toggleReplay = () => {
    soundEngine.playTap();
    hapticsEngine.tap();
    if (isReplaying) {
      setReplayCount(null);
    } else {
      setReplayCount(1);
    }
  };

  return (
    <section className="flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 py-2.5 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2.5">
      {/* Left/Center Final Artwork Gallery Presentation + Optional Timelapse Overlay */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="flex-1 min-h-0 lg:col-span-6 flex items-center justify-center relative"
      >
        <div className="relative w-full max-w-[min(70vw,calc(100dvh-330px))] sm:max-w-[320px] lg:max-w-[400px]">
          <EaselCanvas
            layers={displayedLayers}
            animateLatest={isReplaying}
            playSnapSound={isReplaying}
          />

          {/* Subtle warm gallery sheen sweeping across the winning artwork once on reveal */}
          {isWin && !isReplaying && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
              <motion.div
                initial={{ x: '-125%', opacity: 0.7 }}
                animate={{ x: '150%', opacity: 0 }}
                transition={{ duration: 0.75, delay: 0.14, ease: 'easeOut' }}
                className="absolute inset-y-0 w-1/2 -skew-x-18 bg-gradient-to-r from-transparent via-[#F4B93B]/35 to-transparent"
              />
            </div>
          )}

          {/* Compact artist & step caption during timelapse replay (zero layout shift) */}
          <AnimatePresence>
            {activeReplayLayer && (
              <motion.div
                key={activeReplayLayer.id}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="pointer-events-none absolute top-3 inset-x-3 flex justify-center"
              >
                <div className="px-2.5 py-1 rounded-lg bg-[#131A1E]/85 text-[#F1ECE1] text-xs font-semibold font-mono-num shadow-md backdrop-blur-xs truncate max-w-full">
                  {replayCount}/{round.layers.length} · {activeReplayLayer.artistName}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Outcome Card & Next Round CTA */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="shrink-0 lg:col-span-6 flex flex-col gap-2.5"
      >
        <div className="relative overflow-hidden cardboard-panel rounded-2xl p-3.5 sm:p-5 text-center lg:text-left space-y-2">
          {/* Restrained geometric ink-ray burst + +1 stamp on win */}
          {isWin && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3.5 right-4 flex items-center justify-center"
            >
              {VICTORY_RAYS.map((deg, idx) => (
                <motion.span
                  key={deg}
                  initial={{ opacity: 0, scaleY: 0, rotate: deg }}
                  animate={{ opacity: [0, 0.95, 0], scaleY: [0.25, 1.25, 0.5], y: [0, -11, -18] }}
                  transition={{ duration: 0.78, delay: 0.12 + idx * 0.04, ease: 'easeOut' }}
                  className="absolute w-0.5 h-3.5 rounded-full bg-[#F4B93B] origin-bottom"
                />
              ))}
              <motion.span
                initial={{ opacity: 0, scale: 0.4, y: 8 }}
                animate={{ opacity: 1, scale: [0.4, 1.18, 1], y: 0 }}
                transition={{ duration: 0.42, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="font-mono-num text-base font-extrabold text-emerald-600 dark:text-emerald-400"
              >
                +1
              </motion.span>
            </div>
          )}

          {/* Animated Status Header */}
          <div className="inline-flex items-center gap-2 text-sm font-bold justify-center lg:justify-start">
            {isWin ? (
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-emerald-500" aria-hidden="true">
                <motion.circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  initial={{ pathLength: 0, opacity: 0.3 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.38, ease: 'easeOut' }}
                />
                <motion.path
                  d="M7.5 12.3 L10.6 15.4 L16.6 9.2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.28, delay: 0.2, ease: 'easeOut' }}
                />
              </svg>
            ) : (
              <motion.span
                initial={{ x: 0 }}
                animate={{ x: [0, -3, 3, -1.5, 0] }}
                transition={{ duration: 0.36, delay: 0.12 }}
                className="inline-flex"
              >
                <Flag className="w-5 h-5 text-rose-500 shrink-0" />
              </motion.span>
            )}
            <span className={isWin ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {isWin
                ? t.roundWonTitle
                : outcome === 'out_of_sheets'
                ? t.roundOutTitle
                : t.roundSurrenderedTitle}
            </span>
          </div>

          {/* Staggered Secret Word Reveal with golden brush rule on win */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-xs opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">{t.wordWas}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-[#0F3544] dark:text-[#F4B93B] break-words leading-tight">
              {word}
            </h1>
            {isWin && (
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.36, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="mt-1.5 mx-auto lg:mx-0 w-20 h-[3px] rounded-full bg-gradient-to-r from-[#F4B93B] to-[#1898AA] origin-center lg:origin-left"
              />
            )}
          </motion.div>

          {/* Match Status & Round Summary */}
          <div className="pt-1.5 border-t border-[#0F3544]/10 dark:border-white/10 space-y-1.5">
            <MatchStatusLine
              language={language}
              score={score}
              sheetsRemaining={sheetsRemaining}
              totalSheets={totalSheets}
              className="lg:justify-start"
            />
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-0.5 text-xs font-mono-num text-[#0F3544]/75 dark:text-[#F1ECE1]/75">
              <span>
                {t.sheetsSpent}: <strong>{round.sheetsUsed + (round.penaltySheet ? 1 : 0)}</strong>
                {round.penaltySheet ? ' (+1)' : ''}
              </span>
              {!isGameOverNext && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.nextCritic}: <strong>{nextCriticName}</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Utility Row: Replay Timelapse + Card Words + Download PNG */}
          <div className="pt-1 flex items-center justify-center lg:justify-start gap-2">
            {canReplay && (
              <button
                type="button"
                onClick={toggleReplay}
                aria-label={isReplaying ? t.stopReplay : t.replayLayers}
                title={isReplaying ? t.stopReplay : t.replayLayers}
                className={`min-h-[38px] px-2.5 sm:px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap ${
                  isReplaying
                    ? 'border-[#1898AA] bg-[#1898AA] text-white'
                    : 'border-[#0F3544]/15 dark:border-white/14 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] hover:bg-[#0F3544]/10 dark:hover:bg-white/10'
                }`}
              >
                {isReplaying ? (
                  <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current text-[#1898AA] dark:text-[#6EE0F0] shrink-0" />
                )}
                <span>{isReplaying ? t.stopReplay : t.replayLayers}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                setShowCardModal(true);
              }}
              aria-label={t.viewCardWords}
              title={t.viewCardWords}
              className="min-h-[38px] min-w-[38px] px-2.5 sm:px-3 rounded-lg border border-[#0F3544]/15 dark:border-white/14 bg-[#0F3544]/5 dark:bg-white/6 text-xs font-semibold text-[#0F3544] dark:text-[#F1ECE1] inline-flex items-center justify-center gap-1.5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-95 transition whitespace-nowrap"
            >
              <ListOrdered className="w-3.5 h-3.5 text-[#1898AA] dark:text-[#6EE0F0] shrink-0" />
              <span className="hidden sm:inline">{t.viewCardWords}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                downloadArtworkPng(round.layers, word, round.roundNumber, language);
              }}
              aria-label={t.saveArtwork}
              title={t.saveArtwork}
              className="min-h-[38px] min-w-[38px] px-2.5 sm:px-3 rounded-lg border border-[#0F3544]/15 dark:border-white/14 bg-[#0F3544]/5 dark:bg-white/6 text-xs font-semibold text-[#0F3544] dark:text-[#F1ECE1] inline-flex items-center justify-center gap-1.5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-95 transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.saveArtwork}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onProceed}
          className="w-full min-h-[50px] px-5 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
        >
          {isGameOverNext ? (
            <>
              <Trophy className="w-5 h-5 shrink-0" />
              <span>{t.viewResultsBtn}</span>
            </>
          ) : (
            <>
              <span>{t.nextRoundBtn}</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </>
          )}
        </button>
      </motion.div>

      <AnimatePresence>
        {showCardModal && (
          <WordCardModal
            language={language}
            cardId={round.cardId}
            activeWordIndex={round.wordIndex}
            usedWordsOnCard={usedWordsOnCard}
            allowReplace={false}
            onClose={() => setShowCardModal(false)}
          />
        )}
      </AnimatePresence>
    </section>
  );
};
