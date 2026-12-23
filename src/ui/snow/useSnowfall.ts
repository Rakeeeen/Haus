import { useEffect, useRef, type RefObject } from 'react';
import { isStill, newScene, refit, stir, thicken, tick, type Scene } from '@/ui/snow/snowScene';
import { CELL, paint } from '@/ui/snow/snowPaint';

/** How often the sky is looked at: flakes jump a few times a second each, so this is all the drawing there is. */
const TICK_MS = 50;
/** How often its colour is read again (the theme may have changed): asking costs a style pass. */
const COLOUR_MS = 1000;
/** How long the ground takes to fade out or back (ms) when the page it belongs to is left. */
const FADE_MS = 1200;

/**
 * The scene on a canvas: it ticks only while there is something to do, follows the pointer and the window, and counts the
 * time it was off the screen. Returns how to tell it whether it is `snowing` now, and how to take it all down.
 */
function runSnow(el: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  let scene: Scene | undefined;
  let snowing = false;
  let ground = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let hiddenAt: number | null = null;
  let last: { x: number; y: number } | null = null;
  const fit = () => {
    const scale = window.devicePixelRatio || 1;
    el.width = window.innerWidth * scale;
    el.height = window.innerHeight * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const field = { cols: Math.ceil(window.innerWidth / CELL), rows: Math.ceil(window.innerHeight / CELL) };
    if (scene) refit(scene, field);
    else scene = newScene(field, Date.now());
  };
  let colour = '';
  let readAt = 0;
  const draw = () => {
    if (!scene) return;
    if (!colour || Date.now() - readAt > COLOUR_MS) { colour = getComputedStyle(el).color; readAt = Date.now(); }
    paint(ctx, scene, colour, window.innerHeight, ground);
  };
  // Where the pointer is and where the snow last felt it: the air moves once a tick, however often the mouse reports.
  let pointer: { x: number; y: number } | null = null;
  const step = () => {
    if (document.hidden || !scene) return;
    if (pointer && last && snowing) stir(scene, { ...pointer, dx: pointer.x - last.x, dy: pointer.y - last.y });
    last = pointer;
    tick(scene, Date.now(), snowing);
    ground = Math.max(0, Math.min(1, ground + (snowing ? TICK_MS : -TICK_MS) / FADE_MS));
    draw();
    if (!snowing && isStill(scene)) { clearInterval(timer); timer = undefined; }
  };
  const onPointer = (e: PointerEvent) => { pointer = { x: e.clientX / CELL, y: e.clientY / CELL }; };
  const onVisibility = () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (scene && hiddenAt !== null && snowing) thicken(scene, Date.now() - hiddenAt);
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  return {
    set(on: boolean) {
      snowing = on;
      if (!scene) return;
      if (on) scene.ticked = Date.now();
      if (timer === undefined && (on || !isStill(scene))) timer = setInterval(step, TICK_MS);
    },
    stop() {
      clearInterval(timer);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

/** Runs the snow on `canvas`: it starts falling from the top when `on`, and runs out when not. Nothing for someone who asked for less motion. */
export function useSnowfall(canvas: RefObject<HTMLCanvasElement | null>, on: boolean): void {
  const snow = useRef<ReturnType<typeof runSnow> | null>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    snow.current = runSnow(el, ctx);
    return () => { snow.current?.stop(); snow.current = null; };
  }, [canvas]);
  useEffect(() => { snow.current?.set(on); }, [on]);
}
