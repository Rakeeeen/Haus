import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { createSurface, push, stepSurface } from '@/domain/waterSurface';
import { bowlLevel, waterPath } from '@/shared/water/bowlWater';
import type { SketchIcon } from '@/ui/sketchIcons.data';

const COLUMNS = 56;
const FRAME_MS = 1000 / 60;
/** A glass poured in from one side, and a finger or cursor drawn across the water. */
const POUR = 0.036;
const STIR = 0.006;

const stillMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs the water of a bowl: the level climbs as the share of the goal grows, a pour sends a wave across, and the cursor
 * stirs it. `draw` is given the two sheets' outlines. Nothing runs while the water is still or the tab hidden; with
 * reduced motion it just stands at its level.
 */
export function useWaterWave(water: NonNullable<SketchIcon['water']>, share: number, draw: (front: string, back: string) => void) {
  const surface = useRef(createSurface(COLUMNS, bowlLevel(water, share)));
  const wanted = useRef(share);
  const drawn = useRef(draw);
  drawn.current = draw;
  const wake = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const still = stillMotion();
    let frame = 0, last = 0, spare = 0;
    const paint = () => {
      const { level, height } = surface.current;
      drawn.current(waterPath(water, level, height), waterPath(water, level, height, 2));
    };
    const tick = (time: number) => {
      spare += Math.min(50, last ? time - last : FRAME_MS);
      last = time;
      let moving = true;
      for (; spare >= FRAME_MS; spare -= FRAME_MS) moving = stepSurface(surface.current, bowlLevel(water, wanted.current));
      paint();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    wake.current = () => {
      if (still) { surface.current.level = bowlLevel(water, wanted.current); paint(); return; }
      if (!frame && !document.hidden) { last = 0; frame = requestAnimationFrame(tick); }
    };
    // The first look: the water is a little short of its place, and settles into it.
    if (!still) { surface.current.level = bowlLevel(water, wanted.current) + 0.12; push(surface.current, 0.8, POUR / 2, 0.3); }
    paint();
    wake.current();
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [water]);

  useEffect(() => {
    const added = share - wanted.current;
    wanted.current = share;
    if (added !== 0) push(surface.current, added > 0 ? 0.68 : 0.5, added > 0 ? POUR : -POUR / 2, 0.09);
    wake.current();
  }, [share]);

  /** The cursor crossing the water at `at` (0 left, 1 right of the drawing). */
  return useCallback((at: number) => {
    if (wanted.current <= 0 || stillMotion()) return;
    push(surface.current, (at * 1000 + 200) / 1400, STIR, 0.04);
    wake.current();
  }, []);
}
