import type { Ring } from '@/domain/waterPool';
import type { PoolLook } from '@/shared/water/paintPool';
import { BITE_DX, BITE_DY, BITE_R, MOON_R, MOON_SEED, MOON_SHARE, REFRACT, RIM_SHARE, tremor } from '@/shared/water/poolOptics';
import { slopeAt } from '@/shared/water/poolSlope';

/** Points around a ring: enough that it stays round at the largest pool. */
const POINTS = 180;
const rgb = ([r, g, b]: readonly number[], alpha = 1) => `rgba(${r},${g},${b},${alpha})`;
const slope: [number, number] = [0, 0];

/**
 * Traces a closed line around the middle at `radius(angle)` (shares of the basin's radius), each point moved by the water over it
 * as the eye sees it through the surface, so the line bends where a wave passes.
 */
function trace(ctx: CanvasRenderingContext2D, side: number, radius: (angle: number) => number, cx = 0, cy = 0): void {
  ctx.beginPath();
  for (let k = 0; k <= POINTS; k++) {
    const angle = (k / POINTS) * Math.PI * 2;
    const r = radius(angle);
    const u = 0.5 + ((cx + r * Math.cos(angle)) / 2);
    const v = 0.5 + ((cy + r * Math.sin(angle)) / 2);
    slopeAt(u, v, slope);
    const x = (u - slope[0] * REFRACT) * side, y = (v - slope[1] * REFRACT) * side;
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}


/**
 * Draws the pool's sharp lines over its water, at the canvas's full size: the rim, the rings on the floor (each with a hand's
 * tremor), and after Maghrib the new moon in the middle. All are seen through the water, so a passing wave bends them.
 */
export function drawPoolLines(ctx: CanvasRenderingContext2D, side: number, rings: readonly Ring[], look: PoolLook, line: number): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = line;
  ctx.strokeStyle = rgb(look.ring, look.ringShare);
  rings.forEach((ring, i) => {
    if (ring.radius <= 0.01) return;
    const shake = tremor(rings.length - i); // the glass's own number, so its line keeps its shape as rings are added
    trace(ctx, side, (angle) => ring.radius * shake(angle));
    ctx.stroke();
  });
  if (look.moon) {
    // The bite is cut by drawing the moon only outside it, so the water shows through where it was.
    ctx.save();
    const moon = tremor(MOON_SEED);
    trace(ctx, side, (angle) => BITE_R * moon(angle + 1), BITE_DX, BITE_DY);
    ctx.rect(0, 0, side, side);
    ctx.clip('evenodd');
    trace(ctx, side, (angle) => MOON_R * moon(angle));
    ctx.fillStyle = rgb(look.moon, MOON_SHARE);
    ctx.fill();
    ctx.restore();
  }
  ctx.lineWidth = line * 0.8;
  ctx.strokeStyle = rgb(look.ring, RIM_SHARE);
  ctx.beginPath();
  ctx.arc(side / 2, side / 2, side / 2 - line, 0, Math.PI * 2);
  ctx.stroke();
}
