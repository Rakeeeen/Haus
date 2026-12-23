import { AR_CHEERS } from '@/constants/ar/cheers';
import { byLang } from '@/lib/i18n';
import { useEffect, useRef, useState } from 'react';
import { CHEERS, cheerFor, drawCheer, validBag, type CheerBag } from '@/domain/work/cheers';

const KEY = 'haus.cheerBag';

const read = (): CheerBag | null => {
  try { return validBag(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return null; }
};
const write = (bag: CheerBag) => {
  try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* storage can be off; the sentence then simply isn't remembered */ }
};

/**
 * The sentence the Tasks card shows when everything is done. A new one is drawn for each new "all done" (`moment`: the day
 * and the last finish, see `cheerMoment`) — also when the last task was ticked on another page, or the day simply started
 * clear; opening Home again in the same moment shows the same one. `clear` is null until the tasks have loaded (an empty
 * list then isn't "done" yet). The pile is kept on this device, so no sentence repeats until all fifty have been shown.
 */
export function useCheer(clear: boolean | null, moment: string): string {
  const [bag, setBag] = useState<CheerBag>(() => {
    const first = read() ?? drawCheer(null);
    write(first);
    return first;
  });
  const latest = useRef(bag);
  latest.current = bag;

  useEffect(() => {
    if (!clear) return;
    const next = cheerFor(latest.current, moment);
    if (next === latest.current) return;
    latest.current = next;
    write(next);
    setBag(next);
  }, [clear, moment]);

  return byLang(CHEERS, AR_CHEERS)[bag.current];
}
