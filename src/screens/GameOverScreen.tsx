import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Home,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { EaselCanvas } from '../components/EaselCanvas';
import { WORD_CARDS } from '../data/cards';
import { getRatingForScore, TRANSLATIONS } from '../i18n/translations';
import type { CompletedRound, Language } from '../types/game';
import { downloadArtworkPng } from '../utils/canvasRenderer';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface GameOverScreenProps {
  language: Language;
  score: number;
  history: CompletedRound[];
  onPlayAgain: () => void;
  onHome: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  language,
  score,
  history,
  onPlayAgain,
  onHome,
}) => {
  const t = TRANSLATIONS[language];
  const rating = getRatingForScore(score, language);
  const [galleryIdx, setGalleryIdx] = useState(0);

  const selectedRound = history[galleryIdx] ?? null;
  const selectedWord = selectedRound
    ? WORD_CARDS[selectedRound.cardId]?.[language]?.[selectedRound.wordIndex] ?? ''
    : '';

  const stepGallery = (delta: number) => {
    if (history.length <= 1) return;
    soundEngine.playTap();
    hapticsEngine.tap();
    setGalleryIdx((prev) => (prev + delta + history.length) % history.length);
  };

  return (
    <section className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 py-3 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2.5">
      {/* Score & Official Rating Tier Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26 }}
        className="shrink-0 lg:col-span-6 cardboard-panel rounded-2xl p-4 sm:p-6 text-center lg:text-left space-y-2.5"
      >
        <div className="flex items-center justify-center lg:justify-start gap-2 text-xs font-mono-num font-bold text-[#1898AA] dark:text-[#6EE0F0]">
          <Trophy className="w-4 h-4 text-[#F4B93B]" />
          <span>{t.gameOverTitle}</span>
        </div>

        <div className="flex items-baseline justify-center lg:justify-start gap-3">
          <span className="font-display text-5xl sm:text-6xl font-bold text-[#0F3544] dark:text-[#F4B93B] font-mono-num leading-none">
            {score}
          </span>
          <div className="text-left">
            <div className="text-xs opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">
              {t.finalScoreLabel}
            </div>
            <div className="font-display text-xl sm:text-2xl font-bold text-[#0F3544] dark:text-[#F1ECE1]">
              {rating.label}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm leading-snug text-[#0F3544]/80 dark:text-[#F1ECE1]/80">
          {rating.description}
        </p>

        {/* Desktop Buttons */}
        <div className="hidden lg:grid grid-cols-2 gap-2.5 pt-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[48px] px-4 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.playAgain}</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="min-h-[48px] px-4 rounded-xl border border-[#0F3544]/18 dark:border-white/16 text-[#0F3544] dark:text-[#F1ECE1] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/8 active:scale-[0.98] transition"
          >
            <Home className="w-4 h-4" />
            <span>{t.homeMenu}</span>
          </button>
        </div>
      </motion.div>

      {/* Interactive Match Artwork Gallery */}
      <div className="flex-1 min-h-0 lg:col-span-6 flex flex-col items-center justify-center gap-2">
        {selectedRound ? (
          <>
            <div className="w-full max-w-[min(56vw,calc(100dvh-340px))] sm:max-w-[270px] lg:max-w-[360px]">
              <EaselCanvas layers={selectedRound.layers} compact />
            </div>

            <div className="w-full max-w-sm flex items-center justify-between gap-2 px-2">
              <button
                type="button"
                onClick={() => stepGallery(-1)}
                disabled={history.length <= 1}
                aria-label="Previous"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0F3544]/15 dark:border-white/15 flex items-center justify-center text-[#0F3544] dark:text-[#F1ECE1] disabled:opacity-30 active:scale-95 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="min-w-0 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  {selectedRound.guessed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  )}
                  <span className="font-display text-lg font-bold text-[#0F3544] dark:text-[#F4B93B] truncate">
                    {selectedWord}
                  </span>
                </div>
                <div className="text-[11px] font-mono-num opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">
                  {galleryIdx + 1}/{history.length} · {selectedRound.sheetsUsed} {t.sheets.toLowerCase()}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    downloadArtworkPng(selectedRound.layers, selectedWord, selectedRound.roundNumber);
                  }}
                  aria-label={t.saveArtwork}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0F3544]/15 dark:border-white/15 flex items-center justify-center text-[#0F3544] dark:text-[#F1ECE1] active:scale-95 transition"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepGallery(1)}
                  disabled={history.length <= 1}
                  aria-label="Next"
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0F3544]/15 dark:border-white/15 flex items-center justify-center text-[#0F3544] dark:text-[#F1ECE1] disabled:opacity-30 active:scale-95 transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm opacity-65 text-[#0F3544] dark:text-[#F1ECE1]">{t.galleryEmpty}</p>
        )}
      </div>

      {/* Mobile Bottom Actions */}
      <div className="shrink-0 lg:hidden grid grid-cols-12 gap-2">
        <button
          type="button"
          onClick={onHome}
          className="col-span-4 min-h-[50px] px-3 rounded-xl border border-[#0F3544]/18 dark:border-white/16 bg-[#FBF9F4] dark:bg-[#1B252B] text-[#0F3544] dark:text-[#F1ECE1] font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>{t.homeMenu}</span>
        </button>
        <button
          type="button"
          onClick={onPlayAgain}
          className="col-span-8 min-h-[50px] px-4 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>{t.playAgain}</span>
        </button>
      </div>
    </section>
  );
};
