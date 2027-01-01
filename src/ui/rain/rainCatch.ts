import type { Random } from '@/ui/rain/rainPhysics';
import type { Drop } from '@/ui/rain/rainDrops';
import type { Ledge, Scene } from '@/ui/rain/rainScene';
import { splash } from '@/ui/rain/rainSplash';
import { pour } from '@/ui/rain/rainDrips';

/** Only drops this near can land on what is on the page; the rest fall behind it. */
const REACHABLE = 2;
/** A ledge is narrow from front to back: this share of the near drops crossing its top land on it. */
const CAUGHT = 0.7;
/** A card's round corners shed water rather than hold it (px). */
const CORNER = 12;
/** The mouse's arrow, as a round thing rain cannot pass (px). */
const ARROW = 11;

const crosses = (ledge: Ledge, x: number, fromY: number, toY: number): boolean =>
  fromY < ledge.top && toY >= ledge.top && x > ledge.left + CORNER && x < ledge.right - CORNER;

/** Whether the drop, on its way from `fromY`, ended on something; if so it has splashed there. */
export function catchDrop(scene: Scene, drop: Drop, fromY: number, random: Random): boolean {
  if (drop.depth > REACHABLE) return false;
  const { pointer } = scene;
  if (pointer && Math.hypot(drop.x - pointer.x, drop.y - pointer.y) < ARROW && fromY < pointer.y) {
    splash(scene, { x: drop.x, y: pointer.y - ARROW }, drop, random);
    return true;
  }
  const ledge = scene.ledges.find((l) => crosses(l, drop.x, fromY, drop.y));
  if (ledge && random() < CAUGHT) {
    splash(scene, { x: drop.x, y: ledge.top }, drop, random);
    pour(scene, ledge.id, drop.mm);
    return true;
  }
  // The window's foot catches whatever near drop is left.
  if (fromY < scene.height && drop.y >= scene.height) {
    splash(scene, { x: drop.x, y: scene.height - 1 }, drop, random);
    return true;
  }
  return false;
}
