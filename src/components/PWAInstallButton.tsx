import React, { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ language, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = TRANSLATIONS[language];

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playTap();
          hapticsEngine.tap();
          install();
        }}
        className={`flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] whitespace-nowrap shrink-0 border border-[#1898AA]/40 bg-[#1898AA]/12 text-[#0F3544] dark:text-[#6EE0F0] hover:bg-[#1898AA]/20 ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'w-full min-h-[44px] px-4 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap();
            hapticsEngine.tap();
            setShowIOSGuide(true);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] whitespace-nowrap shrink-0 border border-[#1898AA]/35 bg-[#1898AA]/10 text-[#0F3544] dark:text-[#6EE0F0] ${
            compact ? 'min-h-[40px] px-3 text-xs' : 'w-full min-h-[44px] px-4 text-sm'
          }`}
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{t.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl cardboard-panel p-5 text-[#0F3544] dark:text-[#F1ECE1]">
              <h3 className="font-display text-xl font-bold tracking-wide">{t.iosGuideTitle}</h3>
              <p className="mt-3 text-sm leading-relaxed opacity-90">{t.iosGuideStep1}</p>
              <p className="mt-2 text-sm leading-relaxed opacity-90">{t.iosGuideStep2}</p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F3544] dark:bg-[#F4B93B] text-white dark:text-[#131A1E] text-sm font-bold"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
