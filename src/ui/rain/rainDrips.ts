import { gatheringSpeed, type Random } from '@/ui/rain/rainPhysics';
import { toPixels } from '@/ui/rain/rainDrops';
import { splash } from '@/ui/rain/rainSplash';
import type { Ledge, Scene } from '@/ui/rain/rainScene';

/**
 * The water a ledge caught leaving it: a drop hangs at one of its foot's spouts, swells until its weight beats the surface
 * holding it, lets go and gathers speed.
 */
export interface Drip {
  ledge: string;
  /** Which spout, as a share of the ledge's width. */
  at: number;
  x: number;
  y: number;
  /** 0 to 1 while it swells; 1 once it has let go. */
  full: number;
  /** Seconds it takes to swell, and seconds since it let go. */
  swell: number;
  falling: number;
}

/** The size a hanging drop lets go at (mm). */
export const DRIP_MM = 4.5;
/** Water that makes one drip (mm³). Far less lands on screen than on a real card, so it takes less than a drop's worth. */
const DRIP_VOLUME = 60;
/** Where water gathers along a foot, as shares of its width: uneven, as a real edge is. */
const SPOUTS = [0.07, 0.31, 0.64, 0.92];

export function pour(scene: Scene, ledge: string, mm: number): void {
  scene.pools[ledge] = Math.min(DRIP_VOLUME * SPOUTS.length, (scene.pools[ledge] ?? 0) + mm ** 3);
}

const freeSpout = (scene: Scene, ledge: string, random: Random): number | undefined => {
  const taken = new Set(scene.drips.filter((d) => d.ledge === ledge && d.full < 1).map((d) => d.at));
  const free = SPOUTS.filter((at) => !taken.has(at));
  return free[Math.floor(random() * free.length)];
};

function hang(scene: Scene, random: Random): void {
  for (const { id, left, right, bottom } of scene.ledges) {
    if ((scene.pools[id] ?? 0) < DRIP_VOLUME) continue;
    const at = freeSpout(scene, id, random);
    if (at === undefined) continue;
    scene.pools[id] -= DRIP_VOLUME;
    scene.drips.push({ ledge: id, at, x: left + (right - left) * at, y: bottom, full: 0, swell: 0.5 + random() * 1.4, falling: 0 });
  }
}

/** The first thing under a falling drip: a ledge below the one it left, or the window's foot. */
const under = (scene: Scene, drip: Drip, toY: number): number | undefined => {
  const ledge = scene.ledges.find((l: Ledge) => l.id !== drip.ledge && drip.x > l.left && drip.x < l.right && drip.y < l.top && toY >= l.top);
  if (ledge) { pour(scene, ledge.id, DRIP_MM); return ledge.top; }
  return toY >= scene.height ? scene.height - 1 : undefined;
};

export function fallDrips(scene: Scene, seconds: number, raining: boolean, random: Random): void {
  if (raining) hang(scene, random);
  scene.drips = scene.drips.filter((drip) => {
    if (drip.full < 1) { drip.full = Math.min(1, drip.full + seconds / drip.swell); return true; }
    drip.falling += seconds;
    const speed = gatheringSpeed(DRIP_MM, drip.falling);
    const toY = drip.y + toPixels(speed, 1) * seconds;
    const landed = under(scene, drip, toY);
    if (landed !== undefined) { splash(scene, { x: drip.x, y: landed }, { mm: DRIP_MM, depth: 1, vy: speed, vx: 0 }, random); return false; }
    drip.y = toY;
    return true;
  });
}

/** The page changed: a drop still hanging from a foot that moved or went is gone. The water lying on a card stays its own. */
export function keepOnLedges(scene: Scene): void {
  const feet = new Map(scene.ledges.map((l) => [l.id, l]));
  scene.drips = scene.drips.filter((drip) => drip.full >= 1 || Math.abs((feet.get(drip.ledge)?.bottom ?? -1) - drip.y) < 1);
}
