/**
 * Where the focus dial's hand points, in degrees from 12, unwrapped (it only ever grows, so crossing 12 never spins it back).
 * Through the session the hand goes round once, a full turn for the whole session (25 minutes or whatever it is); once the
 * session is over and overtime runs, it counts seconds, a turn a minute, starting again from 12.
 * With no session length known it counts seconds throughout.
 */
export function dialAngle(elapsedSeconds: number, sessionSeconds: number): number {
  const at = Math.max(0, elapsedSeconds);
  if (!(sessionSeconds > 0)) return at * 6;
  if (at <= sessionSeconds) return (at / sessionSeconds) * 360;
  return 360 + (at - sessionSeconds) * 6;
}
