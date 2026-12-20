import { useEffect, useRef, useState } from 'react';

/**
 * Whether the site has a newer Haus than the one running: true once it does (`app/UpdateNotice` says so, and the person
 * picks the moment). The page never reloads itself in front of anyone.
 *
 * A phone says nothing and takes it quietly: its app is resumed from memory for days, so the reload happens the moment the
 * app is put away, never while it is being looked at, typed in or in a dialog.
 *
 * "Newer" is: the site's page names a built file this one doesn't have. Only that way round — a screen opened later adds its
 * own stylesheet to the running page, which the site's page never names.
 */
const ASK_EVERY_MS = 60_000;
/** A window left open and in front gets no event to ask on. */
const ASK_WHILE_OPEN_MS = 10 * 60_000;

/** The built files a page starts from (its script and stylesheets). Empty on the dev server, which has none. */
const builtFiles = (page: Document): string[] =>
  Array.from(page.querySelectorAll('script[type="module"][src^="/assets/"], link[rel="stylesheet"][href^="/assets/"]'),
    (el) => el.getAttribute('src') ?? el.getAttribute('href') ?? '');

const isBusy = () => !!document.querySelector('[role="dialog"]') || !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
const isPhone = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;
const reloadPage = () => window.location.reload();

export function useNewVersion(reload: () => void = reloadPage): boolean {
  const [waiting, setWaiting] = useState(false);
  // Held in a ref: the listeners are set once, so the wait between two questions is never forgotten.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  useEffect(() => {
    if (builtFiles(document).length === 0) return;
    let askedAt = 0;
    let newer = false;
    const ask = async () => {
      if (newer || document.visibilityState !== 'visible' || Date.now() - askedAt < ASK_EVERY_MS) return;
      askedAt = Date.now();
      try {
        const response = await fetch('/', { cache: 'no-store' });
        if (!response.ok) return;
        // A page with no built files at all is not ours (a network's sign-in page): it names nothing, so nothing happens.
        const latest = builtFiles(new DOMParser().parseFromString(await response.text(), 'text/html'));
        const running = builtFiles(document);
        newer = latest.some((file) => !running.includes(file));
        if (newer) setWaiting(true);
      } catch {
        // Offline: ask again next time.
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void ask();
      else if (newer && isPhone() && !isBusy()) reloadRef.current();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', ask);
    const every = window.setInterval(ask, ASK_WHILE_OPEN_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', ask);
      window.clearInterval(every);
    };
  }, []);

  return waiting;
}
