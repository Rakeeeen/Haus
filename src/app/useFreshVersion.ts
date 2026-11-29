import { useEffect } from 'react';

/**
 * A newer Haus takes over by itself. An installed app (a phone's home screen, a Mac's Dock) is resumed from memory for
 * days, still running the code it first loaded. So whenever it comes back to the screen it asks the site for its page again,
 * and if that page no longer names the files this one is running, it reloads. Never in the middle of typing or a dialog.
 */
const ASK_EVERY_MS = 60_000;

/** The built files a page starts from (its script and stylesheet). Empty on the dev server, which has none. */
const builtFiles = (page: Document): string[] =>
  Array.from(page.querySelectorAll('script[type="module"][src^="/assets/"], link[rel="stylesheet"][href^="/assets/"]'),
    (el) => el.getAttribute('src') ?? el.getAttribute('href') ?? '');

const isBusy = () => !!document.querySelector('[role="dialog"]') || !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');

export function useFreshVersion(reload: () => void = () => window.location.reload()): void {
  useEffect(() => {
    // Read once, at the start: what is added later (a page's own chunk) is not part of the version.
    const running = builtFiles(document);
    if (running.length === 0) return;
    let askedAt = 0;
    const check = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - askedAt < ASK_EVERY_MS) return;
      askedAt = Date.now();
      try {
        const response = await fetch('/', { cache: 'no-store' });
        if (!response.ok) return;
        const latest = builtFiles(new DOMParser().parseFromString(await response.text(), 'text/html'));
        // A page with no built files at all is not ours (a network's sign-in page): leave things be.
        if (latest.length > 0 && running.some((file) => !latest.includes(file)) && !isBusy()) reload();
      } catch {
        // Offline: ask again next time.
      }
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [reload]);
}
