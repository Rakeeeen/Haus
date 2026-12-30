import { useSyncExternalStore } from 'react';
import type { Layers } from '@/ui/sketchIcons.data';

/**
 * The line boil's second and third redraws of the drawings every screen uses. They are two thirds of those drawings and the
 * first paint shows none of them, so they are fetched after it, the first time something boils. Until then, and if the
 * fetch fails, a drawing stands still. (Finance's and ⌘Z's drawings arrive with all three in their own files.)
 */
const whole = new WeakMap<readonly Layers[], readonly Layers[]>();
const waiting = new Set<() => void>();
let asked = false;

export function fetchRedraws(): void {
  if (asked) return;
  asked = true;
  import('@/ui/sketchRedraws.data').then(({ REDRAWS }) => {
    for (const [first, rest] of REDRAWS) whole.set(first, [...first, ...rest]);
    waiting.forEach((draw) => draw());
  }).catch((error) => { asked = false; console.warn('The redraws did not arrive:', error); });
}

const subscribe = (draw: () => void) => { waiting.add(draw); return () => { waiting.delete(draw); }; };

/** `frames` with the redraws that have arrived for it. */
export const useRedraws = (frames: readonly Layers[]): readonly Layers[] =>
  useSyncExternalStore(subscribe, () => whole.get(frames) ?? frames);
