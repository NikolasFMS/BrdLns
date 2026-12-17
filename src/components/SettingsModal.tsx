import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Eye,
  LayoutGrid,
  Moon,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sun,
  SunMedium,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TRANSLATIONS } from '../i18n/translations';
import type { DeckMemory, EaselDisplayMode, GameSettings } from '../types/game';
import { getDeckStats } from '../utils/deckMemory';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  deckMemory: DeckMemory;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetDeckMemory: () => void;
  onReinstallApp: () => void;
  onOpenRules: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  deckMemory,
  onUpdateSettings,
  onResetDeckMemory,
  onReinstallApp,
  onOpenRules,
  onClose,
}) => {
  const t = TRANSLATIONS[settings.language];
  const deckStats = getDeckStats(deckMemory);
  const [deckJustReset, setDeckJustReset] = useState(false);
  const [confirmReinstall, setConfirmReinstall] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      soundEngine.playTap();
      if (confirmReinstall) {
        setConfirmReinstall(false);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmReinstall, onClose]);

  const handleClose = () => {
    soundEngine.playTap();
    onClose();
  };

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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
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
          <h2 className="font-display text-xl font-bold tracking-wide">{t.settings}</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Quick access to Rules (moved out of cluttered header) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              hapticsEngine.tap();
              onClose();
              onOpenRules();
            }}
            className="w-full min-h-[52px] px-3.5 py-2.5 rounded-xl bg-[#0F3544]/6 dark:bg-white/6 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 border border-[#0F3544]/10 dark:border-white/10 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-[#1898AA]/15 text-[#1898AA] dark:text-[#6EE0F0] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight">{t.rules}</div>
                <div className="text-xs opacity-65 leading-snug mt-0.5">{t.rulesOpenDesc}</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
          </button>

          {/* 3-Way Easel Display & Drawing Mode */}
          <div>
            <p className="text-xs font-semibold opacity-70 mb-2">{t.settingsEaselMode}</p>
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
                    className={`relative min-h-[40px] px-1.5 rounded-lg flex items-center justify-center gap-1 text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap ${
                      isActive ? 'text-white' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settings-easel-mode"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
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
            <p className="mt-1.5 text-xs opacity-70 leading-snug">{easelModeDescription}</p>
          </div>

          {/* Theme Switcher */}
          <div>
            <p className="text-xs font-semibold opacity-70 mb-2">{t.settingsTheme}</p>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0F3544]/8 dark:bg-black/30">
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ theme: 'dark' });
                  soundEngine.playTap();
                  hapticsEngine.tap();
                }}
                className={`relative min-h-[40px] px-3 rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  settings.theme === 'dark' ? 'text-[#131A1E]' : 'opacity-75 hover:opacity-100'
                }`}
              >
                {settings.theme === 'dark' && (
                  <motion.span
                    layoutId="settings-theme-mode"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#F4B93B] shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Moon className="w-4 h-4 shrink-0" />
                  <span>{t.themeDark}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ theme: 'light' });
                  soundEngine.playTap();
                  hapticsEngine.tap();
                }}
                className={`relative min-h-[40px] px-3 rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  settings.theme === 'light' ? 'text-white' : 'opacity-75 hover:opacity-100'
                }`}
              >
                {settings.theme === 'light' && (
                  <motion.span
                    layoutId="settings-theme-mode"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#0F3544] shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Sun className="w-4 h-4 shrink-0" />
                  <span>{t.themeLight}</span>
                </span>
              </button>
            </div>
          </div>

          {/* Toggles */}
          <div className="divide-y divide-[#0F3544]/10 dark:divide-white/10">
            {/* Keep Screen Awake (ON by default) */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <SunMedium className="w-4 h-4 mt-0.5 shrink-0 text-[#1898AA] dark:text-[#26B0C4]" />
                <div>
                  <p className="text-sm font-medium">{t.settingsWakeLock}</p>
                  <p className="text-xs opacity-65 leading-snug mt-0.5">{t.settingsWakeLockDesc}</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.keepScreenAwake}
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  onUpdateSettings({ keepScreenAwake: !settings.keepScreenAwake });
                }}
                className={`shrink-0 w-12 h-7 rounded-full transition-colors p-0.5 ${
                  settings.keepScreenAwake ? 'bg-[#1898AA]' : 'bg-[#0F3544]/20 dark:bg-white/15'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    settings.keepScreenAwake ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Sound */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#1898AA] dark:text-[#26B0C4]" />
                ) : (
                  <VolumeX className="w-4 h-4 opacity-50" />
                )}
                <span className="text-sm font-medium">{t.settingsSound}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.soundEnabled}
                onClick={() => {
                  const next = !settings.soundEnabled;
                  soundEngine.enabled = next;
                  onUpdateSettings({ soundEnabled: next });
                  if (next) soundEngine.playStrokeCommit();
                }}
                className={`w-12 h-7 rounded-full transition-colors p-0.5 ${
                  settings.soundEnabled ? 'bg-[#1898AA]' : 'bg-[#0F3544]/20 dark:bg-white/15'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Haptics */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[#1898AA] dark:text-[#26B0C4]" />
                <span className="text-sm font-medium">{t.settingsHaptics}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.hapticsEnabled}
                onClick={() => {
                  const next = !settings.hapticsEnabled;
                  hapticsEngine.enabled = next;
                  onUpdateSettings({ hapticsEnabled: next });
                  if (next) hapticsEngine.commit();
                }}
                className={`w-12 h-7 rounded-full transition-colors p-0.5 ${
                  settings.hapticsEnabled ? 'bg-[#1898AA]' : 'bg-[#0F3544]/20 dark:bg-white/15'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    settings.hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Official surrender penalty toggle */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{t.settingsPenalty}</p>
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

            {/* Persistent Deck Memory Status & Reset */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{t.settingsDeckMemory}</p>
                <p className="text-xs font-mono-num opacity-65 mt-0.5">
                  {t.deckRemainingLabel}: {deckStats.remainingWordsCount}/{deckStats.totalWords}
                </p>
              </div>
              <button
                type="button"
                disabled={deckStats.usedWordsCount === 0}
                onClick={() => {
                  onResetDeckMemory();
                  setDeckJustReset(true);
                  window.setTimeout(() => setDeckJustReset(false), 1600);
                }}
                className="shrink-0 min-h-[36px] px-3 rounded-lg border border-[#0F3544]/18 dark:border-white/16 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-35 hover:bg-black/5 dark:hover:bg-white/8 active:scale-95 transition whitespace-nowrap"
              >
                {deckJustReset ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{t.settingsDeckResetDone}</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.settingsDeckReset}</span>
                  </>
                )}
              </button>
            </div>

            {/* Safe Scoped Reinstall / Refresh App (Preserves game progress & sibling GitHub Pages apps) */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{t.settingsReinstallTitle}</p>
                <p className="text-xs opacity-65 leading-snug mt-0.5">{t.settingsReinstallDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  setConfirmReinstall(true);
                }}
                className="shrink-0 min-h-[36px] px-3 rounded-lg border border-[#1898AA]/40 bg-[#1898AA]/10 text-[#0F3544] dark:text-[#6EE0F0] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#1898AA]/20 active:scale-95 transition whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.settingsReinstallBtn}</span>
              </button>
            </div>
          </div>

          <PWAInstallButton language={settings.language} />
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 py-3 border-t border-[#0F3544]/10 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            className="w-full min-h-[44px] rounded-xl bg-[#0F3544] dark:bg-[#F4B93B] text-white dark:text-[#131A1E] font-bold text-sm active:scale-[0.98] transition"
          >
            {t.close}
          </button>
        </div>
      </motion.div>

      {/* Confirm Reinstall Dialog */}
      <AnimatePresence>
        {confirmReinstall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playTap();
              setConfirmReinstall(false);
            }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl cardboard-panel p-5 text-[#0F3544] dark:text-[#F1ECE1] space-y-3"
            >
              <h3 className="font-display text-xl font-bold">{t.settingsReinstallConfirmTitle}</h3>
              <p className="text-sm opacity-85 leading-snug">{t.settingsReinstallConfirmBody}</p>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setConfirmReinstall(false);
                  }}
                  className="min-h-[44px] rounded-xl border border-[#0F3544]/18 dark:border-white/15 font-semibold text-sm"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReinstall(false);
                    onReinstallApp();
                  }}
                  className="min-h-[44px] rounded-xl bg-[#1898AA] text-white font-bold text-sm active:scale-95 transition"
                >
                  {t.settingsReinstallConfirmYes}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
