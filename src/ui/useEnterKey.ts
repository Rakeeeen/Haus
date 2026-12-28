import { useEffect, useRef } from 'react';

/** What has its own use for Enter while it holds the keyboard. */
const TAKEN = 'input, textarea, select, button, a, summary, [contenteditable="true"], [role="button"], [role="dialog"], [role="menu"], [role="listbox"]';

/** Enter pressed while nothing holds the keyboard: for «open what is in front». */
export function useEnterKey(onEnter: () => void): void {
  const press = useRef(onEnter);
  press.current = onEnter;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
      if (document.querySelector('[role="dialog"]') || (e.target instanceof Element && e.target.closest(TAKEN))) return;
      e.preventDefault();
      press.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
