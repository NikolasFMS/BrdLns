import { useEffect, useRef } from 'react';

/**
 * Keeps the mobile screen awake via the standard Screen Wake Lock API when enabled.
 * Automatically re-acquires the lock when returning to the tab or after a user gesture.
 */
export function useWakeLock(enabled: boolean) {
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof document === 'undefined') return;
    if (!('wakeLock' in navigator) || !navigator.wakeLock) return;

    let cancelled = false;

    const releaseLock = async () => {
      if (sentinelRef.current && !sentinelRef.current.released) {
        try {
          await sentinelRef.current.release();
        } catch {
          // ignore release failures
        }
      }
      sentinelRef.current = null;
    };

    const requestLock = async () => {
      if (!enabled || cancelled || document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) return;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await lock.release();
          return;
        }
        sentinelRef.current = lock;
      } catch {
        // Silently ignore if battery saver or browser gesture policy defers wakeLock
      }
    };

    if (enabled) {
      requestLock();
    } else {
      releaseLock();
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && enabled) {
        requestLock();
      }
    };

    const handleInteraction = () => {
      if (enabled && (!sentinelRef.current || sentinelRef.current.released)) {
        requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pointerdown', handleInteraction, { passive: true });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointerdown', handleInteraction);
      releaseLock();
    };
  }, [enabled]);
}
