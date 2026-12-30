/**
 * The Mac app (`desktop/chrome/`) shows this same site in its own window and adds what only an app can do: tabs torn into
 * windows, signing in through the browser, Touch ID. Inside the app, its preload puts `window.__TAURI__` on the page (the
 * name the first app used, kept); anywhere else
 * (a browser, the phone) it isn't there, `isDesktopApp()` is false and nothing here is called.
 *
 * The app answers a call (`desktopCall`) and sends its own news as a window event named `haus:<name>` (`onDesktopEvent`).
 */

interface TauriGlobal {
  core: { invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T> };
}

const tauri = (): TauriGlobal | undefined => (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;

/** Whether the window has no title bar of its own: the Mac app's buttons lie over the page's top left. */
export const hasOverlayTitleBar = (): boolean => (window as unknown as { __hausOverlay?: boolean }).__hausOverlay === true;

/** Whether this page is running inside the Mac app. */
export const isDesktopApp = (): boolean => typeof window !== 'undefined' && typeof tauri()?.core?.invoke === 'function';

/** Whether the Mac app has left going back / forward with two fingers to the page (`ui/useHistorySwipe`). */
export const appLeavesSwipeToPage = (): boolean => (window as unknown as { __hausPageSwipe?: boolean }).__hausPageSwipe === true;

interface AppWindows { __hausWindows?: boolean; __hausExtraWindow?: unknown }
const windows = (): AppWindows => window as unknown as AppWindows;

/** Whether the app can give a tab a window of its own (the Mac app; a browser has its own tabs). */
export const canTearTabs = (): boolean => windows().__hausWindows === true;

/** In a window a tab was torn off into: that tab, as the app was given it. Null in the first window and in a browser. */
export const extraWindowTab = (): unknown => (typeof window === 'undefined' ? null : windows().__hausExtraWindow ?? null);

/** Asks the Mac app to do something (one of the commands in `desktop/chrome/src/commands.js`). */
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

/** Closes the Mac app's window (it waits in the Dock); nothing in a browser, whose own ⌘W does that. */
export function closeWindow(): void {
  const shell = tauri() as unknown as { window?: { getCurrentWindow?: () => { close: () => Promise<void> } } } | undefined;
  void shell?.window?.getCurrentWindow?.().close().catch(() => { /* already closing */ });
}
