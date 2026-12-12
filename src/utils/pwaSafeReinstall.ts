/**
 * Safely reinstalls / refreshes ONLY this Broad Lines PWA without affecting
 * any other apps hosted on the same origin (e.g., other GitHub Pages repositories)
 * and while strictly preserving all localStorage game saves & deck history.
 */
export async function safeReinstallBroadLinesApp(): Promise<void> {
  if (typeof window === 'undefined') return;

  // Compute exact current app directory scope (e.g. https://user.github.io/broad-lines/)
  const currentAppScope = new URL('./', window.location.href).href;

  // 1. Unregister ONLY Service Workers scoped strictly to this app's directory
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations
          .filter((reg) => reg.scope === currentAppScope)
          .map((reg) => reg.unregister())
      );
    } catch {
      // ignore SW unregister errors
    }
  }

  // 2. Delete ONLY caches prefixed specifically for Broad Lines (never touching sibling GitHub Pages apps)
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      const broadLinesCaches = cacheNames.filter(
        (name) =>
          name.startsWith('broad-lines-') ||
          name.includes('broad-lines-pwa')
      );
      await Promise.all(broadLinesCaches.map((name) => caches.delete(name)));
    } catch {
      // ignore CacheStorage errors
    }
  }

  // 3. Reload cleanly to fetch updated bundle & re-register Service Worker;
  //    localStorage keys (broad_lines_*) remain completely intact!
  window.location.reload();
}
