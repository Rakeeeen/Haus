/** A trackpad's momentum arrives every frame or so: a pause this long means the fingers left and came back. */
const PAUSE_MS = 100;

/**
 * Told a wheel push (its travel down and the event's own time), watches the steps that follow: each is either what is left of
 * that flick (false) or him pushing again (true). Momentum only slows down once it has peaked, so a speed that picks up
 * again is a new push; so are a pause and a turn back. Speed, not travel: a busy browser folds two steps into one of twice
 * the size and twice the wait.
 */
export function watchFlick(at: number): (travel: number, when: number) => boolean {
  let last = at;
  let peak = 0;
  let slowest = Infinity;
  const speeds: number[] = [];
  return (travel, when) => {
    const wait = when - last;
    last = when;
    if (travel < 0 || wait > PAUSE_MS) return true;
    speeds.push(travel / Math.max(8, wait));
    if (speeds.length > 3) speeds.shift();
    if (speeds.length < 3) return false;
    const speed = [...speeds].sort((a, b) => a - b)[1]; // the middle one: a single odd step says nothing
    peak = Math.max(peak, speed);
    if (speed < peak * 0.6) slowest = Math.min(slowest, speed);
    return speed > slowest * 1.6 + 0.3;
  };
}
