import React, { useState } from 'react';
import { ArrowLeft, Play, Users } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface SetupScreenProps {
  language: Language;
  initialPlayers: string[];
  onBack: () => void;
  onStart: (players: string[]) => void;
}

const PLAYER_COUNTS = [3, 4, 5, 6, 7, 8] as const;

export const SetupScreen: React.FC<SetupScreenProps> = ({
  language,
  initialPlayers,
  onBack,
  onStart,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activePlayers = Array.from({ length: count }, (_, idx) => {
      const val = names[idx]?.trim();
      return val || `${t.playerDefault} ${idx + 1}`;
    });
    onStart(activePlayers);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-1 min-h-0 w-full max-w-xl mx-auto px-4 py-3 sm:py-5 flex flex-col justify-between gap-3"
    >
      {/* Top heading + Player Count Selector */}
      <div className="shrink-0 space-y-2.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] pr-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3544]/75 dark:text-[#F1ECE1]/75 hover:opacity-100"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.back}</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1898AA] dark:text-[#6EE0F0]">
            <Users className="w-4 h-4" />
            <span className="font-mono-num">{count}</span>
          </span>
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
                className={`min-h-[44px] rounded-xl font-mono-num text-base font-bold transition active:scale-95 ${
                  count === n
                    ? 'bg-[#F4B93B] text-[#131A1E] shadow-sm'
                    : 'bg-[#0F3544]/6 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] hover:bg-[#0F3544]/12 dark:hover:bg-white/12'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Player Names — Single vertical column with larger readable inputs */}
      <div className="flex-1 min-h-0 cardboard-panel rounded-2xl p-3.5 sm:p-4 flex flex-col">
        <p className="shrink-0 text-xs font-semibold opacity-70 mb-2.5 text-[#0F3544] dark:text-[#F1ECE1]">
          {t.playerNames}
        </p>
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 flex flex-col gap-2.5">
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
                className="w-full min-h-[48px] sm:min-h-[52px] pl-12 pr-3.5 rounded-xl bg-[#EFEBE2]/75 dark:bg-black/30 border border-[#0F3544]/14 dark:border-white/12 text-base font-semibold text-[#0F3544] dark:text-[#F1ECE1] placeholder:font-normal placeholder:text-[#0F3544]/40 dark:placeholder:text-[#F1ECE1]/35 focus:outline-none focus:border-[#1898AA]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Start Match Bottom CTA */}
      <div className="shrink-0">
        <button
          type="submit"
          className="w-full min-h-[52px] rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{t.startMatch}</span>
        </button>
      </div>
    </form>
  );
};
