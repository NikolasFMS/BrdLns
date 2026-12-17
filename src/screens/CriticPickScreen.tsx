import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MatchStatusLine } from '../components/MatchStatusLine';
import { WORD_CARDS } from '../data/cards';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

const HOLD_OPEN_MS = 520;

interface CriticPickScreenProps {
  language: Language;
  roundNumber: number;
  cardId: number;
  criticName: string;
  score: number;
  sheetsRemaining: number;
  totalSheets: number;
  usedWordsOnCard: number[];
  onPickWordNumber: (wordIndex: number) => void;
  onReplaceCard: () => void;
}

export const CriticPickScreen: React.FC<CriticPickScreenProps> = ({
  language,
  roundNumber,
  cardId,
  criticName,
  score,
  sheetsRemaining,
  totalSheets,
  usedWordsOnCard,
  onPickWordNumber,
  onReplaceCard,
}) => {
  const t = TRANSLATIONS[language];
  const [cardOpened, setCardOpened] = useState(false);
  const [holdingOpen, setHoldingOpen] = useState(false);

  const holdTimerRef = useRef<number | null>(null);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingOpen(false);
  }, []);

  // Reset to the Critic announcement & Hold-to-Open gate on every new round
  useEffect(() => {
    cancelHold();
    setCardOpened(false);
  }, [roundNumber, cancelHold]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const cardWords = (WORD_CARDS[cardId] ?? WORD_CARDS[0])[language];

  const completeHoldOpen = useCallback(() => {
    setHoldingOpen(false);
    setCardOpened(true);
    soundEngine.playTap();
    hapticsEngine.commit();
  }, []);

  const beginHoldOpen = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    cancelHold();
    setHoldingOpen(true);
    hapticsEngine.tap();

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      completeHoldOpen();
    }, HOLD_OPEN_MS);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      cancelHold();
      setHoldingOpen(true);
      hapticsEngine.tap();
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        completeHoldOpen();
      }, HOLD_OPEN_MS);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      cancelHold();
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!cardOpened ? (
        /* Step 1: Announce the Art Critic & Protect Card Behind Hold-to-Open Gate */
        <motion.section
          key="critic-gate"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 min-h-0 w-full max-w-lg mx-auto px-4 py-4 sm:py-6 flex flex-col justify-between items-center text-center"
        >
          {/* Top quiet match status + Round number */}
          <div className="shrink-0 flex flex-col items-center gap-1.5">
            <MatchStatusLine
              language={language}
              score={score}
              sheetsRemaining={sheetsRemaining}
              totalSheets={totalSheets}
            />
            <div className="font-mono-num text-xs font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
              {t.round} {roundNumber}
            </div>
          </div>

          {/* Central Critic Announcement & Privacy Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full cardboard-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-4 my-auto"
          >
            <div className="w-16 h-16 rounded-2xl bg-[#F4B93B]/18 text-[#B47B0E] dark:text-[#F4B93B] flex items-center justify-center">
              <EyeOff className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide text-[#0F3544]/65 dark:text-[#F1ECE1]/65">
                {t.criticRoundTitle}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F3544] dark:text-[#F4B93B] text-balance break-words leading-tight">
                {criticName}
              </h1>
            </div>

            <p className="text-sm text-[#0F3544]/75 dark:text-[#F1ECE1]/75 max-w-xs leading-relaxed">
              {t.revealCardGateHint}
            </p>
          </motion.div>

          {/* Bottom Thumb-Zone Hold-to-Open CTA */}
          <div className="shrink-0 w-full pt-3">
            <button
              type="button"
              onPointerDown={beginHoldOpen}
              onPointerUp={cancelHold}
              onPointerLeave={cancelHold}
              onPointerCancel={cancelHold}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              onContextMenu={(e) => e.preventDefault()}
              className={`relative overflow-hidden w-full min-h-[54px] px-3.5 sm:px-5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md select-none canvas-lock transition-transform whitespace-nowrap ${
                holdingOpen
                  ? 'bg-[#0F3544] dark:bg-[#23323B] text-[#F1ECE1] scale-[0.985]'
                  : 'bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E]'
              }`}
            >
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{ scaleX: holdingOpen ? 1 : 0 }}
                transition={
                  holdingOpen
                    ? { duration: HOLD_OPEN_MS / 1000, ease: 'linear' }
                    : { duration: 0.14, ease: 'easeOut' }
                }
                className="absolute inset-0 bg-[#F4B93B] origin-left pointer-events-none"
              />

              <Eye
                className={`relative z-10 w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0 transition-colors ${
                  holdingOpen ? 'text-[#131A1E]' : ''
                }`}
              />
              <span
                className={`relative z-10 transition-colors ${
                  holdingOpen ? 'text-[#131A1E]' : ''
                }`}
              >
                {holdingOpen ? t.holdToRevealShort : t.holdToOpenCard}
              </span>
            </button>
          </div>
        </motion.section>
      ) : (
        /* Step 2: Open Word Card (WordCardModal style, all 6 words immediately visible) */
        <motion.section
          key="critic-open-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 py-2 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2"
        >
          {/* Round Header (clean, no card-ID/deck-count clutter) */}
          <div className="shrink-0 lg:col-span-5 text-center lg:text-left space-y-1">
            <MatchStatusLine
              language={language}
              score={score}
              sheetsRemaining={sheetsRemaining}
              totalSheets={totalSheets}
              className="lg:justify-start"
            />
            <div className="text-xs font-mono-num font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
              {t.round} {roundNumber}
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F3544] dark:text-[#F4B93B] text-balance leading-tight">
              {t.criticRole}: {criticName}
            </h1>
            <p className="text-xs sm:text-sm text-[#0F3544]/75 dark:text-[#F1ECE1]/75 leading-snug max-w-sm mx-auto lg:mx-0">
              {t.criticPickHint}
            </p>
          </div>

          {/* Open Word Card styled identically to WordCardModal */}
          <div className="flex-1 lg:col-span-7 flex flex-col items-center justify-center min-h-0 perspective-card">
            <AnimatePresence mode="wait">
              <motion.div
                key={cardId}
                initial={{ opacity: 0, x: 24, rotateY: -8, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
                exit={{ opacity: 0, x: -24, rotateY: 8, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-[356px] sm:max-w-[392px] rounded-2xl cardboard-panel overflow-hidden text-[#0F3544] dark:text-[#F1ECE1] flex flex-col"
              >
                {/* Card Header (matches WordCardModal) */}
                <div className="shrink-0 flex items-center justify-between px-4 py-2.5 sm:py-3 border-b border-[#0F3544]/10 dark:border-white/10 gap-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide leading-tight">
                    {t.cardWordsModalTitle}
                  </h2>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      hapticsEngine.tap();
                      setCardOpened(false);
                    }}
                    aria-label={t.hideCardWords}
                    title={t.hideCardWords}
                    className="shrink-0 min-h-[36px] px-2.5 rounded-xl border border-[#0F3544]/15 dark:border-white/15 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#0F3544]/10 dark:hover:bg-white/12 active:scale-95 transition whitespace-nowrap"
                  >
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.hideCardWords}</span>
                  </button>
                </div>

                {/* 6 Official Yellow-Strip Word Slots — immediately visible */}
                <div className="p-3 sm:p-4 space-y-1.5">
                  {[0, 1, 2, 3, 4, 5].map((idx) => {
                    const isPlayed = usedWordsOnCard.includes(idx);
                    const word = cardWords[idx];
                    return (
                      <motion.button
                        key={idx}
                        type="button"
                        disabled={isPlayed}
                        onClick={() => onPickWordNumber(idx)}
                        initial={{ rotateX: -48, opacity: 0 }}
                        animate={{ rotateX: 0, opacity: 1 }}
                        transition={{
                          duration: 0.22,
                          delay: idx * 0.025,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`group w-full min-h-[44px] sm:min-h-[46px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition ${
                          isPlayed
                            ? 'bg-[#0F3544]/6 dark:bg-white/5 opacity-45 cursor-not-allowed'
                            : 'bg-[#F4B93B]/30 dark:bg-[#F4B93B]/18 hover:bg-[#F4B93B]/50 text-[#0F3544] dark:text-[#F1ECE1] active:scale-[0.98]'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full font-mono-num text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                            isPlayed
                              ? 'bg-[#0F3544]/12 dark:bg-white/10'
                              : 'bg-[#0F3544]/15 dark:bg-white/15 group-hover:bg-[#0F3544] group-hover:text-[#F9F8F3] dark:group-hover:bg-[#F4B93B] dark:group-hover:text-[#131A1E]'
                          }`}
                        >
                          {idx + 1}
                        </span>

                        <span
                          className={`flex-1 font-display text-base sm:text-lg font-bold tracking-wide leading-tight break-words ${
                            isPlayed ? 'line-through' : ''
                          }`}
                        >
                          {word}
                        </span>

                        {isPlayed ? (
                          <span className="shrink-0 text-[11px] font-medium whitespace-nowrap">
                            {t.wordAlreadyPlayed}
                          </span>
                        ) : (
                          <ChevronRight className="w-4 h-4 shrink-0 opacity-45 group-hover:opacity-90 group-hover:translate-x-0.5 transition" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Footer Action: Replace Card (matches WordCardModal) */}
                <div className="shrink-0 px-3 sm:px-4 py-2.5 border-t border-[#0F3544]/10 dark:border-white/10">
                  <button
                    type="button"
                    onClick={onReplaceCard}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#1898AA]/40 bg-[#1898AA]/12 hover:bg-[#1898AA]/20 text-[#0F3544] dark:text-[#6EE0F0] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition whitespace-nowrap"
                  >
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>{t.replaceCard}</span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
