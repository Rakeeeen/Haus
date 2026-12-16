/**
 * The pool's look in numbers, shared by both ways it is drawn (glPool.ts on the graphics card, paintPool.ts + drawPoolLines.ts
 * where there is none), so the two can't drift apart. Lengths are shares of the basin: of its width for REFRACT and MOON_GLOW,
 * of its radius for the rest.
 */

/** How far the floor seems to move for a unit of slope, how steep a slope looks, and how bright light catches it. */
export const REFRACT = 0.05;
export const TILT = 1.4;
export const SHADE = 0.32;
export const GLINT = 0.75;
/** How much of the sky the water gives back, brightest at the top-left edge and gone past the middle. */
export const SKY_SHARE = 0.4;
/** The basin's wall throws a shadow this far in, this dark. */
export const WALL = 0.1, WALL_SHADE = 0.5;
/** The glow the moon lays on the water around it, and how bright it is at the middle. */
export const MOON_GLOW = 0.3, MOON_GLOW_SHARE = 0.32;

/** Light comes from the top left, a little in front; HALF is halfway between it and the eye (for the glint). */
export const LIGHT = normalise(-0.42, -0.56, 0.71);
export const HALF = normalise(LIGHT[0], LIGHT[1], LIGHT[2] + 1);

/** A hand's tremor on each line: how far it strays, in two slow waves set by the line's own seed. */
export const TREMOR = [0.007, 0.004] as const;
export const tremor = (seed: number) => (angle: number) =>
  1 + TREMOR[0] * Math.sin(3 * angle + seed * 2.1) + TREMOR[1] * Math.sin(7 * angle + seed * 5.3);
/** The moon's own tremor seed, and its bite's (turned a little from the disc's, so the two edges don't match). */
export const MOON_SEED = 17;
/** The new moon: its disc, and the disc that bites it, up and to one side. */
export const MOON_R = 0.13;
export const BITE_R = 0.112, BITE_DX = 0.06, BITE_DY = -0.045;
/** How strongly the moon and the rim show. */
export const MOON_SHARE = 0.95, RIM_SHARE = 0.28;

function normalise(x: number, y: number, z: number): [number, number, number] {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}
