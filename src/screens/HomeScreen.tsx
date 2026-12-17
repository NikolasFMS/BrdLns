import React, { useEffect, useState } from 'react';
import { Play, RotateCcw, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface HomeScreenProps {
  language: Language;
  hasActiveGame: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onDiscardGame: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  hasActiveGame,
  onStartNew,
  onContinue,
  onDiscardGame,
}) => {
  const t = TRANSLATIONS[language];
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!hasActiveGame) setConfirmDelete(false);
  }, [hasActiveGame]);

  return (
    <section className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 justify-between">
      {/* Hero / Tabletop Box Cover Emblem */}
      <div className="flex-1 lg:col-span-6 flex flex-col items-center lg:items-start justify-center text-center lg:text-left">
        {/* Stylized Animated Tabletop Easel Emblem */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-32 h-32 sm:w-40 sm:h-40 lg:w-52 lg:h-52 mb-3 sm:mb-5 flex items-center justify-center"
        >
          <svg
            viewBox="0 0 220 220"
            className="w-full h-full drop-shadow-xl"
            aria-hidden="true"
          >
            {/* Easel Legs */}
            <line x1="60" y1="168" x2="50" y2="202" stroke="#8E4E2A" strokeWidth="10" strokeLinecap="round" />
            <line x1="160" y1="168" x2="170" y2="202" stroke="#8E4E2A" strokeWidth="10" strokeLinecap="round" />
            {/* Stacked Translucent Sheets Back Offset */}
            <rect x="52" y="22" width="124" height="142" rx="14" fill="#26B0C4" fillOpacity="0.18" transform="rotate(-4 110 92)" />
            <rect x="48" y="24" width="124" height="142" rx="14" fill="#F9F8F3" stroke="#D5CFC0" strokeWidth="3" />
            {/* Animated Roof (2 straight lines) */}
            <motion.path
              d="M74 96 L110 56 L146 96"
              fill="none"
              stroke="#121B22"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
            />
            {/* Animated Door/Arch (1 smooth curve) */}
            <motion.path
              d="M84 142 C 84 108, 136 108, 136 142"
              fill="none"
              stroke="#1898AA"
              strokeWidth="8"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, delay: 0.45, ease: 'easeOut' }}
            />
            {/* Gold Corner Pin */}
            <circle cx="152" cy="44" r="7" fill="#F4B93B" />
            {/* Wooden Ledge */}
            <rect x="34" y="158" width="152" height="18" rx="6" fill="#8E4E2A" />
            <rect x="42" y="162" width="136" height="4" rx="2" fill="#C9875B" fillOpacity="0.5" />
          </svg>
        </motion.div>

        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-none text-[#0F3544] dark:text-[#F4B93B] text-balance">
          {t.appTitle}
        </h1>
        <p className="mt-1.5 sm:mt-2 font-display text-lg sm:text-xl font-medium tracking-wide text-[#1898AA] dark:text-[#6EE0F0]">
          {t.appSubtitle}
        </p>
        <p className="mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-[#0F3544]/75 dark:text-[#F1ECE1]/75">
          {t.homeDescription}
        </p>

        {/* Clean unboxed game specs metadata */}
        <div className="mt-3 flex items-center gap-2 text-xs font-mono-num text-[#0F3544]/65 dark:text-[#F1ECE1]/60">
          <span>3–8 {language === 'ru' ? 'игроков' : 'players'}</span>
          <span aria-hidden="true">·</span>
          <span>91 {language === 'ru' ? 'карта' : 'cards'}</span>
          <span aria-hidden="true">·</span>
          <span>25 {language === 'ru' ? 'листков' : 'sheets'}</span>
        </div>
      </div>

      {/* Action Stack (Thumb Zone on Mobile, Right Card Column on Desktop) */}
      <div className="shrink-0 lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none space-y-2.5 pt-2">
        <div className="cardboard-panel rounded-2xl p-4 sm:p-5 space-y-2.5">
          {hasActiveGame && (
            <AnimatePresence mode="wait" initial={false}>
              {!confirmDelete ? (
                <motion.div
                  key="continue-row"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={onContinue}
                    className="flex-1 min-w-0 min-h-[52px] px-4 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
                  >
                    <RotateCcw className="w-5 h-5 shrink-0" />
                    <span>{t.continueGame}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      hapticsEngine.tap();
                      setConfirmDelete(true);
                    }}
                    aria-label={t.deleteMatch}
                    title={t.deleteMatch}
                    className="shrink-0 min-h-[52px] min-w-[52px] rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#FB7185] hover:bg-[#DC2626]/18 flex items-center justify-center active:scale-95 transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="confirm-delete-row"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setConfirmDelete(false);
                    }}
                    aria-label={t.cancel}
                    className="shrink-0 min-h-[52px] px-3.5 rounded-xl border border-[#0F3544]/18 dark:border-white/16 text-[#0F3544] dark:text-[#F1ECE1] font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
                  >
                    <X className="w-4 h-4 shrink-0" />
                    <span>{t.cancel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDiscardGame();
                    }}
                    className="flex-1 min-w-0 min-h-[52px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>{t.deleteMatch}</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          )}

          <button
            type="button"
            onClick={onStartNew}
            className={`w-full min-h-[52px] px-5 rounded-xl font-bold text-base flex items-center justify-center gap-2.5 active:scale-[0.98] transition whitespace-nowrap ${
              hasActiveGame
                ? 'bg-[#0F3544] dark:bg-white/10 text-white hover:opacity-90'
                : 'bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] shadow-md'
            }`}
          >
            <Play className="w-5 h-5 fill-current shrink-0" />
            <span>{t.newGame}</span>
          </button>

          <PWAInstallButton language={language} />
        </div>
      </div>
    </section>
  );
};
