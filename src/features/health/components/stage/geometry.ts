import type { Organ } from '@/domain/health/body';
import { heartPoint, type Curve } from '@/shared/health/curve';

/** The stage is drawn on this canvas and scaled to its width; everything on it is placed in these units. */
export const STAGE = { width: 1100, height: 620 };
/** Where the heart's own 1000-unit drawing sits on the stage. */
export const HEART = { x: 320, y: 60, size: 460 };

const mouth = (u: number, v: number) => heartPoint(HEART, u, v);

/** Each organ's vessel: from the pulmonary artery, the upper vein, the apex and the lower vein. */
export const VESSELS: Record<Organ, Curve> = {
  food: [mouth(874, 274), [800, 170], [800, 140], [890, 140]],
  sleep: [mouth(295, 96), [430, 20], [320, 140], [210, 140]],
  move: [mouth(600, 900), [620, 590], [770, 450], [890, 450]],
  water: [mouth(314, 914), [440, 590], [320, 450], [210, 450]],
};

export const percentOf = ([x, y]: readonly [number, number]): { left: string; top: string } => ({ left: `${(x / STAGE.width) * 100}%`, top: `${(y / STAGE.height) * 100}%` });
