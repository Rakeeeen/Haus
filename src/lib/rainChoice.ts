import { useState, useSyncExternalStore } from 'react';
import { isLight, onPerformanceChange } from '@/lib/performanceMode';

const KEY = 'haus_rain';
const listeners = new Set<() => void>();

/**
 * Whether it rains on this device: what was last chosen with the cloud; with nothing chosen, yes where Haus runs in full
 * and no where it runs light (a weak device is not given it, and may take it).
 */
export function rainOn(): boolean {
  let chosen: string | null = null;
  try { chosen = localStorage.getItem(KEY); } catch { /* storage can be off: nothing was chosen */ }
  return chosen ? chosen === 'on' : !isLight();
}

/** Whether rain can fall here at all: not for someone who asked for less motion, nor where it can't be drawn off the page's thread. */
export const canRain = (): boolean => typeof Worker !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype
  && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function setRain(on: boolean): void {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage can be off: the choice just isn't remembered */ }
  listeners.forEach((listener) => listener());
}

/** Turned on or off in another window. */
export function rainChangedElsewhere(): void {
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // With nothing chosen the answer is the device's: full or light.
  const stop = onPerformanceChange(listener);
  return () => { listeners.delete(listener); stop(); };
};

export const useRain = (): boolean => useSyncExternalStore(subscribe, rainOn);

/**
 * True from the first time it rains: until then none of the rain's code is fetched, and from then on it stays, so turning
 * it off lets what is in the air finish its fall.
 */
export function useHasRained(raining: boolean): boolean {
  const [has, setHas] = useState(raining);
  if (raining && !has) setHas(true);
  return has || raining;
}
