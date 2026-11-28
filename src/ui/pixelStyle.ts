/**
 * The one look of every square-grid drawing: sharp squares, a tenth of a square between them (as the clocks always had), and
 * the same faint unlit ones.
 */
export const pixelGap = (side: number): number => side / 10;
export const UNLIT_OPACITY = 0.08;
