import { useCallback, useMemo } from 'react';
import { beatScale, dropGlow, phaseIn, runOf } from '@/domain/health/pulse';
import { useBeatClock } from '@/ui/useBeatClock';

/** The heart (`data-heart`) swells, and the groups of drops (`data-drops`) light one after another, along the way they are listed. */
const pump = (box: HTMLElement, phase: number) => {
  const heart = box.querySelector<HTMLElement>('[data-heart]');
  if (heart) heart.style.transform = `scale(${beatScale(phase)})`;
  const drops = box.querySelectorAll<HTMLElement>('[data-drops]');
  drops.forEach((group, i) => { group.style.opacity = String(dropGlow(phase - i / drops.length)); });
};

/** Put on a box with a heart and vessels in it: they beat in his rhythm (`rates`, a beat to each). */
export function usePump<T extends HTMLElement>(rates: readonly number[]) {
  const run = useMemo(() => runOf(rates), [rates]);
  const beat = useCallback((box: T, seconds: number) => pump(box, phaseIn(run, seconds)), [run]);
  return useBeatClock<T>(beat);
}
