import { useEffect, useMemo, useRef, useState } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePomodoro } from '@/data/usePomodoro';
import { usePrayer } from '@/data/usePrayer';
import { useFridayGate } from '@/data/useFridayGate';
import { isFocusNightLockedFor, isWaterClosedFor } from '@/domain/dayRules';
import { WATER_GOAL } from '@/domain/waterPlant';
import { trayNeedsSending, trayState, type TrayActionId, type TrayState } from '@/domain/desktopTray';
import { desktopCall, onDesktopEvent } from '@/lib/desktopShell';
import { pushUndo, valueStep } from '@/lib/undoStack';
import { tr } from '@/lib/i18n';

/** How often the locks (water after Maghrib, focus after Isha) are looked at again while nothing else changes. */
const CLOCK_MS = 30_000;
const EMPTY: TrayState = { timer: null, items: [] };

/**
 * Hamed's menu bar in the Mac app (`domain/desktopTray.ts`): tells the app what to show, and does what its menu is clicked
 * for, the way Home's cards do it. Renders nothing. Mounted only inside the Mac app (`App.tsx`).
 */
export function DesktopTray() {
  const pomodoro = usePomodoro();
  const [glasses, setGlasses] = useFirebaseSync<number>('hydration_glasses', 0);
  const { times } = usePrayer();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), CLOCK_MS);
    return () => clearInterval(id);
  }, []);
  const { friday, includedToday } = useFridayGate(now);

  const waterClosed = isWaterClosedFor('owner', times, now);
  const focusLocked = isFocusNightLockedFor('owner', times, now) ? 'night' : friday && !includedToday ? 'friday' : null;
  const totalSecs = (pomodoro.mode === 'focus' ? pomodoro.focusDuration : pomodoro.breakDuration) * 60;
  const { running, isOvertime, mode, timeLeft, overtime } = pomodoro;

  const state = useMemo(
    () => trayState({
      water: { glasses: glasses || 0, goal: WATER_GOAL, closed: waterClosed },
      focus: { running, isOvertime, mode, timeLeft, overtime, totalSecs, locked: focusLocked },
    }),
    [glasses, waterClosed, running, isOvertime, mode, timeLeft, overtime, totalSecs, focusLocked],
  );

  // Sent only when the app can't work it out itself (it moves the clock on its own).
  const sent = useRef<TrayState | null>(null);
  useEffect(() => {
    if (!trayNeedsSending(sent.current, state)) return;
    sent.current = state;
    desktopCall('set_tray', { state }).catch((error) => console.warn('Could not update the menu bar:', error));
  }, [state]);
  // Signed out or locked again: the menu goes back to just Open and Quit.
  useEffect(() => () => {
    sent.current = null;
    desktopCall('set_tray', { state: EMPTY }).catch(() => {});
  }, []);

  // The menu's clicks, done with what is true when they arrive.
  const latest = useRef({ state, glasses, pomodoro, setGlasses });
  latest.current = { state, glasses, pomodoro, setGlasses };
  useEffect(() => {
    return onDesktopEvent<TrayActionId>('tray', (action) => {
      const { state: current, glasses: count, pomodoro: timer, setGlasses: setCount } = latest.current;
      // Only what the menu offers right now (a click from an older menu that has since closed does nothing).
      if (!current.items.some((item) => item.id === action && item.enabled)) return;
      if (action === 'water.add') {
        const before = count || 0;
        setCount((g) => (g || 0) + 1);
        pushUndo({ label: tr('A glass of water'), undo: valueStep(setCount, before + 1, before) });
      } else if (action === 'focus.start' || action === 'focus.resume') timer.start();
      else if (action === 'focus.pause') timer.pause();
      else if (action === 'focus.break') timer.startBreak();
      else if (action === 'focus.skipBreak') timer.skipBreak();
    });
  }, []);

  return null;
}
