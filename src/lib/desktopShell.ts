/**
 * The Mac app (`desktop/`, Tauri) shows this same site in its own window and adds what only an app can do:
 * mark, signing in through the browser, Touch ID. Inside the app, Tauri puts `window.__TAURI__` on the page; anywhere else
 * (a browser, the phone) it isn't there, `isDesktopApp()` is false and nothing here is called.
 *
 * The app answers a call (`desktopCall`) and sends its own news as a window event named `haus:<name>` (`onDesktopEvent`).
 */

interface TauriGlobal {
  core: { invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T> };
}

const tauri = (): TauriGlobal | undefined => (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;

/** Whether the Mac app's window has no title bar of its own (its buttons lie over the page's top left); older ones do. */
export const hasOverlayTitleBar = (): boolean => (window as unknown as { __hausOverlay?: boolean }).__hausOverlay === true;

/**
 * Tells the app whether the page's own pointer is on screen, so the app holds the Mac's arrow out of sight meanwhile. Once it
 * has taken that on, the page stops blanking the arrow itself (global.css); an app without it doesn't answer, and the page
 * goes on doing it.
 */
export const setOwnPointer = (own: boolean): void => {
  desktopCall('set_own_pointer', { own })
    .then(() => { document.documentElement.toggleAttribute('data-app-pointer', own); })
    .catch(() => {});
};

/** Whether this page is running inside the Mac app. */
export const isDesktopApp = (): boolean => typeof window !== 'undefined' && typeof tauri()?.core?.invoke === 'function';

/**
 * Whether the Mac app has left going back / forward with two fingers to the page (it says so by setting this once the page
 * has loaded; an older app still swipes by itself, and the page must not swipe too — one swipe would go back twice).
 * WebKit's own swipe slides a snapshot of the page, which for a single-page app like Haus is blank or stale until the page
 * redraws; the page's own swipe (`ui/useHistorySwipe`) goes back with Haus's own page transition instead.
 */
export const appLeavesSwipeToPage = (): boolean => (window as unknown as { __hausPageSwipe?: boolean }).__hausPageSwipe === true;

/** Asks the Mac app to do something (one of the commands in `desktop/src-tauri/src/lib.rs`). */
export function desktopCall<T = void>(command: string, args?: Record<string, unknown>): Promise<T> {
  const shell = tauri();
  if (!shell) return Promise.reject(new Error('Not in the Mac app'));
  return shell.core.invoke<T>(command, args);
}

/** Listens for the Mac app's `haus:<name>` events; returns how to stop. */
export function onDesktopEvent<T>(name: string, listener: (detail: T) => void): () => void {
  const handle = (event: Event) => listener((event as CustomEvent<T>).detail);
  window.addEventListener(`haus:${name}`, handle);
  return () => window.removeEventListener(`haus:${name}`, handle);
}

/** Where the Mac app is downloaded from: the newest release of the repository on GitHub (`desktop/`, built by hand). */
/** Closes the Mac app's window (it waits in the Dock); nothing in a browser, whose own ⌘W does that. */
export function closeWindow(): void {
  const shell = tauri() as unknown as { window?: { getCurrentWindow?: () => { close: () => Promise<void> } } } | undefined;
  void shell?.window?.getCurrentWindow?.().close().catch(() => {});
}

export const MAC_APP_DOWNLOAD_URL = 'https://github.com/Rakeeeen/Haus/releases/latest/download/Haus.dmg';
