const STORAGE_KEY = 'theme';
const DARK_CLASS = 'dark-theme';

/** The phone's status bar takes the page's own colour. */
function paintStatusBar(): void {
  const color = getComputedStyle(document.body).backgroundColor;
  if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

/** Whether the dark theme is currently on the page. */
export const isDarkTheme = () => document.body.classList.contains(DARK_CLASS);

/** Puts the saved theme on the page. Called once before the app renders, so every route — not just Home — starts in it. */
export function applyStoredTheme(): boolean {
  const dark = localStorage.getItem(STORAGE_KEY) === 'dark';
  document.body.classList.toggle(DARK_CLASS, dark);
  paintStatusBar();
  return dark;
}

/** Switches theme and remembers the choice. */
export function setTheme(dark: boolean): void {
  document.body.classList.toggle(DARK_CLASS, dark);
  localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
  paintStatusBar();
}
