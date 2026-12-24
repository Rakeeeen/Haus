/** What the arrow leans towards: anything that can be pressed or typed in. */
const CLICKABLE = 'a, button, input, textarea, select, .cursor-pointer';

/** It stands up again only after this long off everything, so crossing the gap between two tabs doesn't flick it. */
const LINGER_MS = 120;

/** Sets `data-hover` on the drawn pointer while it is over something clickable (global.css tilts it). Returns the undo. */
export function watchClickables(cursor: HTMLElement): () => void {
  let settle = 0;
  const over = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest(CLICKABLE)) {
      window.clearTimeout(settle);
      settle = 0;
      cursor.toggleAttribute('data-hover', true);
    } else if (!settle) {
      settle = window.setTimeout(() => { settle = 0; cursor.removeAttribute('data-hover'); }, LINGER_MS);
    }
  };
  window.addEventListener('pointerover', over, { passive: true });
  return () => {
    window.removeEventListener('pointerover', over);
    window.clearTimeout(settle);
    cursor.removeAttribute('data-hover');
  };
}
