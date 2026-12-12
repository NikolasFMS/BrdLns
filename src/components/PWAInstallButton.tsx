import React, { useEffect, useState } from 'react';
import { Download, Share } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

interface PWAInstallButtonProps {
  language: Language;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ language }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        soundEngine.playTap();
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showIOSGuide]);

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
        className="w-full min-h-[44px] px-4 text-sm flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] whitespace-nowrap shrink-0 border border-[#1898AA]/40 bg-[#1898AA]/12 text-[#0F3544] dark:text-[#6EE0F0] hover:bg-[#1898AA]/20"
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
          className="w-full min-h-[44px] px-4 text-sm flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] whitespace-nowrap shrink-0 border border-[#1898AA]/35 bg-[#1898AA]/10 text-[#0F3544] dark:text-[#6EE0F0]"
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{t.installIOS}</span>
        </button>

        <AnimatePresence>
          {showIOSGuide && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playTap();
                setShowIOSGuide(false);
              }}
              className="fixed inset-0 z-60 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-2xl cardboard-panel p-5 text-[#0F3544] dark:text-[#F1ECE1]"
              >
                <h3 className="font-display text-xl font-bold tracking-wide">{t.iosGuideTitle}</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-90">{t.iosGuideStep1}</p>
                <p className="mt-2 text-sm leading-relaxed opacity-90">{t.iosGuideStep2}</p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setShowIOSGuide(false);
                  }}
                  className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F3544] dark:bg-[#F4B93B] text-white dark:text-[#131A1E] text-sm font-bold"
                >
                  {t.close}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return null;
};
