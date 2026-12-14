import { useEffect, type MutableRefObject } from 'react';
import { isServerCurrent } from '@/data/useFirebaseSync';
import { CHECKPOINT_HEARTBEAT_MS } from '@/domain/focus/session';

/** A tab that is hidden writes a checkpoint, but not more than once in this long (switching tabs back and forth isn't a write each time). */
const HIDDEN_WRITE_GAP_MS = 5_000;

/**
 * While the timer runs: a checkpoint every minute, and one when the tab is hidden. The checkpoint carries the time it was taken
 * (`at`), so whoever reads it (another tab, the Discord bot) works out what the timer shows now (`advanceTimer`) — the heartbeat
 * is only there to say "this tab is still alive". It used to be every 3 s, about 1200 writes an hour, each one also read by every
 * other open tab: that was most of the day's writes.
 */
export function useCheckpointHeartbeat(running: boolean, writeCheckpoint: () => void, lastWrite: MutableRefObject<number>): void {
  useEffect(() => {
    if (!running) return;
    // Only from what the server holds: a page just woken would otherwise write its old timer over a session another
    // device has since paused or finished.
    const heartbeat = () => { if (isServerCurrent('pomodoro_checkpoint')) writeCheckpoint(); };
    const intervalId = setInterval(heartbeat, CHECKPOINT_HEARTBEAT_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && Date.now() - lastWrite.current > HIDDEN_WRITE_GAP_MS) heartbeat();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [running, writeCheckpoint, lastWrite]);
}
