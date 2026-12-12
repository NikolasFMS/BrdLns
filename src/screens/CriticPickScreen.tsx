import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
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
    <section className="flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 py-3 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between">
      {/* Critic Role Header */}
      <div className="shrink-0 lg:col-span-5 text-center lg:text-left space-y-1.5">
        <div className="text-xs font-mono-num font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
          {t.round} {roundNumber} · {t.cardLabel} #{cardId + 1} · {remainingWordsInDeck}/{totalWordsInDeck}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F3544] dark:text-[#F4B93B]">
          {t.criticRole}: {criticName}
        </h1>
        <p className="text-xs sm:text-sm text-[#0F3544]/75 dark:text-[#F1ECE1]/75 leading-snug max-w-sm mx-auto lg:mx-0">
          {t.criticPickHint}
        </p>
      </div>

      {/* Physical Rulebook Word Card (6 numbered slots 1-6; tap Hidden/Visible toggle to reveal all 6 words) */}
      <div className="flex-1 lg:col-span-7 flex flex-col items-center justify-center py-1.5 min-h-0 gap-2.5">
        <motion.div
          key={cardId}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[340px] sm:max-w-[380px] rounded-3xl p-3 sm:p-4 bg-[#F9F7F1] dark:bg-[#1E2A31] border-2 border-[#0F3544]/15 dark:border-[#26B0C4]/30 shadow-xl flex flex-col gap-1.5 sm:gap-2"
        >
          {/* Card Header Controls: Visibility Toggle + Replace Card */}
          <div className="flex items-center justify-between px-0.5 pb-1 gap-2">
            <button
              type="button"
              onClick={handleToggleVisibility}
              aria-pressed={showWords}
              className={`min-h-[34px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap ${
                showWords
                  ? 'bg-[#1898AA] text-white shadow-xs'
                  : 'bg-[#0F3544]/8 dark:bg-white/8 text-[#0F3544]/80 dark:text-[#F1ECE1]/80 hover:bg-[#0F3544]/14 dark:hover:bg-white/14'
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
              className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold text-[#1898AA] dark:text-[#6EE0F0] hover:bg-[#1898AA]/10 inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>{t.replaceCard}</span>
            </button>
          </div>

          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const isPlayed = usedWordsOnCard.includes(idx);
            const word = cardWords[idx];
            return (
              <button
                key={idx}
                type="button"
                disabled={isPlayed}
                onClick={() => onPickWordNumber(idx)}
                className={`group w-full min-h-[46px] sm:min-h-[50px] px-3 rounded-xl flex items-center justify-between gap-2.5 transition ${
                  isPlayed
                    ? 'bg-[#0F3544]/8 dark:bg-white/6 text-[#0F3544]/40 dark:text-[#F1ECE1]/35 cursor-not-allowed'
                    : 'bg-[#F4B93B] hover:bg-[#E7AA28] active:scale-[0.98] shadow-xs text-[#131A1E]'
                }`}
              >
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full font-mono-num text-sm font-bold flex items-center justify-center shrink-0 ${
                    isPlayed
                      ? 'bg-[#0F3544]/15 dark:bg-white/10'
                      : 'bg-[#0F3544] text-[#F9F8F3] group-hover:scale-105 transition-transform'
                  }`}
                >
                  {idx + 1}
                </span>

                <span
                  className={`flex-1 text-left truncate ${
                    showWords
                      ? `font-display text-lg font-bold tracking-wide ${isPlayed ? 'line-through' : ''}`
                      : 'font-mono-num tracking-[0.26em] text-sm font-bold opacity-55'
                  }`}
                >
                  {showWords ? word : isPlayed ? '————' : '••••••'}
                </span>

                <span className="text-[11px] font-bold uppercase tracking-wider opacity-75 whitespace-nowrap shrink-0">
                  {isPlayed ? t.wordAlreadyPlayed : `#${idx + 1}`}
                </span>
              </button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
};
