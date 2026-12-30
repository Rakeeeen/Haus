/** The least a drawn line may be, in px, on a screen without Retina. */
const LEAST_PX = 1.7;

/**
 * How much a drawing's ink needs thickening on such a screen to stay that wide at `size`, in its 1000-unit canvas; `ink` is
 * the width it is drawn with. global.css applies it there only (`.sketch-ink`). Nothing for a size given in CSS words.
 */
export const inkHint = (size: number | string, ink: number): number => (typeof size === 'number' ? Math.max(0, Math.round((LEAST_PX * 1000) / size - ink)) : 0);
