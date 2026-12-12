import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Download, Flag, ListOrdered, Trophy } from 'lucide-react';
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
  const isGameOverNext = sheetsRemaining <= 0;
  const isWin = outcome === 'guessed';

  return (
    <section className="flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 py-3 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2.5">
      {/* Left/Center Final Artwork Thumbnail */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 min-h-0 lg:col-span-6 flex items-center justify-center"
      >
        <div className="w-full max-w-[min(74vw,calc(100dvh-310px))] sm:max-w-[320px] lg:max-w-[400px]">
          <EaselCanvas layers={round.layers} />
        </div>
      </motion.div>

      {/* Outcome Card & Next Round CTA */}
      <div className="shrink-0 lg:col-span-6 flex flex-col gap-3">
        <div className="cardboard-panel rounded-2xl p-4 sm:p-5 text-center lg:text-left space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-bold justify-center lg:justify-start">
            {isWin ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <Flag className="w-5 h-5 text-rose-500" />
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
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-[#0F3544] dark:text-[#F4B93B]">
              {word}
            </h1>
          </div>

          {/* Non-duplicated round stats (sheetsRemaining already shown in top header) */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1 text-xs font-mono-num text-[#0F3544]/75 dark:text-[#F1ECE1]/75 pt-1">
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

          <div className="pt-1 flex items-center justify-center lg:justify-start gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                setShowCardModal(true);
              }}
              className="min-h-[38px] px-3 rounded-lg border border-[#0F3544]/15 dark:border-white/14 bg-[#0F3544]/5 dark:bg-white/6 text-xs font-semibold text-[#0F3544] dark:text-[#F1ECE1] inline-flex items-center gap-1.5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-95 transition whitespace-nowrap"
            >
              <ListOrdered className="w-3.5 h-3.5 text-[#1898AA] dark:text-[#6EE0F0]" />
              <span>{t.viewCardWords}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                downloadArtworkPng(round.layers, word, round.roundNumber);
              }}
              className="min-h-[38px] px-3 rounded-lg border border-[#0F3544]/15 dark:border-white/14 bg-[#0F3544]/5 dark:bg-white/6 text-xs font-semibold text-[#0F3544] dark:text-[#F1ECE1] inline-flex items-center gap-1.5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-95 transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.saveArtwork}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onProceed}
          className="w-full min-h-[52px] px-5 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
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
