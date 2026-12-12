import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Flag,
  ListOrdered,
  Play,
  Square,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EaselCanvas } from '../components/EaselCanvas';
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
  sheetsRemaining: number;
  nextCriticName: string;
  onProceed: () => void;
}

const VICTORY_RAYS = [-58, -28, 0, 28, 58];

export const RoundResultScreen: React.FC<RoundResultScreenProps> = ({
  language,
  round,
  word,
  usedWordsOnCard,
  outcome,
  sheetsRemaining,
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
      {/* Left/Center Final Artwork Thumbnail + Optional Timelapse Overlay */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 min-h-0 lg:col-span-6 flex items-center justify-center relative"
      >
        <div className="relative w-full max-w-[min(72vw,calc(100dvh-318px))] sm:max-w-[320px] lg:max-w-[400px]">
          <EaselCanvas
            layers={displayedLayers}
            animateLatest={isReplaying}
            playSnapSound={isReplaying}
          />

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
      <div className="shrink-0 lg:col-span-6 flex flex-col gap-2.5">
        <div className="relative overflow-hidden cardboard-panel rounded-2xl p-3.5 sm:p-5 text-center lg:text-left space-y-2">
          {/* Restrained geometric line-burst celebration on win */}
          {isWin && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 right-4 flex items-center justify-center"
            >
              {VICTORY_RAYS.map((deg, idx) => (
                <motion.span
                  key={deg}
                  initial={{ opacity: 0, scaleY: 0, rotate: deg }}
                  animate={{ opacity: [0, 0.9, 0], scaleY: [0.3, 1.15, 0.6], y: [0, -10, -16] }}
                  transition={{ duration: 0.72, delay: 0.06 + idx * 0.04, ease: 'easeOut' }}
                  className="absolute w-0.5 h-3.5 rounded-full bg-[#F4B93B] origin-bottom"
                />
              ))}
              <motion.span
                initial={{ opacity: 0, scale: 0.5, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.1 }}
                className="font-mono-num text-sm font-extrabold text-emerald-600 dark:text-emerald-400"
              >
                +1
              </motion.span>
            </div>
          )}

          <div className="inline-flex items-center gap-2 text-sm font-bold justify-center lg:justify-start">
            {isWin ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <Flag className="w-5 h-5 text-rose-500 shrink-0" />
            )}
            <span className={isWin ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {isWin
                ? t.roundWonTitle
                : outcome === 'out_of_sheets'
                ? t.roundOutTitle
                : t.roundSurrenderedTitle}
            </span>
          </div>

          <div>
            <p className="text-xs opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">{t.wordWas}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-[#0F3544] dark:text-[#F4B93B] break-words leading-tight">
              {word}
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1 text-xs font-mono-num text-[#0F3544]/75 dark:text-[#F1ECE1]/75 pt-0.5">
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

          {/* Utility Row: Replay Timelapse + Card Words + Download PNG (compact icon-friendly on mobile) */}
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
      </div>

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
