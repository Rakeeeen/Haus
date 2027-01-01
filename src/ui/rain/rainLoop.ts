import { isDry, newScene, setLedges, stepScene, type Scene } from '@/ui/rain/rainScene';
import { newPainter, type Ink, type View } from '@/ui/rain/rainPaint';
import type { ToRain } from '@/ui/rain/rainMessages';
import type { DayParts } from '@/ui/rain/rainWeather';

/** A frame later than this is taken as this long: after a stall the rain goes on, it does not leap. */
const LONGEST_STEP = 0.05;

type Schedule = (frame: (now: number) => void) => number;

/**
 * The rain's run, inside its worker: takes what the page says and draws a frame whenever the screen asks for one, only
 * while there is something to see and someone to see it.
 */
// audit-disable-line fn-size — one animation: what the page said and the loop that uses it are one state
export function rainLoop(next: Schedule): (message: ToRain) => void {
  let paint: ReturnType<typeof newPainter> | undefined;
  let canvas: OffscreenCanvas | undefined;
  let scene: Scene | undefined;
  let view: View = { width: 0, height: 0, scale: 1 };
  let raining = false;
  let seen = true;
  let ink: Ink = [0.5, 0.5, 0.5, 0.5];
  // The day may be told before the canvas has a size, so it is kept until there is a scene.
  let day: DayParts | undefined;
  let running = false;
  let last = 0;
  const frame = (now: number) => {
    const seconds = Math.min(LONGEST_STEP, (now - last) / 1000);
    last = now;
    if (!scene || !paint || !seen) { running = false; return; }
    if (day) scene.day = day;
    stepScene(scene, { seconds, now: new Date() }, raining);
    paint(scene, ink, view);
    running = raining || !isDry(scene);
    if (running) next(frame);
  };
  const wake = () => {
    if (running || !seen || !scene || (!raining && isDry(scene))) return;
    running = true;
    next((now) => { last = now; frame(now); });
  };
  const fit = (to: View) => {
    view = to;
    if (!canvas) return;
    canvas.width = Math.round(to.width * to.scale);
    canvas.height = Math.round(to.height * to.scale);
    if (!scene) scene = newScene(to.width, to.height);
    else Object.assign(scene, { width: to.width, height: to.height });
  };
  const begin = (on: OffscreenCanvas) => {
    canvas = on;
    const gl = on.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    paint = newPainter(gl);
    on.addEventListener('webglcontextlost', (e) => { e.preventDefault(); paint = undefined; });
    on.addEventListener('webglcontextrestored', () => { paint = newPainter(gl); wake(); });
  };
  return (message) => {
    if (message.kind === 'canvas') begin(message.canvas);
    else if (message.kind === 'view') fit(message.view);
    else if (message.kind === 'raining') raining = message.raining;
    else if (message.kind === 'seen') seen = message.seen;
    else if (message.kind === 'ink') ink = message.ink;
    else if (message.kind === 'day') day = message.day;
    else if (scene && message.kind === 'ledges') setLedges(scene, message.ledges);
    else if (scene && message.kind === 'pointer') scene.pointer = message.pointer;
    wake();
  };
}
