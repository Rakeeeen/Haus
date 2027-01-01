import { GRAVITY, type Random } from '@/ui/rain/rainPhysics';
import { toPixels, type Wind } from '@/ui/rain/rainDrops';
import type { Point, Scene } from '@/ui/rain/rainScene';

/** A bead of water thrown up by a landing: on the screen in px, moving in m/s, and gone when `left` runs out or it is back down. */
export interface Bead { x: number; y: number; vx: number; vy: number; mm: number; depth: number; floor: number; left: number }

/** How long a bead is seen (s). */
const SEEN = 0.34;

/**
 * A drop landing: a bigger, faster one throws more beads, further. They leave upwards and to both sides with a share of the
 * speed it came with, then gravity has them.
 */
export function splash(scene: Scene, at: Point, { mm, depth, vy, vx }: { mm: number; depth: number; vy: number; vx: number }, random: Random): void {
  const beads = 2 + Math.floor(mm * random() + random() * 2);
  for (let i = 0; i < beads; i++) {
    const speed = vy * (0.14 + random() * 0.18);
    const angle = (random() - 0.5) * 2.4;
    scene.spray.push({
      x: at.x, y: at.y - 1, floor: at.y, depth, mm: mm * (0.25 + random() * 0.25), left: SEEN * (0.5 + random() * 0.5),
      vx: Math.sin(angle) * speed + vx * 0.3, vy: -Math.cos(angle) * speed,
    });
  }
}

export function fallSpray(scene: Scene, seconds: number, wind: Wind): void {
  let kept = 0;
  for (const bead of scene.spray) {
    bead.left -= seconds;
    bead.vy += GRAVITY * seconds;
    // Beads are light: the wind takes them much sooner than it takes a drop.
    bead.vx += (wind(bead.x) - bead.vx) * Math.min(1, seconds * 4);
    bead.x += toPixels(bead.vx, bead.depth) * seconds;
    bead.y += toPixels(bead.vy, bead.depth) * seconds;
    if (bead.left > 0 && bead.y <= bead.floor) scene.spray[kept++] = bead;
  }
  scene.spray.length = kept;
}
