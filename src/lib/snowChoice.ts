import { useSyncExternalStore } from 'react';

const KEY = 'haus_snow';
/** December to the end of February: outside it there is no snow and nothing about snow on screen. */
const WINTER_MONTHS = [11, 0, 1];
const listeners = new Set<() => void>();

export const snowSeason = (now: Date = new Date()): boolean => WINTER_MONTHS.includes(now.getMonth());

/** Whether it is snowing on this device: all winter, until someone turns it off. */
export function snowOn(now: Date = new Date()): boolean {
  if (!snowSeason(now)) return false;
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function setSnow(on: boolean): void {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage can be off: the choice just isn't remembered */ }
  listeners.forEach((listener) => listener());
}

/** Turned on or off in another window. */
export function snowChangedElsewhere(): void {
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useSnow = (): boolean => useSyncExternalStore(subscribe, () => snowOn());
