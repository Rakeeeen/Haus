/**
 * Times the screen's frames for `ms`, then stops: the one place a frame loop runs only to watch. A page that is hidden in
 * the meantime draws no frames, so that sample is thrown away (`done` is not called). Returns how to call it off.
 */
export function sampleFrames(ms: number, done: (gaps: number[]) => void): () => void {
  const gaps: number[] = [];
  let first = 0;
  let last = 0;
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', stop);
  };
  const tick = (time: number) => {
    if (last) gaps.push(time - last);
    first ||= time;
    last = time;
    if (time - first < ms) { frame = requestAnimationFrame(tick); return; }
    stop();
    done(gaps);
  };
  if (document.hidden) return stop;
  document.addEventListener('visibilitychange', stop);
  frame = requestAnimationFrame(tick);
  return stop;
}
