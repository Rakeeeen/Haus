/**
 * The Mac app (`desktop/`, Tauri) shows this same site in its own window and adds what only an app can do: the menu bar
 * mark, signing in through the browser, Touch ID. Inside the app, Tauri puts `window.__TAURI__` on the page; anywhere else
 * (a browser, the phone) it isn't there, `isDesktopApp()` is false and nothing here is called.
 *
 * The app answers a call (`desktopCall`) and sends its own news as a window event named `haus:<name>` (`onDesktopEvent`).
 */

interface TauriGlobal {
  core: { invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T> };
}

const tauri = (): TauriGlobal | undefined => (window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__;

/** Whether this page is running inside the Mac app. */
export const isDesktopApp = (): boolean => typeof window !== 'undefined' && typeof tauri()?.core?.invoke === 'function';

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
export const MAC_APP_DOWNLOAD_URL = 'https://github.com/Rakeeeen/Haus/releases/latest/download/Haus.dmg';

const MAC_APP_KEY = 'hausMacApp';

/** This browser has just signed the Mac app in, so the app is on this Mac: the site stops offering it here. */
export function rememberMacApp(): void {
  try { localStorage.setItem(MAC_APP_KEY, '1'); } catch { /* private mode: it is only a hint */ }
}

/** Whether this browser has signed the Mac app in before. */
export function macAppKnown(): boolean {
  try { return localStorage.getItem(MAC_APP_KEY) === '1'; } catch { return false; }
}
