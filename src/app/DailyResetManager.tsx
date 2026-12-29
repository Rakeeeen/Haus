import React, { useEffect, useRef } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { updateValuesTogether } from '@/data/valuesTransaction';
import { isDayClosed } from '@/domain/dayCloseOut';
import { closesDue } from '@/domain/dayCloses';
import { waterMarkerKey, type DayRole } from '@/domain/dayRules';

/** How often it checks whether a close-out is due. */
const CHECK_EVERY_MS = 2 * 60 * 1000;

/**
 * Rolls the day over from this device: water at Maghrib, focus at Isha, the focus night at Fajr (a guest's day at
 * midnight). The Worker does the same on the minute (domain/dayCloses is both's); this covers it when it is unreachable.
 */
export const DailyResetManager: React.FC<{ role?: DayRole }> = ({ role = currentDayRole() }) => {
  // The closes under way, so a second check doesn't start the same one beside the first.
  const running = useRef(new Set<string>());

  const { times: prayerTimes, loading: prayerLoading } = usePrayer();

  // A guest's markers are their own keys: the old ones said "closed at Maghrib/Isha", this one says "closed at midnight", and
  // reading one as the other closed a day that was still being lived (a guest's four hours of focus went to zero at noon).
  const guest = role === 'guest';
  const waterMarker = waterMarkerKey(role);
  const focusMarker = guest ? 'system_guest_focus_closed' : 'system_last_pomo_reset_date';
  const nightMarker = guest ? 'system_guest_focus_night_closed' : 'system_focus_night_closed';
  const [waterClosed, , waterReady] = useFirebaseSync<string>(waterMarker, '');
  const [focusClosed, , focusReady] = useFirebaseSync<string>(focusMarker, '');
  const [nightClosed, , nightReady] = useFirebaseSync<string>(nightMarker, '');

  useEffect(() => {
    // The markers must be the server's, and the day's prayer times loaded: an old copy of either closes the wrong day.
    if (!waterReady || !focusReady || !nightReady || prayerLoading) return;
    const closed: Record<string, string> = { [waterMarker]: waterClosed, [focusMarker]: focusClosed, [nightMarker]: nightClosed };

    const runChecks = () => {
      for (const close of closesDue(role, prayerTimes, new Date())) {
        const id = `${close.marker} ${close.day}`;
        if (isDayClosed(closed[close.marker], close.day) || running.current.has(id)) continue;
        running.current.add(id);
        updateValuesTogether(close.keys, close.compute)
          .catch((error) => console.warn('Could not close the day, trying again later:', error))
          .finally(() => running.current.delete(id));
      }
    };

    const interval = setInterval(runChecks, CHECK_EVERY_MS);
    runChecks();
    return () => clearInterval(interval);
  }, [waterClosed, focusClosed, nightClosed, waterReady, focusReady, nightReady, waterMarker, focusMarker, nightMarker, prayerTimes, prayerLoading, role]);

  return null;
};
