import { useEffect, type RefObject } from 'react';
import { zoneOffsetMs } from '@/lib/zoneOffset';
import { useLight } from '@/lib/performanceMode';
import { handEasing } from '@/ui/handEasing';

/** How far the minute and hour hands move before they are drawn again. */
const HAND_STEP_DEG = 0.25;
/** How far the second hand may fall from the wall clock (the computer slept, say) before it is set again. */
const DRIFT_MS = 80;
const CHECK_MS = 1000;

const turn = (el: HTMLElement | null, turns: number) => el?.style.setProperty('transform', `rotate(${turns * 360}deg)`);

/**
 * Turns a wall clock's three hands to the time in `timeZone`. The second hand is one endless turn handed to the browser's
 * compositor, so it moves on every frame the screen shows and costs the page nothing; it is only checked once a second
 * against the clock. The minute and hour hands move a tenth of a degree a second or less, and are set again only once they
 * have moved a quarter of one. On a device running light the second hand beats eight times a second (ui/handEasing). The zone's offset is re-read every half minute, so a DST change is picked up.
 */
export function useClockHands(timeZone: string, hourRef: RefObject<HTMLElement | null>, minuteRef: RefObject<HTMLElement | null>, secondRef: RefObject<HTMLElement | null>): void {
  const light = useLight();
  useEffect(() => {
    const sweep = secondRef.current?.animate?.([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 60_000, iterations: Infinity, easing: handEasing(60_000, light) });
    let offset = zoneOffsetMs(timeZone, Date.now());
    let offsetAt = Date.now();
    let shownMinute = -1;
    let shownHour = -1;
    const set = () => {
      const now = Date.now();
      if (now - offsetAt > 30_000) { offset = zoneOffsetMs(timeZone, now); offsetAt = now; }
      const t = now + offset;
      const second = t % 60_000;
      if (sweep && Math.abs((Number(sweep.currentTime ?? 0) % 60_000) - second) > DRIFT_MS) sweep.currentTime = second;
      const minute = (t % 3_600_000) / 3_600_000;
      const hour = (t % 43_200_000) / 43_200_000;
      if (Math.abs(minute - shownMinute) * 360 >= HAND_STEP_DEG) { shownMinute = minute; turn(minuteRef.current, minute); }
      if (Math.abs(hour - shownHour) * 360 >= HAND_STEP_DEG) { shownHour = hour; turn(hourRef.current, hour); }
    };
    set();
    const timer = setInterval(set, CHECK_MS);
    document.addEventListener('visibilitychange', set);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', set);
      sweep?.cancel();
    };
  }, [timeZone, hourRef, minuteRef, secondRef, light]);
}
