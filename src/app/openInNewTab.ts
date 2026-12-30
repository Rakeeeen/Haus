/**
 * A ⌘-click on anything that leads somewhere opens it in a new tab: was ⌘ down for the click being handled? Apart from the
 * tab bar, which only the Mac app downloads, because every screen asks this on its way somewhere.
 */
let commandHeld = false;

export const openInNewTab = (): boolean => commandHeld;

/** Listens for ⌘ while there are tabs to open; returns the way to stop. */
export function watchCommandKey(): () => void {
  const note = (e: MouseEvent | KeyboardEvent) => { commandHeld = e.metaKey || e.ctrlKey; };
  const events = ['click', 'keydown', 'keyup'] as const;
  events.forEach((type) => window.addEventListener(type, note, true));
  return () => { events.forEach((type) => window.removeEventListener(type, note, true)); commandHeld = false; };
}
