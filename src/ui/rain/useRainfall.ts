import { useEffect, useRef, type RefObject } from 'react';
import { canRain } from '@/lib/rainChoice';
import { feedRain } from '@/ui/rain/rainFeed';
import { watchLedges } from '@/ui/rain/rainLedges';
import type { ToRain } from '@/ui/rain/rainMessages';
import type { DayParts } from '@/ui/rain/rainWeather';

/** A canvas of its own in `host` and the worker that draws on it. A canvas can be handed over only once, so each has its own. */
function startRain(host: HTMLElement) {
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const worker = new Worker(new URL('./rain.worker.ts', import.meta.url), { type: 'module' });
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ kind: 'canvas', canvas: offscreen } satisfies ToRain, [offscreen]);
  const send = (message: ToRain) => worker.postMessage(message);
  const stopFeed = feedRain(host, send);
  return { send, stop: () => { stopFeed(); worker.terminate(); canvas.remove(); } };
}

/** Runs the rain in `host`: it comes in little by little when `on`, and finishes its fall when not. */
export function useRainfall(host: RefObject<HTMLDivElement | null>, on: boolean, day: DayParts): void {
  const rain = useRef<ReturnType<typeof startRain> | null>(null);
  useEffect(() => {
    if (!host.current || !canRain()) return undefined;
    rain.current = startRain(host.current);
    return () => { rain.current?.stop(); rain.current = null; };
  }, [host]);
  useEffect(() => { rain.current?.send({ kind: 'day', day }); }, [day]);
  useEffect(() => {
    const running = rain.current;
    if (!running) return undefined;
    running.send({ kind: 'raining', raining: on });
    if (!on) { running.send({ kind: 'ledges', ledges: [] }); return undefined; }
    return watchLedges((ledges) => running.send({ kind: 'ledges', ledges }));
  }, [on]);
}
