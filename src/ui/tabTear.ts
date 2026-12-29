/** How far past its strip a tab is pulled before letting go tears it off: more than a sideways drag ever strays. */
const TEAR_UP_DOWN = 48;
const TEAR_SIDEWAYS = 24;

/** Whether the pointer (in the page's own measure) has left the strip far enough to take the tab with it. */
export function tornOff(x: number, y: number, strip: { top: number; bottom: number }, width: number): boolean {
  return y > strip.bottom + TEAR_UP_DOWN || y < strip.top - TEAR_UP_DOWN || x < -TEAR_SIDEWAYS || x > width + TEAR_SIDEWAYS;
}
