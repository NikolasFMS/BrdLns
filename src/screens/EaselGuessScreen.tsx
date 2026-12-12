import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Flag, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EaselCanvas } from '../components/EaselCanvas';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, SheetLayer } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface EaselGuessScreenProps {
  language: Language;
  criticName: string;
  layers: SheetLayer[];
  sheetsRemaining: number;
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
  sheetsRemaining,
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
  const shouldPromptNextArtist = !isFinalSheet && attemptsLeft === 0;

  useEffect(() => {
    if (!confirmSurrender) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmSurrender(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmSurrender]);

  return (
    <section className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-4 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2">
      {/* Top Info Strip (Right Column on Desktop) */}
      <div className="shrink-0 lg:col-span-5 lg:order-2 flex flex-col gap-2">
        <div className="cardboard-panel rounded-2xl px-3.5 py-2 sm:p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
              {t.criticTurnBanner}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3544] dark:text-[#F4B93B] truncate">
              {criticName}
            </h1>
          </div>

          <div className="text-right font-mono-num shrink-0">
            <div className="text-[11px] opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">
              {t.layersOnEasel}
            </div>
            <div className="text-lg font-bold text-[#0F3544] dark:text-[#F1ECE1]">
              {layers.length}
            </div>
          </div>
        </div>

        {/* Interactive 2-Attempt Tracker */}
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs font-medium text-[#0F3544]/75 dark:text-[#F1ECE1]/75">
            {t.attemptsLabel}
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2].map((num) => {
              const used = num <= 2 - attemptsLeft;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onToggleAttempt(used ? 2 - num + 1 : 2 - num)}
                  className={`min-h-[34px] px-3 rounded-lg font-mono-num text-xs font-bold border transition active:scale-95 whitespace-nowrap ${
                    used
                      ? 'bg-[#DC2626]/15 border-[#DC2626]/40 text-[#B91C1C] dark:text-[#FB7185] line-through'
                      : 'bg-[#0F3544]/6 dark:bg-white/8 border-[#0F3544]/15 dark:border-white/15 text-[#0F3544] dark:text-[#F1ECE1]'
                  }`}
                >
                  #{num}
                </button>
              );
            })}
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

          {!isFinalSheet ? (
            <div className="grid grid-cols-12 gap-2">
              <button
                type="button"
                onClick={onNextArtist}
                className={`col-span-8 min-h-[50px] px-4 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition whitespace-nowrap ${
                  shouldPromptNextArtist ? 'ring-2 ring-[#F4B93B] ring-offset-2 ring-offset-[#EFEBE2] dark:ring-offset-[#131A1E] shadow-md' : ''
                }`}
              >
                <span>{t.nextArtistBtn}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  setConfirmSurrender(true);
                }}
                className="col-span-4 min-h-[50px] px-2 rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#FB7185] font-bold text-xs flex flex-col items-center justify-center leading-tight active:scale-95 transition whitespace-nowrap"
              >
                <span>{t.giveUpBtn}</span>
                {surrenderPenalty && <span className="opacity-75 text-[10px]">{t.giveUpPenaltyNote}</span>}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onGiveUp}
              className="w-full min-h-[50px] px-4 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/12 text-[#B91C1C] dark:text-[#FB7185] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{t.finishNoGuessBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Center Composite Wooden Easel (synced drop animation + audio/haptics) */}
      <div className="flex-1 min-h-0 lg:col-span-7 lg:order-1 flex items-center justify-center">
        <div className="w-full max-w-[min(88vw,calc(100dvh-286px))] sm:max-w-[min(82vw,calc(100dvh-295px))] lg:max-w-[min(500px,calc(100dvh-140px))]">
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

        {!isFinalSheet ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNextArtist}
              className={`flex-1 min-w-0 min-h-[46px] px-3 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-sm flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98] transition whitespace-nowrap ${
                shouldPromptNextArtist ? 'ring-2 ring-[#F4B93B] ring-offset-2 ring-offset-[#EFEBE2] dark:ring-offset-[#131A1E] shadow-md' : ''
              }`}
            >
              <span>{t.nextArtistBtn}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                setConfirmSurrender(true);
              }}
              aria-label={t.giveUpBtn}
              className="shrink-0 min-h-[46px] px-3 rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#FB7185] font-bold text-xs flex flex-col items-center justify-center leading-tight active:scale-95 transition whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1">
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>{t.giveUpBtn}</span>
              </span>
              {surrenderPenalty && (
                <span className="opacity-75 text-[10px] font-mono-num">{t.giveUpPenaltyNote}</span>
              )}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onGiveUp}
            className="w-full min-h-[46px] px-4 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/12 text-[#B91C1C] dark:text-[#FB7185] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{t.finishNoGuessBtn}</span>
          </button>
        )}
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
