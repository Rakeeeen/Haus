import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { isCurrent, syncedValue } from '@/data/syncedValue';
import { scopedDoc } from '@/data/dataScope';
import { reportCrash } from '@/data/reportCrash';
import { sameKind, wrongKind } from '@/domain/storedKind';

/**
 * A value that lives in Firestore (the signed-in person's own `dashboard/{key}`) and in localStorage, as `[value, setValue, ready]`.
 *
 * - It starts from localStorage, so the screen paints at once; Firestore's answer replaces it when it arrives.
 * - `ready` means the server has said what is saved now. **Anything the app writes by itself must wait for it.**
 * - `setValue` (also in the `prev => next` form) changes the screen at once. Before `ready` the write is held and applied to
 *   the server's value (`data/syncedValue.ts`), so a device with an old copy can't wipe what another one saved.
 * - Prefer `prev => next` for anything counted or added to. (And `setValue` keeps one identity across renders on purpose.)
 * - A saved value of another kind than `initialValue` is neither shown (the initial one is) nor written over, and is reported.
 * - `enabled: false` (a value this person has no business with) neither listens nor reads: it stays the local copy.
 */
export function useFirebaseSync<T>(key: string, initialValue: T, enabled = true) {
  const initial = useRef(initialValue);
  const shared = syncedValue(key, enabled ? scopedDoc(key) : null);
  const state = useSyncExternalStore(shared.subscribe, shared.getState);

  const setValue = useCallback(async (value: T | ((val: T) => T)) => {
    try {
      await syncedValue(key, scopedDoc(key)).set(value, initial.current);
    } catch (error) {
      console.error('Firestore Sync Error:', error);
    }
  }, [key]);

  const readable = sameKind(state.value, initial.current);
  useEffect(() => {
    if (!readable) reportCrash(new Error(wrongKind(key, state.value, initial.current)), 'Saved value not shown');
  }, [key, readable, state.value]);

  return [state.value === undefined || !readable ? initial.current : (state.value as T), setValue, state.ready] as const;
}

/** Whether `key`'s value is the server's this moment (see `isCurrent`). */
export const isServerCurrent = (key: string): boolean => isCurrent(key, scopedDoc(key));
