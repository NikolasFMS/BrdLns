import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flag,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EaselCanvas } from '../components/EaselCanvas';
import { MatchStatusLine } from '../components/MatchStatusLine';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, SheetLayer } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface EaselGuessScreenProps {
  language: Language;
  criticName: string;
  layers: SheetLayer[];
  score: number;
  sheetsRemaining: number;
  totalSheets: number;
  attemptsLeft: number;
  surrenderPenalty: boolean;
  onToggleAttempt: (attemptsLeft: number) => void;
  onGuessed: () => void;
  onNextArtist: () => void;
  onGiveUp: () => void;
}

export const EaselGuessScreen: React.FC<EaselGuessScreenProps> = ({
  language,
  criticName,
  layers,
  score,
  sheetsRemaining,
  totalSheets,
  attemptsLeft,
  surrenderPenalty,
  onToggleAttempt,
  onGuessed,
  onNextArtist,
  onGiveUp,
}) => {
  const t = TRANSLATIONS[language];
  const [confirmSurrender, setConfirmSurrender] = useState(false);
  const isFinalSheet = sheetsRemaining <= 0;
  const missesCount = Math.max(0, Math.min(2, 2 - attemptsLeft));

  useEffect(() => {
    if (!confirmSurrender) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmSurrender(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmSurrender]);

  // Progressive attempt-confirmation -> next artist (or finish on final sheet)
  const handleProgressiveAction = () => {
    if (attemptsLeft > 0) {
      onToggleAttempt(attemptsLeft - 1);
      return;
    }
    if (isFinalSheet) {
      onGiveUp();
    } else {
      onNextArtist();
    }
  };

  const handleUndoAttempt = () => {
    if (attemptsLeft < 2) {
      onToggleAttempt(attemptsLeft + 1);
    }
  };

  const renderAttemptPips = () => (
    <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
      {[0, 1].map((idx) => {
        const missed = idx < missesCount;
        return (
          <span
            key={idx}
            className={`w-4 h-4 rounded-full flex items-center justify-center border transition-colors ${
              missed
                ? 'bg-[#DC2626]/20 border-[#DC2626]/60 text-[#DC2626] dark:text-[#FB7185]'
                : 'border-current/35 bg-transparent'
            }`}
          >
            {missed && <X className="w-2.5 h-2.5 stroke-[3]" />}
          </span>
        );
      })}
    </span>
  );

  const renderProgressiveButton = (compactMobile: boolean) => {
    const isReadyToAdvance = attemptsLeft === 0;
    const minH = compactMobile ? 'min-h-[46px]' : 'min-h-[50px]';

    let buttonTone =
      'border border-[#0F3544]/18 dark:border-white/16 bg-[#FBF9F4] dark:bg-[#1B252B] text-[#0F3544] dark:text-[#F1ECE1] hover:bg-[#0F3544]/6 dark:hover:bg-white/10';
    if (attemptsLeft === 1) {
      buttonTone =
        'border border-[#D97706]/50 bg-[#F4B93B]/18 dark:bg-[#F4B93B]/15 text-[#0F3544] dark:text-[#FDE68A] hover:bg-[#F4B93B]/28';
    } else if (isReadyToAdvance && !isFinalSheet) {
      buttonTone =
        'bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] shadow-md';
    } else if (isReadyToAdvance && isFinalSheet) {
      buttonTone =
        'bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-md';
    }

    const label =
      attemptsLeft === 2
        ? t.attemptMiss1
        : attemptsLeft === 1
        ? t.attemptMiss2
        : isFinalSheet
        ? t.finishNoGuessBtn
        : t.nextArtistBtn;

    return (
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <AnimatePresence initial={false}>
          {attemptsLeft < 2 && (
            <motion.button
              key="undo-attempt"
              type="button"
              initial={{ opacity: 0, width: 0, scale: 0.85 }}
              animate={{ opacity: 1, width: 44, scale: 1 }}
              exit={{ opacity: 0, width: 0, scale: 0.85 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={handleUndoAttempt}
              aria-label={t.undoAttempt}
              title={t.undoAttempt}
              className={`shrink-0 ${minH} rounded-xl border border-[#0F3544]/16 dark:border-white/16 bg-[#FBF9F4] dark:bg-[#1B252B] text-[#0F3544] dark:text-[#F1ECE1] flex items-center justify-center overflow-hidden active:scale-95 transition`}
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
            </motion.button>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={handleProgressiveAction}
          className={`relative overflow-hidden flex-1 min-w-0 ${minH} px-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition whitespace-nowrap ${buttonTone}`}
        >
          {/* Subtle bottom progress track for attempts 1/2 -> 2/2 */}
          {!isReadyToAdvance && (
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ scaleX: missesCount / 2 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-0 inset-x-0 h-[3px] bg-[#F4B93B] origin-left pointer-events-none"
            />
          )}

          {!isReadyToAdvance && renderAttemptPips()}

          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={`step-${attemptsLeft}-${isFinalSheet ? 'final' : 'normal'}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center gap-1.5"
            >
              {isReadyToAdvance && isFinalSheet && <XCircle className="w-4 h-4 shrink-0" />}
              <span>{label}</span>
              {isReadyToAdvance && !isFinalSheet && <ArrowRight className="w-4 h-4 shrink-0" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    );
  };

  return (
    <section className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-4 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2">
      {/* Top Info Strip (Right Column on Desktop) */}
      <div className="shrink-0 lg:col-span-5 lg:order-2 flex flex-col gap-2">
        <div className="cardboard-panel rounded-2xl px-3.5 py-2.5 sm:p-4 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
                {t.criticTurnBanner}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3544] dark:text-[#F4B93B] leading-tight break-words">
                {criticName}
              </h1>
            </div>
          </div>

          {/* Relocated compact Match HUD (Score · Sheet Stack · Layers) */}
          <div className="pt-1.5 border-t border-[#0F3544]/10 dark:border-white/10">
            <MatchStatusLine
              language={language}
              score={score}
              sheetsRemaining={sheetsRemaining}
              totalSheets={totalSheets}
              extraLabel={t.layersOnEasel}
              extraValue={layers.length}
              align="between"
            />
          </div>
        </div>

        {isFinalSheet && (
          <div className="px-3 py-1.5 rounded-xl bg-[#D97706]/18 border border-[#D97706]/40 text-[#92400E] dark:text-[#FCD34D] text-xs font-semibold text-center">
            {t.finalSheetWarning}
          </div>
        )}

        {/* Desktop Action Buttons */}
        <div className="hidden lg:flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={onGuessed}
            className="w-full min-h-[54px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{t.guessedBtn}</span>
          </button>

          <div className="flex items-center gap-2">
            {renderProgressiveButton(false)}

            {!isFinalSheet && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  setConfirmSurrender(true);
                }}
                aria-label={t.giveUpBtn}
                className="shrink-0 min-h-[50px] px-3 rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#FB7185] font-bold text-xs flex flex-col items-center justify-center leading-tight active:scale-95 transition whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1">
                  <Flag className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.giveUpBtn}</span>
                </span>
                {surrenderPenalty && (
                  <span className="opacity-75 text-[10px] font-mono-num">{t.giveUpPenaltyNote}</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Center Composite Wooden Easel (reclaimed height makes easel larger & cleaner on mobile!) */}
      <div className="flex-1 min-h-0 lg:col-span-7 lg:order-1 flex items-center justify-center">
        <div className="w-full max-w-[min(90vw,calc(100dvh-268px))] sm:max-w-[min(82vw,calc(100dvh-276px))] lg:max-w-[min(510px,calc(100dvh-140px))]">
          <EaselCanvas layers={layers} animateLatest playSnapSound />
        </div>
      </div>

      {/* Mobile Bottom Thumb-Zone Action Controls */}
      <div className="shrink-0 lg:hidden space-y-2 pt-0.5">
        <button
          type="button"
          onClick={onGuessed}
          className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{t.guessedBtn}</span>
        </button>

        <div className="flex items-center gap-2">
          {renderProgressiveButton(true)}

          {!isFinalSheet && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                setConfirmSurrender(true);
              }}
              aria-label={t.giveUpBtn}
              title={surrenderPenalty ? `${t.giveUpBtn} (${t.giveUpPenaltyNote})` : t.giveUpBtn}
              className="shrink-0 min-h-[46px] px-2.5 sm:px-3 rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#FB7185] font-bold text-xs flex flex-col items-center justify-center leading-tight active:scale-95 transition whitespace-nowrap"
            >
              <Flag className="w-4 h-4 shrink-0" />
              {surrenderPenalty && (
                <span className="opacity-80 text-[10px] font-mono-num">{t.giveUpPenaltyNote}</span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Inline Surrender Confirmation Modal */}
      <AnimatePresence>
        {confirmSurrender && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setConfirmSurrender(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl cardboard-panel p-5 text-[#0F3544] dark:text-[#F1ECE1] space-y-3"
            >
              <h2 className="font-display text-xl font-bold">{t.confirmGiveUpTitle}</h2>
              <p className="text-sm opacity-85 leading-snug">
                {t.confirmGiveUpBody}{' '}
                {surrenderPenalty && sheetsRemaining > 0 ? t.confirmGiveUpPenalty : ''}
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSurrender(false)}
                  className="min-h-[44px] rounded-xl border border-[#0F3544]/18 dark:border-white/15 font-semibold text-sm active:scale-95 transition"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmSurrender(false);
                    onGiveUp();
                  }}
                  className="min-h-[44px] rounded-xl bg-[#DC2626] text-white font-bold text-sm active:scale-95 transition"
                >
                  {t.confirmYes}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
