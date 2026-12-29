const STORAGE_KEY = 'theme';
const DARK_CLASS = 'dark-theme';
const SYSTEM_DARK = '(prefers-color-scheme: dark)';

/** What was picked: a fixed theme, or whatever the Mac or phone is in. */
export type ThemeChoice = 'light' | 'dark' | 'system';

const ORDER: readonly ThemeChoice[] = ['light', 'dark', 'system'];
export const nextThemeChoice = (choice: ThemeChoice): ThemeChoice => ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length];

/** Nothing saved means "system": a new device opens in its own theme. */
export function themeChoice(): ThemeChoice {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

const listeners = new Set<() => void>();
export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The phone's status bar, and an installed app's title bar, take the page's own colour. Read from the palette, not from
 *  `backgroundColor`: that one fades between themes, so right after a switch it is still the old colour. */
function paintStatusBar(): void {
  const color = getComputedStyle(document.body).getPropertyValue('--paper').trim();
  if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

function paint(): void {
  const choice = themeChoice();
  const dark = choice === 'dark' || (choice === 'system' && window.matchMedia(SYSTEM_DARK).matches);
  document.body.classList.toggle(DARK_CLASS, dark);
  paintStatusBar();
}

/** Puts the theme on the page and keeps following the system. Called once before the app renders, so every route starts in it. */
export function applyStoredTheme(): void {
  paint();
  window.matchMedia(SYSTEM_DARK).addEventListener('change', paint);
}

/** The choice was changed in another window: paint it here too. */
export function themeChangedElsewhere(): void {
  paint();
  listeners.forEach((listener) => listener());
}

/** Switches the theme and remembers the choice. */
export function setThemeChoice(choice: ThemeChoice): void {
  localStorage.setItem(STORAGE_KEY, choice);
  paint();
  listeners.forEach((listener) => listener());
}
