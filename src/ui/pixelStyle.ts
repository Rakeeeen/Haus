/**
 * The one look of every square-grid drawing: sharp squares, a tenth of a square between them (as the clocks always had), and
 * the same faint unlit ones.
 */
export const pixelGap = (side: number): number => side / 10;
export const UNLIT_OPACITY = 0.08;

/**
 * Many squares of one tone as a single outline, for one `<path>`. A drawing that never changes square by square is drawn this
 * way, never as an element per square: WebKit can restyle every element inside a moving box on every frame, and
 * Home's eight clocks as fourteen hundred squares took longer than a frame by themselves.
 */
export const squaresPath = (corners: ReadonlyArray<readonly [x: number, y: number]>, size: number): string =>
  corners.map(([x, y]) => `M${x} ${y}h${size}v${size}h${-size}z`).join('');
