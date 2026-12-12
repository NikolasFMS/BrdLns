import React from 'react';
import { EyeOff, Paintbrush } from 'lucide-react';
import { motion } from 'motion/react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';

interface PassToArtistScreenProps {
  language: Language;
  artistName: string;
  sheetNumber: number;
  totalSheets: number;
  layersOnEasel: number;
  onReady: () => void;
}

export const PassToArtistScreen: React.FC<PassToArtistScreenProps> = ({
  language,
  artistName,
  sheetNumber,
  totalSheets,
  layersOnEasel,
  onReady,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <section className="flex-1 min-h-0 w-full max-w-lg mx-auto px-4 py-5 flex flex-col justify-between items-center text-center">
      {/* Top quiet metadata */}
      <div className="shrink-0 font-mono-num text-xs sm:text-sm font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
        {t.sheetNumber} #{sheetNumber}
        {layersOnEasel > 0 && (
          <>
            {' '}· {t.layersOnEasel}: {layersOnEasel}
          </>
        )}
      </div>

      {/* Central Privacy Handoff Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full cardboard-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-4 my-auto"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#1898AA]/15 text-[#1898AA] dark:text-[#6EE0F0] flex items-center justify-center">
          <EyeOff className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0F3544]/60 dark:text-[#F1ECE1]/60">
            {t.passToArtistTitle}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F3544] dark:text-[#F4B93B] text-balance">
            {artistName}
          </h1>
        </div>

        <p className="text-sm text-[#0F3544]/75 dark:text-[#F1ECE1]/75 max-w-xs leading-relaxed">
          {t.passToArtistHint}
        </p>
      </motion.div>

      {/* Bottom Thumb-Zone Ready CTA */}
      <div className="shrink-0 w-full pt-3">
        <button
          type="button"
          onClick={onReady}
          className="w-full min-h-[54px] px-6 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2.5 shadow-md active:scale-[0.98] transition"
        >
          <Paintbrush className="w-5 h-5 shrink-0" />
          <span>{t.iAmReady}</span>
        </button>
      </div>
    </section>
  );
};
