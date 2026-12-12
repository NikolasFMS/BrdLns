import React, { useEffect } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { motion } from 'motion/react';
import { WORD_CARDS } from '../data/cards';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface WordCardModalProps {
  language: Language;
  cardId: number;
  activeWordIndex: number | null;
  usedWordsOnCard: number[];
  allowReplace: boolean;
  lockedReason?: string;
  onSelectWord?: (wordIndex: number) => void;
  onReplaceCard?: () => void;
  onClose: () => void;
}

export const WordCardModal: React.FC<WordCardModalProps> = ({
  language,
  cardId,
  activeWordIndex,
  usedWordsOnCard,
  allowReplace,
  lockedReason,
  onSelectWord,
  onReplaceCard,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const card = WORD_CARDS[cardId] ?? WORD_CARDS[0];
  const words = card[language];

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
      aria-label={t.cardWordsModalTitle}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm max-h-[88dvh] flex flex-col rounded-2xl cardboard-panel overflow-hidden text-[#0F3544] dark:text-[#F1ECE1]"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#0F3544]/10 dark:border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide leading-tight">
              {t.cardWordsModalTitle}
            </h2>
            <p className="text-[11px] font-mono-num opacity-65">
              {t.cardLabel} #{cardId + 1}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 6 Official Yellow-Strip Word Slots */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <p className="text-xs opacity-75 leading-snug pb-1">
            {allowReplace ? t.cardWordsHint : lockedReason ?? t.cardWordsReadOnlyHint}
          </p>

          <div className="space-y-1.5">
            {words.map((word, idx) => {
              const isActive = idx === activeWordIndex;
              const isUsed = usedWordsOnCard.includes(idx) && !isActive;
              const canPick = allowReplace && !isActive && !isUsed && Boolean(onSelectWord);

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canPick}
                  onClick={() => {
                    if (!canPick || !onSelectWord) return;
                    onSelectWord(idx);
                    onClose();
                  }}
                  className={`w-full min-h-[46px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition ${
                    isActive
                      ? 'bg-[#F4B93B] text-[#131A1E] shadow-sm ring-2 ring-[#0F3544] dark:ring-white'
                      : isUsed
                      ? 'bg-[#0F3544]/6 dark:bg-white/5 opacity-45 cursor-not-allowed'
                      : allowReplace
                      ? 'bg-[#F4B93B]/30 dark:bg-[#F4B93B]/18 hover:bg-[#F4B93B]/50 text-[#0F3544] dark:text-[#F1ECE1] active:scale-[0.98]'
                      : 'bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full font-mono-num text-xs font-bold flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#0F3544] text-[#F9F8F3]'
                        : 'bg-[#0F3544]/15 dark:bg-white/15'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  <span
                    className={`flex-1 font-display text-base sm:text-lg font-bold tracking-wide leading-tight break-words ${
                      isUsed ? 'line-through' : ''
                    }`}
                  >
                    {word}
                  </span>

                  {isActive && (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold">
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.activeWordTag}</span>
                    </span>
                  )}
                  {isUsed && (
                    <span className="shrink-0 text-[11px] font-medium">
                      {t.wordAlreadyPlayed}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer actions: Replace entire card OR close */}
        <div
          className={`shrink-0 px-4 py-3 border-t border-[#0F3544]/10 dark:border-white/10 grid gap-2 ${
            allowReplace && onReplaceCard ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {allowReplace && onReplaceCard && (
            <button
              type="button"
              onClick={() => {
                hapticsEngine.tap();
                onReplaceCard();
              }}
              className="min-h-[44px] px-3 rounded-xl border border-[#1898AA]/40 bg-[#1898AA]/12 text-[#0F3544] dark:text-[#6EE0F0] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>{t.replaceCard}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] px-3 rounded-xl bg-[#0F3544] dark:bg-[#F4B93B] text-white dark:text-[#131A1E] font-bold text-sm active:scale-[0.98] transition"
          >
            {t.close}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
