import React from 'react';
import { BookOpen, Home, Layers, Settings, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import type { Language, ScreenId } from '../types/game';
import { TRANSLATIONS } from '../i18n/translations';

interface AppHeaderProps {
  screen: ScreenId;
  language: Language;
  score: number;
  sheetsRemaining: number;
  totalSheets: number;
  onHomeClick: () => void;
  onToggleLanguage: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  screen,
  language,
  score,
  sheetsRemaining,
  totalSheets,
  onHomeClick,
  onToggleLanguage,
  onOpenRules,
  onOpenSettings,
}) => {
  const t = TRANSLATIONS[language];
  const inMatch = screen !== 'HOME' && screen !== 'SETUP' && screen !== 'GAME_OVER';
  const lowSheets = sheetsRemaining <= 5;
  const fillRatio = totalSheets > 0 ? Math.max(0, Math.min(1, sheetsRemaining / totalSheets)) : 0;

  return (
    <header className="shrink-0 w-full safe-top border-b border-[#0F3544]/12 dark:border-[#F1ECE1]/10 bg-[#FBF9F4]/85 dark:bg-[#161F24]/90 backdrop-blur-md z-30">
      <div className="h-12 sm:h-14 w-full px-2.5 sm:px-5 flex items-center justify-between gap-2">
        {/* Left: Home return button on inner screens */}
        {screen === 'HOME' ? (
          <div className="w-9 shrink-0" aria-hidden="true" />
        ) : (
          <button
            type="button"
            onClick={onHomeClick}
            aria-label={t.homeMenu}
            className="flex items-center gap-2 min-h-[40px] pr-1 sm:pr-2 text-left rounded-lg text-[#0F3544] dark:text-[#F1ECE1] hover:opacity-80 active:scale-[0.98] transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#26B0C4]"
          >
            <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0F3544]/8 dark:bg-white/8">
              <Home className="w-4 h-4" />
            </span>
            <span className="hidden sm:inline font-display text-base font-semibold tracking-wide">
              {t.brandShort}
            </span>
          </button>
        )}

        {/* Center: Clean unboxed match telemetry with visual 25-sheet stack gauge */}
        {inMatch && (
          <div className="flex items-center gap-2.5 sm:gap-3.5 text-xs sm:text-sm font-medium text-[#0F3544]/85 dark:text-[#F1ECE1]/85 font-mono-num whitespace-nowrap min-w-0">
            <span
              className="inline-flex items-center gap-1"
              aria-label={`${t.score}: ${score}`}
            >
              <Trophy className="w-3.5 h-3.5 text-[#D99B1E] dark:text-[#F4B93B] shrink-0" />
              <motion.strong
                key={score}
                initial={{ scale: 1.25 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.22 }}
                className="text-[#0F3544] dark:text-[#F4B93B]"
              >
                {score}
              </motion.strong>
            </span>

            <span aria-hidden="true" className="opacity-30">·</span>

            <div
              className="inline-flex items-center gap-1.5"
              aria-label={`${t.sheets}: ${sheetsRemaining}/${totalSheets}`}
            >
              <Layers
                className={`w-3.5 h-3.5 shrink-0 ${
                  lowSheets
                    ? 'text-[#DC2626] dark:text-[#FB7185]'
                    : 'text-[#1898AA] dark:text-[#26B0C4]'
                }`}
              />
              {/* Compact visual 25-sheet deck thickness bar */}
              <div
                className="relative w-12 sm:w-20 h-2 rounded-xs bg-[#0F3544]/12 dark:bg-white/12 overflow-hidden"
                aria-hidden="true"
              >
                <motion.div
                  className={`h-full origin-left rounded-xs ${
                    lowSheets
                      ? 'bg-[#DC2626] dark:bg-[#FB7185]'
                      : 'bg-[#1898AA] dark:bg-[#26B0C4]'
                  }`}
                  initial={false}
                  animate={{ scaleX: fillRatio }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                />
                {/* Subtle 5-sheet milestone notch lines */}
                <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
                  <span className="border-r border-[#FBF9F4]/40 dark:border-[#161F24]/50" />
                  <span className="border-r border-[#FBF9F4]/40 dark:border-[#161F24]/50" />
                  <span className="border-r border-[#FBF9F4]/40 dark:border-[#161F24]/50" />
                  <span className="border-r border-[#FBF9F4]/40 dark:border-[#161F24]/50" />
                </div>
              </div>
              <strong
                className={
                  lowSheets
                    ? 'text-[#DC2626] dark:text-[#FB7185]'
                    : 'text-[#0F3544] dark:text-[#6EE0F0]'
                }
              >
                {sheetsRemaining}
                <span className="hidden sm:inline opacity-55 font-normal">/{totalSheets}</span>
              </strong>
            </div>
          </div>
        )}

        {/* Right: Language switch + Rules + Settings */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.settingsLanguage}
            className="min-h-[40px] min-w-[40px] px-2 rounded-lg font-mono-num text-xs font-bold tracking-wider border border-[#0F3544]/18 dark:border-[#F1ECE1]/16 text-[#0F3544] dark:text-[#F4B93B] bg-[#0F3544]/5 dark:bg-white/5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-[0.97] transition whitespace-nowrap shrink-0"
          >
            {language.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            aria-label={t.rules}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#0F3544]/80 dark:text-[#F1ECE1]/80 hover:bg-[#0F3544]/8 dark:hover:bg-white/10 active:scale-[0.97] transition"
          >
            <BookOpen className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#0F3544]/80 dark:text-[#F1ECE1]/80 hover:bg-[#0F3544]/8 dark:hover:bg-white/10 active:scale-[0.97] transition"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
};
