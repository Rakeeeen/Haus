import { useEffect, useRef, type RefObject } from 'react';
import { cover, isStill, newScene, refit, stir, thicken, tick, type Scene } from '@/ui/snow/snowScene';
import { CELL, dotTile, paintAir, paintGround, type GroundInk } from '@/ui/snow/snowPaint';

/** How often the sky is looked at: flakes jump a few times a second each, so this is all the drawing there is. */
const TICK_MS = 50;
/** How often the page is read again (the theme's colours, where the limit is): asking costs a style or layout pass. */
const READ_MS = 1000;
/** How long the ground takes to fade out or back (ms) when the page it belongs to is left. */
const FADE_MS = 1200;

/** When it first snowed since the app opened: the pile's hours are counted from there, even if the screen is rebuilt (the fingerprint). */
let began: number | null = null;

/** How many cells high the snow may get: half the height of what is marked as its limit. Null where nothing is. */
function readLimit(): number | null {
  const mark = document.querySelector('[data-snow-limit]');
  return mark && Math.round(mark.getBoundingClientRect().height / CELL / 2);
}

/**
 * The scene on its two canvases, the air behind the page and the ground over it: it ticks only while there is something to do, follows the pointer and the window, and counts the
 * time it was off the screen. Returns how to tell it whether it is `snowing` now, and how to take it all down.
 */
function runSnow(air: CanvasRenderingContext2D, floor: CanvasRenderingContext2D) {
  let scene: Scene | undefined;
  let snowing = false;
  let ground = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let hiddenAt: number | null = null;
  let last: { x: number; y: number } | null = null;
  const fit = () => {
    const scale = window.devicePixelRatio || 1;
    for (const ctx of [air, floor]) {
      ctx.canvas.width = window.innerWidth * scale;
      ctx.canvas.height = window.innerHeight * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
    }
    const field = { cols: Math.ceil(window.innerWidth / CELL), rows: Math.ceil(window.innerHeight / CELL) };
    if (scene) refit(scene, field);
    else scene = { ...newScene(field, Date.now()), since: (began ??= Date.now()) };
  };
  let ink: GroundInk | null = null;
  let readAt = 0;
  const readInk = (): GroundInk => {
    const colour = getComputedStyle(air.canvas).color;
    const paper = getComputedStyle(document.body).backgroundColor;
    return ink && ink.colour === colour && ink.paper === paper ? ink : { colour, paper, dots: floor.createPattern(dotTile(colour), 'repeat') };
  };
  const draw = () => {
    if (!scene) return;
    if (!ink || Date.now() - readAt > READ_MS) {
      ink = readInk();
      const limit = readLimit();
      if (limit !== null) cover(scene, limit);
      readAt = Date.now();
    }
    paintAir(air, scene, ink.colour);
    paintGround(floor, scene, ink, window.innerHeight, ground);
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
    if (!snowing && !ground && isStill(scene)) { clearInterval(timer); timer = undefined; }
  };
  const onPointer = (e: PointerEvent) => { pointer = { x: e.clientX / CELL, y: e.clientY / CELL }; };
  const onVisibility = () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (scene && hiddenAt !== null && snowing) thicken(scene, Date.now() - hiddenAt, Date.now());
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
      if (timer === undefined && on) timer = setInterval(step, TICK_MS);
    },
    stop() {
      clearInterval(timer);
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

/** Runs the snow on its canvases: it starts falling from the top when `on`, and runs out when not. Nothing for someone who asked for less motion. */
export function useSnowfall(air: RefObject<HTMLCanvasElement | null>, floor: RefObject<HTMLCanvasElement | null>, on: boolean): void {
  const snow = useRef<ReturnType<typeof runSnow> | null>(null);
  useEffect(() => {
    const back = air.current?.getContext('2d');
    const front = floor.current?.getContext('2d');
    if (!back || !front || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    snow.current = runSnow(back, front);
    return () => { snow.current?.stop(); snow.current = null; };
  }, [air, floor]);
  useEffect(() => { snow.current?.set(on); }, [on]);
}
