/**
 * The physics of rain, in real units (millimetres, metres, seconds). What turns them into pixels is the scene's business.
 * - Sizes: Marshall-Palmer (1948), N(D) ∝ e^(-ΛD) with Λ = 4.1 R^-0.21 per mm, R the rain rate in mm an hour.
 * - Fall speed: Atlas et al. (1973), 9.65 - 10.3 e^(-0.6 D) m/s, good for drops of 0.5 to 5 mm.
 */
export type Random = () => number;

export const GRAVITY = 9.81;
export const SMALLEST_MM = 0.5;
export const BIGGEST_MM = 5;

export const fallSpeed = (mm: number): number => 9.65 - 10.3 * Math.exp(-0.6 * mm);

/** One drop of those in the air. Past the smallest the exponential has no memory, so it is drawn from there. */
function airDrop(rate: number, random: Random): number {
  const lambda = 4.1 * rate ** -0.21;
  return Math.min(BIGGEST_MM, SMALLEST_MM - Math.log(1 - random()) / lambda);
}

/** The size of a drop that comes by: the fast ones pass more often than their share of the air, so they are kept by speed. */
export function passingDrop(rate: number, random: Random): number {
  for (let tries = 0; tries < 8; tries++) {
    const mm = airDrop(rate, random);
    if (random() * fallSpeed(BIGGEST_MM) <= fallSpeed(mm)) return mm;
  }
  return airDrop(rate, random);
}

/** A drop's sideways speed a moment later: drag brings it to the wind's in about speed / g seconds, so heavy ones lag. */
export function followWind(sideways: number, wind: number, falling: number, seconds: number): number {
  return wind + (sideways - wind) * Math.exp(-seconds / (falling / GRAVITY));
}

/** The speed of a drop that let go `seconds` ago: it gathers speed and levels off at its fall speed. */
export const gatheringSpeed = (mm: number, seconds: number): number => {
  const top = fallSpeed(mm);
  return top * Math.tanh((GRAVITY * seconds) / top);
};
