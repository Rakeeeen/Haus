import { useEffect, useRef } from 'react';
import { isRtl } from '@/lib/lang';

/** Where an arrow key already means something: a field, a menu, a dialog. */
const TAKEN = 'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [role="listbox"]';

/** `across`: ← and →, read the way the page reads (in Arabic → goes back). `down`: ↑ goes back and ↓ goes on. */
type Axis = 'across' | 'down';
const KEYS: Record<Axis, readonly string[]> = { across: ['ArrowLeft', 'ArrowRight'], down: ['ArrowUp', 'ArrowDown'] };

const goesBack = (key: string, axis: Axis): boolean => (axis === 'down' ? key === 'ArrowUp' : (key === 'ArrowRight') === isRtl());

/** The keyboard's arrows as «back» and «on». Left alone while something else has a use for them. */
export function useArrowKeys(onBack: () => void, onOn: () => void, axis: Axis = 'across'): void {
  const steps = useRef({ onBack, onOn });
  steps.current = { onBack, onOn };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !KEYS[axis].includes(e.key)) return;
      if (document.querySelector('[role="dialog"]') || (e.target instanceof Element && e.target.closest(TAKEN))) return;
      e.preventDefault();
      // What was pressed last still holds the focus, and a key would draw its ring around it though the arrows aren't its.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (goesBack(e.key, axis)) steps.current.onBack(); else steps.current.onOn();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [axis]);
}
