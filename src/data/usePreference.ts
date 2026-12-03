import { useCallback, useEffect, useMemo } from 'react';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { choosePreference, hasPreference, shouldCarryOver, withPreference, type Preferences } from '@/domain/preferences';

/** The one record that holds every remembered choice of the signed-in person (`dashboard/preferences`, or a guest's own). */
const KEY = 'preferences';

/** What this browser kept under `key` before choices moved to the account (undefined: nothing, or unreadable). */
function readDeviceValue(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    // An old view was stored as a bare word, not JSON.
    try { return window.localStorage.getItem(key) ?? undefined; } catch { return undefined; }
  }
}

/**
 * A remembered choice of the screen (a filter, a view), kept with the account (`domain/preferences.ts`), so it is the same
 * on every device. `valid` says whether a stored value is still one the screen understands; if not, `initial` is shown.
 * All of them share one Firestore listener; a change is one write.
 */
export function usePreference<T>(key: string, initial: T, valid: (value: unknown) => value is T): [T, (value: T) => void] {
  const [preferences, setPreferences, ready] = useFirebaseSync<Preferences>(KEY, {});
  const deviceValue = useMemo(() => readDeviceValue(key), [key]);
  const value = choosePreference(preferences, key, deviceValue, valid, initial);
  const known = hasPreference(preferences, key);

  // Once the server has answered: a choice this device kept by itself goes to the account (unless the account already has
  // one), and then the device's copy is dropped.
  useEffect(() => {
    if (!ready) return;
    if (known) {
      try { window.localStorage.removeItem(key); } catch { /* fine */ }
    } else if (shouldCarryOver(preferences, key, deviceValue, valid)) {
      setPreferences((prev) => (hasPreference(prev, key) ? prev : withPreference(prev, key, deviceValue)));
    }
    // `valid` is a new function each render in most screens; what it accepts doesn't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, known, key, deviceValue, setPreferences]);

  const set = useCallback((next: T) => { setPreferences((prev) => withPreference(prev, key, next)); }, [key, setPreferences]);
  return [value, set];
}
