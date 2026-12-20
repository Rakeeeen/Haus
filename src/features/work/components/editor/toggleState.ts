/** Whether a toggle stands open is this device's own matter, not the page's: opening one is not an edit. */
const key = (level: number, summary: string) => `haus:toggle:${level}:${summary.trim().slice(0, 80)}`;

export function wasOpen(level: number, summary: string): boolean {
  try { return window.localStorage.getItem(key(level, summary)) === '1'; } catch { return false; }
}

export function rememberOpen(level: number, summary: string, open: boolean): void {
  try {
    if (open) window.localStorage.setItem(key(level, summary), '1');
    else window.localStorage.removeItem(key(level, summary));
  } catch { /* no storage: it opens closed next time */ }
}
