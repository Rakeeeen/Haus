import { storageKey } from '@/data/dataScope';
import { holdStep, type HeldStep } from '@/domain/heldChange';

/**
 * Changes waiting for the server, kept on this device (SPEC 15.2). One list per value, shared by every page of the app,
 * so it is sent once whoever gets the answer first — and still there if the app was closed before anyone did.
 */
const SUFFIX = '_held';
/** Steps this page could not store (no room): they live as long as the page does. */
const unstored = new Map<string, HeldStep[]>();

export function heldSteps(key: string): HeldStep[] {
  const name = storageKey(key) + SUFFIX;
  try {
    const raw = window.localStorage.getItem(name);
    return raw ? (JSON.parse(raw) as HeldStep[]) : unstored.get(name) ?? [];
  } catch {
    return unstored.get(name) ?? [];
  }
}

export function hold(key: string, step: HeldStep): void {
  const name = storageKey(key) + SUFFIX;
  const steps = holdStep(heldSteps(key), step);
  try {
    window.localStorage.setItem(name, JSON.stringify(steps));
    unstored.delete(name);
  } catch {
    window.localStorage.removeItem(name);
    unstored.set(name, steps);
  }
}

export function dropHeld(key: string): void {
  unstored.delete(storageKey(key) + SUFFIX);
  window.localStorage.removeItem(storageKey(key) + SUFFIX);
}

/** The values of the signed-in person that have something waiting. */
export function heldKeys(): string[] {
  const prefix = storageKey('');
  return Object.keys(window.localStorage)
    .filter((name) => name.startsWith(prefix) && name.endsWith(SUFFIX) && (prefix !== '' || !name.startsWith('guest:')))
    .map((name) => name.slice(prefix.length, -SUFFIX.length));
}
