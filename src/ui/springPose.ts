/**
 * The system's one physical motion. Things have weight and push on each other, like Material 3
 * Expressive's button groups, but settle gently, like Apple's springs. Stiffness sits between
 * Material's slow (200) and default (380) spatial springs, at about Apple's 0.4s pacing and 0.28
 * bounce, under the 0.4 where Apple says it starts to feel exaggerated.
 *
 * Nothing zooms. A touched thing stretches only towards what is next to it, so its text stays
 * still and sharp, and what it reaches yields. Only position and size use the spring: colour and
 * opacity never overshoot, so they keep plain easing. The same curve for CSS is --spring in
 * global.css.
 */
export const SPRING = { type: 'spring', stiffness: 240, damping: 22.3, mass: 1 } as const;

/** Long enough for a quick tap to show: Material holds a press until it is 75% of the way there. */
export const MIN_PRESS_MS = 140;
