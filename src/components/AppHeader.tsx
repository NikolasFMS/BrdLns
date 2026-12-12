import React from 'react';
import { BookOpen, Home, Settings } from 'lucide-react';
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

  return (
    <header className="shrink-0 w-full safe-top border-b border-[#0F3544]/12 dark:border-[#F1ECE1]/10 bg-[#FBF9F4]/85 dark:bg-[#161F24]/90 backdrop-blur-md z-30">
      <div className="h-12 sm:h-14 w-full px-3 sm:px-5 flex items-center justify-between gap-2">
      {/* Left: Home return button on inner screens (no duplicate title on HOME) */}
      {screen === 'HOME' ? (
        <div className="w-8 shrink-0" aria-hidden="true" />
      ) : (
        <button
          type="button"
          onClick={onHomeClick}
          aria-label={t.homeMenu}
          className="flex items-center gap-2 min-h-[40px] pr-2 text-left rounded-lg text-[#0F3544] dark:text-[#F1ECE1] hover:opacity-80 active:scale-[0.98] transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#26B0C4]"
        >
          <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0F3544]/8 dark:bg-white/8">
            <Home className="w-4 h-4" />
          </span>
          <span className="hidden sm:inline font-display text-base font-semibold tracking-wide">
            {t.brandShort}
          </span>
        </button>
      )}

      {/* Center: Clean unboxed match telemetry (tabular numerals, zero pill boxes) */}
      {inMatch && (
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#0F3544]/80 dark:text-[#F1ECE1]/85 font-mono-num whitespace-nowrap truncate">
          <span>
            {t.score}: <strong className="text-[#0F3544] dark:text-[#F4B93B]">{score}</strong>
          </span>
          <span aria-hidden="true" className="opacity-35">·</span>
          <span>
            {t.sheets}:{' '}
            <strong
              className={
                sheetsRemaining <= 5
                  ? 'text-[#DC2626] dark:text-[#FB7185]'
                  : 'text-[#0F3544] dark:text-[#26B0C4]'
              }
            >
              {sheetsRemaining}/{totalSheets}
            </strong>
          </span>
        </div>
      )}

      {/* Right: Language switch + Rules + Settings */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={t.settingsLanguage}
          className="min-h-[40px] min-w-[44px] px-2.5 rounded-lg font-mono-num text-xs font-bold tracking-wider border border-[#0F3544]/18 dark:border-[#F1ECE1]/16 text-[#0F3544] dark:text-[#F4B93B] bg-[#0F3544]/5 dark:bg-white/5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-[0.97] transition whitespace-nowrap shrink-0"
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
