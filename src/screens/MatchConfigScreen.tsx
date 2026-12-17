import React from 'react';
import {
  ArrowLeft,
  Camera,
  Eye,
  LayoutGrid,
  Play,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { TRANSLATIONS } from '../i18n/translations';
import type { EaselDisplayMode, GameSettings } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface MatchConfigScreenProps {
  settings: GameSettings;
  players: string[];
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onBack: () => void;
  onStart: () => void;
}

const SHEET_OPTIONS = [15, 20, 25, 30] as const;

export const MatchConfigScreen: React.FC<MatchConfigScreenProps> = ({
  settings,
  players,
  onUpdateSettings,
  onBack,
  onStart,
}) => {
  const t = TRANSLATIONS[settings.language];
  const selectedSheets = settings.defaultTotalSheets || 25;

  const easelModes: { id: EaselDisplayMode; label: string; icon: React.ReactNode }[] = [
    { id: 'thumbnail', label: t.easelModeThumbnail, icon: <LayoutGrid className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'hold_peek', label: t.easelModeHold, icon: <Eye className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'paper_photo', label: t.easelModePaper, icon: <Camera className="w-3.5 h-3.5 shrink-0" /> },
  ];

  const easelModeDescription =
    settings.easelMode === 'thumbnail'
      ? t.easelModeThumbnailDesc
      : settings.easelMode === 'hold_peek'
      ? t.easelModeHoldDesc
      : t.easelModePaperDesc;

  return (
    <section className="flex-1 min-h-0 w-full max-w-xl mx-auto px-4 py-3 sm:py-5 flex flex-col justify-between gap-3">
      {/* Top Step Bar */}
      <div className="shrink-0 space-y-1">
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
            <span className="opacity-75">{t.matchConfigStep}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1 font-mono-num">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{players.length}</span>
            </span>
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#0F3544] dark:text-[#F4B93B]">
          {t.matchConfigTitle}
        </h1>
      </div>

      {/* Match Configuration Panel */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 flex flex-col gap-3">
        {/* 1. Easel & Drawing Mode */}
        <div className="cardboard-panel rounded-2xl p-3.5 sm:p-4 space-y-2">
          <p className="text-xs font-semibold opacity-70 text-[#0F3544] dark:text-[#F1ECE1]">
            {t.settingsEaselMode}
          </p>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0F3544]/8 dark:bg-black/30">
            {easelModes.map((item) => {
              const isActive = settings.easelMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ easelMode: item.id });
                    soundEngine.playTap();
                    hapticsEngine.tap();
                  }}
                  className={`relative min-h-[42px] px-1.5 rounded-lg flex items-center justify-center gap-1 text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap ${
                    isActive ? 'text-white' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="match-easel-mode"
                      transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-[#1898AA] shadow-xs"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs opacity-70 leading-snug">{easelModeDescription}</p>
        </div>

        {/* 2. Sheets per Match */}
        <div className="cardboard-panel rounded-2xl p-3.5 sm:p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold opacity-70 text-[#0F3544] dark:text-[#F1ECE1]">
              {t.matchSheetsCount}
            </p>
            {selectedSheets === 25 && (
              <span className="text-[11px] font-medium text-[#1898AA] dark:text-[#6EE0F0]">
                25 · {t.matchSheetsOfficial}
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SHEET_OPTIONS.map((n) => {
              const isActive = selectedSheets === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ defaultTotalSheets: n });
                    soundEngine.playTap();
                    hapticsEngine.tap();
                  }}
                  className={`relative min-h-[44px] rounded-xl font-mono-num text-base font-bold transition-colors active:scale-95 ${
                    isActive
                      ? 'text-[#131A1E]'
                      : 'bg-[#0F3544]/6 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] hover:bg-[#0F3544]/12 dark:hover:bg-white/12'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="match-sheets-count"
                      transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                      className="absolute inset-0 rounded-xl bg-[#F4B93B] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{n}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Match Rule Switches */}
        <div className="cardboard-panel rounded-2xl px-3.5 sm:px-4 divide-y divide-[#0F3544]/10 dark:divide-white/10">
          {/* Surrender penalty */}
          <div className="py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight">{t.settingsPenalty}</p>
              <p className="text-xs opacity-65 leading-snug mt-0.5">{t.settingsPenaltyDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.surrenderPenalty}
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                onUpdateSettings({ surrenderPenalty: !settings.surrenderPenalty });
              }}
              className={`shrink-0 w-12 h-7 rounded-full transition-colors p-0.5 ${
                settings.surrenderPenalty ? 'bg-[#1898AA]' : 'bg-[#0F3544]/20 dark:bg-white/15'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  settings.surrenderPenalty ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Random first critic */}
          <div className="py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight">{t.matchRandomCritic}</p>
              <p className="text-xs opacity-65 leading-snug mt-0.5">{t.matchRandomCriticDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.randomFirstCritic}
              onClick={() => {
                soundEngine.playTap();
                hapticsEngine.tap();
                onUpdateSettings({ randomFirstCritic: !settings.randomFirstCritic });
              }}
              className={`shrink-0 w-12 h-7 rounded-full transition-colors p-0.5 ${
                settings.randomFirstCritic ? 'bg-[#1898AA]' : 'bg-[#0F3544]/20 dark:bg-white/15'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  settings.randomFirstCritic ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Start Match Bottom CTA */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onStart}
          className="w-full min-h-[52px] rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-current shrink-0" />
          <span>{t.startMatch}</span>
        </button>
      </div>
    </section>
  );
};
