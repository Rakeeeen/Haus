import { useEffect, useRef, useState } from 'react';

export type CardId = 'time' | 'water' | 'pomodoro' | 'finance' | 'tasks' | 'health' | 'pages';

/** How long a manually-picked card stays before Home goes back to the system's pick. */
const CARD_REVERT_MS = 30_000;

/**
 * Which card Home has open. The system has a pick — Time by default, Focus while a session runs, day or night — and you can
 * pick another by pressing it; your pick holds for 30 s and then Home goes back to the system's.
 */
export function useCardSelection(opts: { focusRunning: boolean; now: Date }) {
  const { focusRunning, now } = opts;
  // Home opens on the system's card from its first frame: opening on the one left and then turning away from it was a jumble.
  const [activeCardId, setActiveCardId] = useState<CardId>(() => (focusRunning ? 'pomodoro' : 'time'));
  const [lastManualClickTime, setLastManualClickTime] = useState(0);
  const arrived = useRef(false);

  // Time is the default. A running (or overtime) focus session takes over until it ends, then it is back to Time — in the
  // focus night too, now that a session can be started then.
  useEffect(() => {
    const target: CardId = focusRunning ? 'pomodoro' : 'time';
    // Picked by hand lately: left alone. `now` has to be a dependency, or nothing would look again once the 30 s have passed.
    if (arrived.current && now.getTime() - lastManualClickTime < CARD_REVERT_MS) return;
    arrived.current = true;
    if (activeCardId !== target) setActiveCardId(target);
  }, [focusRunning, lastManualClickTime, activeCardId, now]);

  const pickCard = (id: CardId) => {
    setActiveCardId(id);
    setLastManualClickTime(Date.now());
  };

  return { activeCardId, pickCard };
}
