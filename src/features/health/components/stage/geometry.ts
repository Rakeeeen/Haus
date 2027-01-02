import type { Organ } from '@/domain/health/body';
import { heartPoint, type Curve } from '@/shared/health/curve';

/** The stage is drawn on this canvas and scaled to its width; everything on it is placed in these units. */
export const STAGE = { width: 1100, height: 620 };
/** Where the heart's own 1000-unit drawing sits on the stage. */
export const HEART = { x: 320, y: 60, size: 460 };

const mouth = (u: number, v: number) => heartPoint(HEART, u, v);

/**
 * Each organ's vessel, from the organ into the heart: by the pulmonary artery, the upper vein, the apex and the lower vein.
 * It starts at the organ, so it fills from there and its blood runs toward the heart.
 */
export const VESSELS: Record<Organ, Curve> = {
  food: [[890, 140], [800, 140], [800, 170], mouth(874, 274)],
  sleep: [[210, 140], [320, 140], [430, 20], mouth(295, 96)],
  move: [[890, 450], [770, 450], [620, 590], mouth(600, 900)],
  water: [[210, 450], [320, 450], [440, 590], mouth(314, 914)],
};

export const percentOf = ([x, y]: readonly [number, number]): { left: string; top: string } => ({ left: `${(x / STAGE.width) * 100}%`, top: `${(y / STAGE.height) * 100}%` });
