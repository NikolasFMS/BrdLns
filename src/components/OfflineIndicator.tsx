import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/game';

interface OfflineIndicatorProps {
  language: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  const t = TRANSLATIONS[language];
  return (
    <div className="shrink-0 w-full px-3 py-1.5 bg-[#D97706] text-white text-xs font-semibold flex items-center justify-center gap-2">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">{t.offlineBanner}</span>
    </div>
  );
};
