import { useEffect, useRef } from 'react';

/**
 * A newer Haus takes over by itself. An installed app (a phone's home screen, a Mac's Dock) is resumed from memory for
 * days, still running the code it first loaded. So whenever it comes back to the screen it asks the site for its page again,
 * and if that page names a built file this one doesn't have, it reloads. Never in the middle of typing or a dialog.
 *
 * Only that way round: a screen opened later adds its own stylesheet to the running page, which the site's page never
 * names. That is not a new version.
 */
const ASK_EVERY_MS = 60_000;

/** The built files a page starts from (its script and stylesheets). Empty on the dev server, which has none. */
const builtFiles = (page: Document): string[] =>
  Array.from(page.querySelectorAll('script[type="module"][src^="/assets/"], link[rel="stylesheet"][href^="/assets/"]'),
    (el) => el.getAttribute('src') ?? el.getAttribute('href') ?? '');

const isBusy = () => !!document.querySelector('[role="dialog"]') || !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');

const reloadPage = () => window.location.reload();

export function useFreshVersion(reload: () => void = reloadPage): void {
  // Held in a ref: the listeners are set once, so the wait between two questions is never forgotten.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    if (builtFiles(document).length === 0) return;
    let askedAt = 0;
    const check = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - askedAt < ASK_EVERY_MS) return;
      askedAt = Date.now();
      try {
        const response = await fetch('/', { cache: 'no-store' });
        if (!response.ok) return;
        // A page with no built files at all is not ours (a network's sign-in page): it names nothing, so nothing happens.
        const latest = builtFiles(new DOMParser().parseFromString(await response.text(), 'text/html'));
        const running = builtFiles(document);
        if (latest.some((file) => !running.includes(file)) && !isBusy()) reloadRef.current();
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
  }, []);
}
