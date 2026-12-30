import { useEffect, useRef, type RefObject } from 'react';
import { isStill, newScene, refit, stir, tick, type Scene } from '@/ui/snow/snowScene';
import { CELL, paintSnow } from '@/ui/snow/snowPaint';

/** How often the sky is looked at: flakes jump a few times a second each, so this is all the drawing there is. */
const TICK_MS = 50;
/** How often the theme's colour is read again: asking costs a style pass. */
const READ_MS = 1000;

/**
 * The scene on its canvas: it ticks only while there is something to do, and follows the pointer and the window. Returns how
 * to tell it whether it is `snowing` now, and how to take it all down.
 */
// audit-disable-line fn-size — one animation: the loop and what it draws share its state
function runSnow(sky: CanvasRenderingContext2D) {
  let scene: Scene | undefined;
  let snowing = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let last: { x: number; y: number } | null = null;
  const fit = () => {
    const scale = window.devicePixelRatio || 1;
    sky.canvas.width = window.innerWidth * scale;
    sky.canvas.height = window.innerHeight * scale;
    sky.setTransform(scale, 0, 0, scale, 0, 0);
    const field = { cols: Math.ceil(window.innerWidth / CELL), rows: Math.ceil(window.innerHeight / CELL) };
    if (scene) refit(scene, field);
    else scene = newScene(field, Date.now());
  };
  let colour = '';
  let readAt = 0;
  // Where the pointer is and where the snow last felt it: the air moves once a tick, however often the mouse reports.
  let pointer: { x: number; y: number } | null = null;
  const step = () => {
    if (document.hidden || !scene) return;
    if (pointer && last) stir(scene, { ...pointer, dx: pointer.x - last.x, dy: pointer.y - last.y });
    last = pointer;
    tick(scene, Date.now(), snowing);
    if (!colour || Date.now() - readAt > READ_MS) {
      colour = getComputedStyle(sky.canvas).color;
      readAt = Date.now();
    }
    paintSnow(sky, scene, colour);
    if (!snowing && isStill(scene)) { clearInterval(timer); timer = undefined; }
  };
  const onPointer = (e: PointerEvent) => { pointer = { x: e.clientX / CELL, y: e.clientY / CELL }; };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('pointermove', onPointer, { passive: true });
  return {
    set(on: boolean) {
      snowing = on;
      if (!scene) return;
      if (on) scene.ticked = Date.now();
      if (timer === undefined && on) timer = setInterval(step, TICK_MS);
    },
    stop() {
      clearInterval(timer);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', onPointer);
    },
  };
}

/** Runs the snow on its canvas: it starts falling from the top when `on`; when not, it runs out. Nothing for someone who asked for less motion. */
export function useSnowfall(sky: RefObject<HTMLCanvasElement | null>, on: boolean): void {
  const snow = useRef<ReturnType<typeof runSnow> | null>(null);
  useEffect(() => {
    const ctx = sky.current?.getContext('2d');
    if (!ctx || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    snow.current = runSnow(ctx);
    return () => { snow.current?.stop(); snow.current = null; };
  }, [sky]);
  useEffect(() => { snow.current?.set(on); }, [on]);
}
