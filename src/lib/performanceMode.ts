import { useSyncExternalStore } from 'react';
import { hardwareOf, isSlow, lightReason, worthTiming, type DeviceFacts, type LightReason, type PerfChoice, type SlowVerdict } from '@/domain/performance';
import { readDeviceFacts } from '@/lib/deviceFacts';
import { sampleFrames } from '@/lib/frameSample';

/**
 * Full or light, on THIS device (never synced: a weak laptop must not slow the Mac). `html[data-light]` is what the styles
 * read, `useLight` / `isLight` what the code does; the rule itself is domain/performance.ts.
 */
const CHOICE_KEY = 'haus_perf';
const VERDICT_KEY = 'haus_perf_slow';
/** When the screen is timed after Haus opens: past the first load, and once more later. Both have to be slow. */
const LOOKS_AT_MS = [5000, 20_000];
const LOOK_FOR_MS = 2000;

const listeners = new Set<() => void>();
let facts: DeviceFacts | null = null;
const device = () => (facts ??= readDeviceFacts());

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* storage can be off: the choice just isn't remembered */ }
}

function perfChoice(): PerfChoice {
  const stored = read(CHOICE_KEY);
  return stored === 'full' || stored === 'light' ? stored : 'auto';
}

function verdict(): SlowVerdict | null {
  try { return JSON.parse(read(VERDICT_KEY) ?? 'null') as SlowVerdict | null; } catch { return null; }
}

const currentReason = (): LightReason => lightReason(perfChoice(), device(), verdict());
export const isLight = (): boolean => currentReason() !== null;
/** Nothing should move for show: asked for by the system (reduced motion), or the device is running light. */
export const stillMotion = (): boolean => isLight() || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function onPerformanceChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function apply(): void {
  document.documentElement.toggleAttribute('data-light', isLight());
  listeners.forEach((listener) => listener());
}

export function setPerfChoice(choice: PerfChoice): void {
  write(CHOICE_KEY, choice);
  apply();
}

/** Before the first paint (app/main). */
export const applyPerformance = apply;

/** Times a device nothing else decides about; two slow looks and it runs light. Returns how to stop. */
export function watchPerformance(): () => void {
  if (!worthTiming(perfChoice(), device(), verdict())) return () => {};
  let slowLooks = 0;
  let stopSample = () => {};
  const timers = LOOKS_AT_MS.map((at) => window.setTimeout(() => {
    stopSample = sampleFrames(LOOK_FOR_MS, (gaps) => {
      if (!isSlow(gaps) || ++slowLooks < LOOKS_AT_MS.length) return;
      write(VERDICT_KEY, JSON.stringify({ hardware: hardwareOf(device()), at: Date.now() } satisfies SlowVerdict));
      apply();
    });
  }, at));
  return () => { timers.forEach((timer) => window.clearTimeout(timer)); stopSample(); };
}

export const useLight = (): boolean => useSyncExternalStore(onPerformanceChange, isLight);
export const useLightReason = (): LightReason => useSyncExternalStore(onPerformanceChange, currentReason);
export const usePerfChoice = (): PerfChoice => useSyncExternalStore(onPerformanceChange, perfChoice);
