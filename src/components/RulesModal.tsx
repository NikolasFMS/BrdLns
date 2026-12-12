import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { motion } from 'motion/react';
import { RATING_TIERS, TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface RulesModalProps {
  language: Language;
  onClose: () => void;
}

type RulesTab = 'flow' | 'draw' | 'score';

export const RulesModal: React.FC<RulesModalProps> = ({ language, onClose }) => {
  const [tab, setTab] = useState<RulesTab>('draw');
  const t = TRANSLATIONS[language];
  const tiers = RATING_TIERS[language];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playTap();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleClose = () => {
    soundEngine.playTap();
    onClose();
  };

  const selectTab = (next: RulesTab) => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setTab(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t.rules}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88dvh] flex flex-col rounded-2xl cardboard-panel overflow-hidden text-[#0F3544] dark:text-[#F1ECE1]"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#0F3544]/10 dark:border-white/10">
          <h2 className="font-display text-xl font-bold tracking-wide">{t.rules}</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs with sliding spring indicator */}
        <div className="shrink-0 px-4 pt-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0F3544]/8 dark:bg-black/30">
            {(
              [
                ['flow', t.rulesTabFlow],
                ['draw', t.rulesTabDraw],
                ['score', t.rulesTabScore],
              ] as const
            ).map(([id, label]) => {
              const isActive = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  className={`relative min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-[#131A1E]'
                      : 'text-[#0F3544]/75 dark:text-[#F1ECE1]/70 hover:text-[#0F3544] dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="rules-tab-active"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#F4B93B] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
          {tab === 'flow' && (
            <div className="space-y-2.5 text-sm leading-snug">
              {[t.rulesFlow1, t.rulesFlow2, t.rulesFlow3, t.rulesFlow4].map((step, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-xl bg-[#0F3544]/5 dark:bg-white/5"
                >
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[#1898AA] text-white font-mono-num text-xs font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <p className="opacity-90">{step}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'draw' && (
            <div className="space-y-3 text-xs sm:text-sm">
              {/* Straight Lines visual card (inspired by rulebook p.3) */}
              <div className="p-3 rounded-xl bg-[#0F3544]/5 dark:bg-white/5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0F3544] dark:text-[#F4B93B]">
                    {t.rulesDrawStraightTitle}
                  </h3>
                </div>
                <div className="grid grid-cols-4 gap-1.5 bg-[#F9F8F3] rounded-lg p-2 text-[#121B22]">
                  {/* Valid X */}
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <line x1="16" y1="8" x2="44" y2="36" stroke="#121B22" strokeWidth="4" strokeLinecap="round" />
                      <line x1="44" y1="8" x2="16" y2="36" stroke="#121B22" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  {/* Valid Angle */}
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <polyline points="14,35 30,9 46,35" fill="none" stroke="#121B22" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  {/* Valid Separate */}
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <line x1="14" y1="12" x2="24" y2="36" stroke="#121B22" strokeWidth="4" strokeLinecap="round" />
                      <line x1="44" y1="8" x2="34" y2="34" stroke="#121B22" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  {/* Invalid 3 lines */}
                  <div className="flex flex-col items-center border-l border-slate-300">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <polyline points="14,32 30,10 48,26 32,37" fill="none" stroke="#E11D48" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <X className="w-3.5 h-3.5 text-rose-600" />
                  </div>
                </div>
                <p className="text-xs opacity-85 leading-snug">{t.rulesDrawStraightDesc}</p>
              </div>

              {/* Curve visual card (inspired by rulebook p.3) */}
              <div className="p-3 rounded-xl bg-[#0F3544]/5 dark:bg-white/5 space-y-2">
                <h3 className="font-display text-base font-bold text-[#0F3544] dark:text-[#26B0C4]">
                  {t.rulesDrawCurveTitle}
                </h3>
                <div className="grid grid-cols-4 gap-1.5 bg-[#F9F8F3] rounded-lg p-2 text-[#121B22]">
                  {/* Valid Circle */}
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <circle cx="30" cy="22" r="13" fill="none" stroke="#121B22" strokeWidth="4" />
                    </svg>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  {/* Valid Arc */}
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <path d="M16 33 C 12 10, 48 10, 44 33" fill="none" stroke="#121B22" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  {/* Invalid Wave */}
                  <div className="flex flex-col items-center border-l border-slate-300">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <path d="M10 30 C 18 4, 30 40, 48 12" fill="none" stroke="#E11D48" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    <X className="w-3.5 h-3.5 text-rose-600" />
                  </div>
                  {/* Invalid Loop */}
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 44" className="w-full h-10">
                      <path d="M14 34 C 36 34, 42 8, 28 10 C 16 12, 24 34, 48 26" fill="none" stroke="#E11D48" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                    <X className="w-3.5 h-3.5 text-rose-600" />
                  </div>
                </div>
                <p className="text-xs opacity-85 leading-snug">{t.rulesDrawCurveDesc}</p>
              </div>

              <p className="text-xs opacity-80 leading-snug px-1">{t.rulesDrawBlindNote}</p>
            </div>
          )}

          {tab === 'score' && (
            <div className="divide-y divide-[#0F3544]/10 dark:divide-white/10 text-xs sm:text-sm">
              {tiers.map((tier) => (
                <div key={tier.range} className="py-2 flex items-baseline gap-3">
                  <span className="shrink-0 w-10 font-mono-num font-bold text-[#1898AA] dark:text-[#F4B93B]">
                    {tier.range}
                  </span>
                  <span className="opacity-90 leading-snug">{tier.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 py-3 border-t border-[#0F3544]/10 dark:border-white/10">
          <button
            type="button"
            onClick={handleClose}
            className="w-full min-h-[44px] rounded-xl bg-[#0F3544] dark:bg-[#F4B93B] text-white dark:text-[#131A1E] font-bold text-sm active:scale-[0.98] transition"
          >
            {t.close}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
