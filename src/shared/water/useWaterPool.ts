import { useEffect, useRef } from 'react';
import {
  blendRings, blendSurface, createPool, dropInto, moveRings, restingRings, stepPool, stepRings, STILL, waveSpeed, type Pool, type Ring,
} from '@/domain/waterPool';
import { createGlPool } from '@/shared/water/glPool';
import { createCanvasPool } from '@/shared/water/canvasPool';
import { readPoolLook } from '@/shared/water/poolLook';

/** Cells on the surface's side and steps a second, and the most pixels the canvas has on a side (a big pool on a dense screen). */
const CELLS = 112;
const STEPS = 180;
const MOST_PIXELS = 1600;
/** What a wave keeps each step: by day it rings a couple of seconds; at night the water is calmer. */
const DAY_DAMPING = 0.996;
const NIGHT_DAMPING = 0.992;
/** A glass's drop, and the breath of air that now and then crosses the water at night. */
const DROP_DEPTH = 4.2, DROP_WIDTH = 4.5;
const BREATH_DEPTH = 0.5, BREATH_WIDTH = 5;
const BREATH_EVERY_MS = [1800, 4200] as const;
/** A ring's width, in screen pixels. */
const LINE_PX = 1.6;

const stillMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs the water pool on `canvasRef`: a drop for every glass added, rings that make room, and after Maghrib (`night`) still
 * water with the moon on it and a breath of air now and then. Nothing runs while the water is still, the tab is hidden, or
 * motion is reduced; the theme's colours are read again whenever the theme changes.
 */
export function useWaterPool(canvasRef: React.RefObject<HTMLCanvasElement | null>, glasses: number, goal: number, night: boolean) {
  const pool = useRef(createPool(CELLS));
  const rings = useRef<Ring[]>(restingRings(glasses, goal));
  const shown = useRef(glasses);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    // The graphics card draws every pixel at the screen's own sharpness; the processor only where there is none.
    const renderer = canvas && (createGlPool(canvas) ?? createCanvasPool(canvas));
    if (!canvas || !renderer) return;
    const still = stillMotion();
    let look = readPoolLook(canvas, night);
    let line = LINE_PX;
    let frame = 0, last = 0, spare = 0, breath = 0;

    let sized = false;
    // What is drawn: the surface and rings between the step before last and the last one (`blendSurface`), so the water moves
    // the same distance every frame whatever the screen's rate.
    const before = new Float32Array(pool.current.height.length);
    let ringsBefore: number[] = [];
    const shownPool: Pool = { ...pool.current, height: new Float32Array(pool.current.height.length) };
    let blend = 1;
    const remember = () => {
      before.set(pool.current.height);
      ringsBefore = rings.current.map((ring) => ring.radius);
    };
    const paint = () => {
      if (!sized) return;
      if (blend >= 1) return renderer.draw(pool.current, rings.current, look, line);
      blendSurface(shownPool.height, before, pool.current.height, blend);
      renderer.draw(shownPool, blendRings(rings.current, ringsBefore, blend), look, line);
    };
    const resize = () => {
      const side = Math.min(MOST_PIXELS, Math.round(canvas.clientWidth * (window.devicePixelRatio || 1)));
      if (side <= 0) return;
      canvas.width = side;
      canvas.height = side;
      renderer.size(side);
      sized = true;
      line = (LINE_PX * side) / canvas.clientWidth;
      paint();
    };
    const tick = (time: number) => {
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 1 / 60);
      last = time;
      spare += dt;
      const steps = Math.floor(spare * STEPS);
      spare -= steps / STEPS;
      let peak = STILL, moving = false;
      for (let i = 0; i < steps; i++) {
        if (i === steps - 1) remember();
        peak = stepPool(pool.current, night ? NIGHT_DAMPING : DAY_DAMPING);
        moving = stepRings(rings.current, 1 / STEPS) || moving;
      }
      const goingOn = peak >= STILL || moving;
      // The last frame shows the water exactly as it came to rest.
      blend = goingOn ? Math.min(1, spare * STEPS) : 1;
      paint();
      frame = goingOn ? requestAnimationFrame(tick) : 0;
    };
    wake.current = () => {
      if (still) return paint();
      if (!frame && !document.hidden) {
        last = 0;
        spare = 0;
        remember();
        frame = requestAnimationFrame(tick);
      }
    };
    const breathe = () => {
      if (!document.hidden) {
        dropInto(pool.current, 0.25 + Math.random() * 0.5, 0.25 + Math.random() * 0.5, BREATH_DEPTH, BREATH_WIDTH);
        wake.current();
      }
      breath = window.setTimeout(breathe, BREATH_EVERY_MS[0] + Math.random() * (BREATH_EVERY_MS[1] - BREATH_EVERY_MS[0]));
    };

    const observed = new ResizeObserver(resize);
    observed.observe(canvas);
    const themed = new MutationObserver(() => { look = readPoolLook(canvas, night); paint(); });
    themed.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (night && !still) breathe();
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(breath);
      observed.disconnect();
      themed.disconnect();
      renderer.dispose();
      wake.current = () => {};
    };
  }, [canvasRef, night]);

  useEffect(() => {
    if (glasses === shown.current) return;
    const added = glasses - shown.current;
    shown.current = glasses;
    if (stillMotion()) rings.current = restingRings(glasses, goal);
    else {
      for (let i = 0; i < Math.min(added, 3); i++) dropInto(pool.current, 0.5, 0.5, DROP_DEPTH, DROP_WIDTH);
      rings.current = moveRings(rings.current, glasses, goal, waveSpeed(CELLS, STEPS));
    }
    wake.current();
  }, [glasses, goal]);
}
