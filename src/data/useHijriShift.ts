import { useEffect, useSyncExternalStore } from 'react';
import { hijriShiftFor } from '@/domain/month';

const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;
const KEY = 'haus_hijri';
/** Egypt's date is asked again after this long: a new day, or a month announced. */
const FRESH_MS = 60 * 60 * 1000;
/** What was learned stands this long without an answer; after that the month may have turned, so the calculated date does. */
const KEPT_MS = 2 * 24 * FRESH_MS;

interface Learned { at: number; shift: number }

function learned(): Learned | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Learned | null; } catch { return null; }
}

// One answer for every screen that asks: the date on Home and the fasting rules must not disagree.
let shift: number | undefined;
let askedAt = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
function current(): number {
  if (shift === undefined) {
    const last = learned();
    shift = last && Date.now() - last.at < KEPT_MS ? last.shift : 0;
  }
  return shift;
}

function ask(): void {
  if (!WORKER_URL || Date.now() - Math.max(askedAt, learned()?.at ?? 0) < FRESH_MS) return;
  askedAt = Date.now();
  fetch(`${WORKER_URL.replace(/\/+$/, '')}/hijri`)
    .then((response) => (response.ok ? (response.json() as Promise<{ day: number | null }>) : null))
    .then((said) => {
      const found = said?.day ? hijriShiftFor(said.day) : null;
      if (found === null) return;
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), shift: found } satisfies Learned));
      shift = found;
      listeners.forEach((listener) => listener());
    })
    .catch(() => { /* no answer: the last one learned, or the calculated date, stands */ });
}

/**
 * The days (usually 0) Egypt's Hijri date stands from the calculated one, so the date shown, and Ramadan, are what Dar
 * al-Ifta announces. It is asked through the Worker (their service answers no browser) and remembered on the device.
 */
export function useHijriShift(now: Date = new Date()): number {
  const hour = Math.floor(now.getTime() / FRESH_MS);
  useEffect(ask, [hour]);
  return useSyncExternalStore(subscribe, current);
}
