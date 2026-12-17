import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Shuffle, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface SetupScreenProps {
  language: Language;
  initialPlayers: string[];
  onBack: () => void;
  onNext: (players: string[]) => void;
}

const PLAYER_COUNTS = [3, 4, 5, 6, 7, 8] as const;

export const SetupScreen: React.FC<SetupScreenProps> = ({
  language,
  initialPlayers,
  onBack,
  onNext,
}) => {
  const t = TRANSLATIONS[language];
  const [count, setCount] = useState<number>(
    Math.min(8, Math.max(3, initialPlayers.length || 4))
  );
  const [names, setNames] = useState<string[]>(() => {
    return Array.from({ length: 8 }, (_, i) => initialPlayers[i] || '');
  });

  const handleCountChange = (next: number) => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setCount(next);
  };

  const handleShuffle = () => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setNames((prev) => {
      const active = prev.slice(0, count);
      for (let i = active.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [active[i], active[j]] = [active[j], active[i]];
      }
      return [...active, ...prev.slice(count)];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activePlayers = Array.from({ length: count }, (_, idx) => {
      const val = names[idx]?.trim();
      return val || `${t.playerDefault} ${idx + 1}`;
    });
    onNext(activePlayers);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-1 min-h-0 w-full max-w-xl mx-auto px-4 py-3 sm:py-5 flex flex-col justify-between gap-3"
    >
      {/* Top heading + Player Count Selector */}
      <div className="shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] pr-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3544]/75 dark:text-[#F1ECE1]/75 hover:opacity-100 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t.back}</span>
          </button>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1898AA] dark:text-[#6EE0F0] whitespace-nowrap">
            <span className="opacity-75">{t.setupStep}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1 font-mono-num">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{count}</span>
            </span>
          </div>
        </div>

        <div className="cardboard-panel rounded-2xl p-3.5 sm:p-4">
          <p className="text-xs font-semibold opacity-70 mb-2 text-[#0F3544] dark:text-[#F1ECE1]">
            {t.playersCount}
          </p>
          <div className="grid grid-cols-6 gap-1.5">
            {PLAYER_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleCountChange(n)}
                className={`relative min-h-[44px] rounded-xl font-mono-num text-base font-bold transition-colors active:scale-95 ${
                  count === n
                    ? 'text-[#131A1E]'
                    : 'bg-[#0F3544]/6 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] hover:bg-[#0F3544]/12 dark:hover:bg-white/12'
                }`}
              >
                {count === n && (
                  <motion.span
                    layoutId="setup-player-count"
                    transition={{ type: 'spring', stiffness: 520, damping: 36 }}
                    className="absolute inset-0 rounded-xl bg-[#F4B93B] shadow-sm"
                  />
                )}
                <span className="relative z-10">{n}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Player Names — Single vertical column with shuffle button */}
      <div className="flex-1 min-h-0 cardboard-panel rounded-2xl p-3.5 sm:p-4 flex flex-col">
        <div className="shrink-0 flex items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-semibold opacity-70 text-[#0F3544] dark:text-[#F1ECE1]">
            {t.playerNames}
          </p>
          <button
            type="button"
            onClick={handleShuffle}
            aria-label={t.shufflePlayers}
            title={t.shufflePlayers}
            className="min-h-[30px] px-2.5 rounded-lg text-xs font-semibold text-[#1898AA] dark:text-[#6EE0F0] hover:bg-[#1898AA]/10 inline-flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            <span>{t.shufflePlayers}</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 flex flex-col gap-2">
          {Array.from({ length: count }, (_, idx) => (
            <label key={idx} className="relative flex items-center shrink-0">
              <span className="absolute left-3 w-7 h-7 rounded-full bg-[#1898AA]/18 text-[#0F3544] dark:text-[#6EE0F0] font-mono-num text-xs font-bold flex items-center justify-center pointer-events-none">
                {idx + 1}
              </span>
              <input
                type="text"
                maxLength={20}
                value={names[idx]}
                onChange={(e) => {
                  const copy = [...names];
                  copy[idx] = e.target.value;
                  setNames(copy);
                }}
                placeholder={`${t.playerDefault} ${idx + 1}`}
                className="w-full min-h-[46px] sm:min-h-[50px] pl-12 pr-3.5 rounded-xl bg-[#EFEBE2]/75 dark:bg-black/30 border border-[#0F3544]/14 dark:border-white/12 text-base font-semibold text-[#0F3544] dark:text-[#F1ECE1] placeholder:font-normal placeholder:text-[#0F3544]/40 dark:placeholder:text-[#F1ECE1]/35 focus:outline-none focus:border-[#1898AA]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Next Step -> Match Config Bottom CTA */}
      <div className="shrink-0">
        <button
          type="submit"
          className="w-full min-h-[52px] rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
        >
          <span>{t.nextMatchConfig}</span>
          <ArrowRight className="w-5 h-5 shrink-0" />
        </button>
      </div>
    </form>
  );
};
