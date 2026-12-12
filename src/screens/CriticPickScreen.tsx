import React, { useEffect, useState } from 'react';
import { ChevronRight, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { WORD_CARDS } from '../data/cards';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface CriticPickScreenProps {
  language: Language;
  roundNumber: number;
  cardId: number;
  criticName: string;
  usedWordsOnCard: number[];
  remainingWordsInDeck: number;
  totalWordsInDeck: number;
  onPickWordNumber: (wordIndex: number) => void;
  onReplaceCard: () => void;
}

export const CriticPickScreen: React.FC<CriticPickScreenProps> = ({
  language,
  roundNumber,
  cardId,
  criticName,
  usedWordsOnCard,
  remainingWordsInDeck,
  totalWordsInDeck,
  onPickWordNumber,
  onReplaceCard,
}) => {
  const t = TRANSLATIONS[language];
  const [showWords, setShowWords] = useState(false);

  // Always reset to hidden when card changes so words aren't accidentally revealed to Critic
  useEffect(() => {
    setShowWords(false);
  }, [cardId, roundNumber]);

  const cardWords = (WORD_CARDS[cardId] ?? WORD_CARDS[0])[language];

  const handleToggleVisibility = () => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setShowWords((prev) => !prev);
  };

  return (
    <section className="flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 py-2.5 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2">
      {/* Critic Role Header */}
      <div className="shrink-0 lg:col-span-5 text-center lg:text-left space-y-1">
        <div className="text-xs font-mono-num font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
          {t.round} {roundNumber} · {t.cardLabel} #{cardId + 1} · {remainingWordsInDeck}/{totalWordsInDeck}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F3544] dark:text-[#F4B93B] text-balance leading-tight">
          {t.criticRole}: {criticName}
        </h1>
        <p className="text-xs sm:text-sm text-[#0F3544]/75 dark:text-[#F1ECE1]/75 leading-snug max-w-sm mx-auto lg:mx-0">
          {t.criticPickHint}
        </p>
      </div>

      {/* Physical Tabletop Word Card (calm cardboard surface + numbered tokens 1-6 + 3D slot flip) */}
      <div className="flex-1 lg:col-span-7 flex flex-col items-center justify-center min-h-0 perspective-card">
        <AnimatePresence mode="wait">
          <motion.div
            key={cardId}
            initial={{ opacity: 0, x: 24, rotateY: -8, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, x: -24, rotateY: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[344px] sm:max-w-[388px] rounded-3xl overflow-hidden bg-[#FBF9F4] dark:bg-[#1B262C] border border-[#0F3544]/16 dark:border-[#26B0C4]/28 shadow-xl flex flex-col"
          >
            {/* Card Spine Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#0F3544]/6 dark:bg-[#121B20] border-b border-[#0F3544]/10 dark:border-white/8 gap-2">
              <button
                type="button"
                onClick={handleToggleVisibility}
                aria-pressed={showWords}
                className={`min-h-[34px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap ${
                  showWords
                    ? 'bg-[#1898AA] text-white shadow-xs'
                    : 'bg-[#0F3544]/8 dark:bg-white/8 text-[#0F3544]/85 dark:text-[#F1ECE1]/85 hover:bg-[#0F3544]/14 dark:hover:bg-white/14'
                }`}
              >
                {showWords ? (
                  <>
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.shownWord}</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.hiddenWord}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReplaceCard}
                className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold text-[#1898AA] dark:text-[#6EE0F0] hover:bg-[#1898AA]/12 inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>{t.replaceCard}</span>
              </button>
            </div>

            {/* 6 Numbered Word Slots with staggered 3D flip */}
            <div className="p-2.5 sm:p-3.5 flex flex-col gap-1.5 sm:gap-2">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const isPlayed = usedWordsOnCard.includes(idx);
                const word = cardWords[idx];
                return (
                  <motion.button
                    key={`${idx}-${showWords ? 'open' : 'closed'}`}
                    type="button"
                    disabled={isPlayed}
                    onClick={() => onPickWordNumber(idx)}
                    initial={{ rotateX: -72, opacity: 0.4 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    transition={{
                      duration: 0.22,
                      delay: idx * 0.025,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`group w-full min-h-[44px] sm:min-h-[48px] px-2.5 sm:px-3 rounded-xl flex items-center justify-between gap-2.5 border transition-colors ${
                      isPlayed
                        ? 'bg-[#0F3544]/5 dark:bg-white/4 border-transparent text-[#0F3544]/40 dark:text-[#F1ECE1]/35 cursor-not-allowed'
                        : 'bg-[#F4EFE3] dark:bg-[#23323A] border-[#0F3544]/10 dark:border-white/10 hover:border-[#F4B93B] hover:bg-[#F4B93B]/18 dark:hover:bg-[#F4B93B]/16 active:scale-[0.985] text-[#0F3544] dark:text-[#F1ECE1]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-mono-num text-sm font-bold flex items-center justify-center shrink-0 transition-transform ${
                        isPlayed
                          ? 'bg-[#0F3544]/12 dark:bg-white/8 text-[#0F3544]/45 dark:text-[#F1ECE1]/40'
                          : 'bg-[#F4B93B] text-[#131A1E] shadow-xs group-hover:scale-105'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <span
                      className={`flex-1 text-left leading-tight ${
                        showWords
                          ? `font-display text-base sm:text-lg font-bold tracking-wide break-words ${
                              isPlayed ? 'line-through' : ''
                            }`
                          : 'font-mono-num tracking-[0.26em] text-sm font-bold opacity-45'
                      }`}
                    >
                      {showWords ? word : isPlayed ? '————' : '••••••'}
                    </span>

                    {isPlayed ? (
                      <span className="text-[11px] font-semibold opacity-75 whitespace-nowrap shrink-0">
                        {t.wordAlreadyPlayed}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0 opacity-45 group-hover:opacity-90 group-hover:translate-x-0.5 transition" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
