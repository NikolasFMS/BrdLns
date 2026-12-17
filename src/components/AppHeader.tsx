import React from 'react';
import { Settings } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, ScreenId } from '../types/game';

interface AppHeaderProps {
  screen: ScreenId;
  language: Language;
  onHomeClick: () => void;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
}

const BrandMark: React.FC = () => (
  <svg
    viewBox="0 0 36 36"
    className="w-7 h-7 shrink-0"
    aria-hidden="true"
  >
    {/* Mini tabletop easel silhouette */}
    <rect x="7" y="4" width="22" height="24" rx="4" fill="#F9F8F3" stroke="#1898AA" strokeWidth="2.2" />
    <path
      d="M12 18 L18 10 L24 18"
      fill="none"
      stroke="#0F3544"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13 24 C 13 19, 23 19, 23 24"
      fill="none"
      stroke="#1898AA"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <rect x="4" y="27" width="28" height="4" rx="2" fill="#8E4E2A" />
    <circle cx="25" cy="9" r="2.2" fill="#F4B93B" />
  </svg>
);

export const AppHeader: React.FC<AppHeaderProps> = ({
  screen,
  language,
  onHomeClick,
  onToggleLanguage,
  onOpenSettings,
}) => {
  const t = TRANSLATIONS[language];
  const isHome = screen === 'HOME';

  return (
    <header className="shrink-0 w-full safe-top border-b border-[#0F3544]/12 dark:border-[#F1ECE1]/10 bg-[#FBF9F4]/85 dark:bg-[#161F24]/90 backdrop-blur-md z-30">
      <div className="h-12 sm:h-14 w-full px-3 sm:px-5 flex items-center justify-between gap-3">
        {/* Left: App Logo (opens Exit-to-Menu modal on inner screens) */}
        {isHome ? (
          <div className="flex items-center gap-2 min-h-[40px] text-[#0F3544] dark:text-[#F1ECE1] whitespace-nowrap shrink-0 select-none">
            <BrandMark />
            <span className="font-display text-base sm:text-lg font-bold tracking-wide">
              {t.brandShort}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onHomeClick}
            aria-label={t.homeMenu}
            className="flex items-center gap-2 min-h-[40px] pr-2 text-left rounded-lg text-[#0F3544] dark:text-[#F1ECE1] hover:opacity-80 active:scale-[0.98] transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#26B0C4]"
          >
            <BrandMark />
            <span className="font-display text-base sm:text-lg font-bold tracking-wide">
              {t.brandShort}
            </span>
          </button>
        )}

        {/* Right: Language switch + Settings only */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.settingsLanguage}
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg font-mono-num text-xs font-bold tracking-wider border border-[#0F3544]/18 dark:border-[#F1ECE1]/16 text-[#0F3544] dark:text-[#F4B93B] bg-[#0F3544]/5 dark:bg-white/5 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-[0.97] transition whitespace-nowrap shrink-0"
          >
            {language.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#0F3544]/80 dark:text-[#F1ECE1]/80 hover:bg-[#0F3544]/8 dark:hover:bg-white/10 active:scale-[0.97] transition"
          >
            <Settings className="w-[19px] h-[19px]" />
          </button>
        </div>
      </div>
    </header>
  );
};
