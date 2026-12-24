/** What the arrow leans towards: anything that can be pressed or typed in. */
const CLICKABLE = 'a, button, [role="button"], input, select, textarea, label[for], .cursor-pointer';

/** Sets `data-hover` on the drawn pointer while it is over something clickable (global.css tilts it). Returns the undo. */
export function watchClickables(cursor: HTMLElement): () => void {
  const over = (e: PointerEvent) => {
    cursor.toggleAttribute('data-hover', e.target instanceof Element && !!e.target.closest(CLICKABLE));
  };
  window.addEventListener('pointerover', over, { passive: true });
  return () => {
    window.removeEventListener('pointerover', over);
    cursor.removeAttribute('data-hover');
  };
}
