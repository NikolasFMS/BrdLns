import React from 'react';
import { Layers, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';

interface MatchStatusLineProps {
  language: Language;
  score: number;
  sheetsRemaining: number;
  totalSheets: number;
  extraLabel?: string;
  extraValue?: number | string;
  align?: 'center' | 'between' | 'start';
  className?: string;
}

export const MatchStatusLine: React.FC<MatchStatusLineProps> = ({
  language,
  score,
  sheetsRemaining,
  totalSheets,
  extraLabel,
  extraValue,
  align = 'center',
  className = '',
}) => {
  const t = TRANSLATIONS[language];
  const lowSheets = sheetsRemaining <= Math.min(5, Math.ceil(totalSheets * 0.2));
  const fillRatio = totalSheets > 0 ? Math.max(0, Math.min(1, sheetsRemaining / totalSheets)) : 0;

  const alignClass =
    align === 'between'
      ? 'justify-between'
      : align === 'start'
      ? 'justify-start'
      : 'justify-center';

  return (
    <div
      className={`flex items-center ${alignClass} gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-mono-num text-[#0F3544]/85 dark:text-[#F1ECE1]/85 whitespace-nowrap ${className}`}
    >
      {/* Score */}
      <span
        className="inline-flex items-center gap-1 shrink-0"
        aria-label={`${t.score}: ${score}`}
      >
        <Trophy className="w-3.5 h-3.5 text-[#D99B1E] dark:text-[#F4B93B] shrink-0" />
        <span className="opacity-70 font-sans font-medium">{t.score}:</span>
        <motion.strong
          key={score}
          initial={{ scale: 1.28 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.22 }}
          className="text-[#0F3544] dark:text-[#F4B93B]"
        >
          {score}
        </motion.strong>
      </span>

      <span aria-hidden="true" className="opacity-30 shrink-0">·</span>

      {/* Visual Sheet Stack Gauge */}
      <div
        className="inline-flex items-center gap-1 sm:gap-1.5 shrink-0"
        aria-label={`${t.sheets}: ${sheetsRemaining}/${totalSheets}`}
      >
        <Layers
          className={`w-3.5 h-3.5 shrink-0 ${
            lowSheets
              ? 'text-[#DC2626] dark:text-[#FB7185]'
              : 'text-[#1898AA] dark:text-[#26B0C4]'
          }`}
        />
        <div
          className="relative w-10 sm:w-16 h-2 rounded-xs bg-[#0F3544]/12 dark:bg-white/12 overflow-hidden shrink-0"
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
          <span className="opacity-55 font-normal">/{totalSheets}</span>
        </strong>
      </div>

      {extraLabel !== undefined && extraValue !== undefined && (
        <>
          <span aria-hidden="true" className="opacity-30 shrink-0">·</span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="opacity-70 font-sans font-medium">{extraLabel}:</span>
            <strong className="text-[#0F3544] dark:text-[#F1ECE1]">{extraValue}</strong>
          </span>
        </>
      )}
    </div>
  );
};
