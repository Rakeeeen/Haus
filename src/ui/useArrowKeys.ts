import { useEffect, useRef } from 'react';
import { isRtl } from '@/lib/lang';

/** Where an arrow key already means something: a field, a menu, a dialog. */
const TAKEN = 'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [role="listbox"]';

/** `across`: ← and →, read the way the page reads (in Arabic → goes back). `down`: ↑ goes back and ↓ goes on. */
type Axis = 'across' | 'down';
const KEYS: Record<Axis, readonly string[]> = { across: ['ArrowLeft', 'ArrowRight'], down: ['ArrowUp', 'ArrowDown'] };

const goesBack = (key: string, axis: Axis): boolean => (axis === 'down' ? key === 'ArrowUp' : (key === 'ArrowRight') === isRtl());

/** Who wants each pair of arrows; the last one has them. */
const holders: Record<Axis, symbol[]> = { across: [], down: [] };

interface Options {
  /** For the whole app: takes the arrows only when no screen on show has a use of its own for them. */
  fallback?: boolean;
  off?: boolean;
}

/** The keyboard's arrows as «back» and «on». Left alone while something else has a use for them. */
export function useArrowKeys(onBack: () => void, onOn: () => void, axis: Axis = 'across', { fallback = false, off = false }: Options = {}): void {
  const steps = useRef({ onBack, onOn, off });
  steps.current = { onBack, onOn, off };
  useEffect(() => {
    const mine = Symbol();
    if (fallback) holders[axis].unshift(mine); else holders[axis].push(mine);
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !KEYS[axis].includes(e.key)) return;
      if (steps.current.off || holders[axis][holders[axis].length - 1] !== mine) return;
      if (document.querySelector('[role="dialog"]') || (e.target instanceof Element && e.target.closest(TAKEN))) return;
      e.preventDefault();
      // What was pressed last still holds the focus, and a key would draw its ring around it though the arrows aren't its.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (goesBack(e.key, axis)) steps.current.onBack(); else steps.current.onOn();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      holders[axis].splice(holders[axis].indexOf(mine), 1);
    };
  }, [axis, fallback]);
}
