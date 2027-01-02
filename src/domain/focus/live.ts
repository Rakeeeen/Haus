import { packageOf } from '@/domain/focus/packages';
import { advanceTimer, CHECKPOINT_HEARTBEAT_MS, CHECKPOINT_MAX_ADVANCE_S, type FocusCheckpoint } from '@/domain/focus/session';

/** A timer as someone watching it reads it, in whole minutes. */
export interface LiveFocus {
  mode: 'focus' | 'break';
  running: boolean;
  /** Minutes the session was set for, done of them, and run past them. */
  length: number;
  done: number;
  over: number;
  /** The same to the second, for a clock that is watched: what is left, and what has run past. */
  leftSeconds: number;
  overSeconds: number;
  taskId: string | undefined;
  /** Set when a running timer stopped being confirmed: its tab is gone, and this is when it was last there (ms). */
  lastSeen?: number;
}

/** A running timer writes every heartbeat; silent for this long, it is not being watched over any more. */
const SILENT_MS = CHECKPOINT_HEARTBEAT_MS + CHECKPOINT_MAX_ADVANCE_S * 1000;
/** A timer left longer than this says nothing about now. */
const STALE_MS = 12 * 3_600_000;

/** What `checkpoint` (a person's own, as their device wrote it) shows at `now`; null when there is no session on it. */
export function liveFocus(checkpoint: FocusCheckpoint | null | undefined, now: number = Date.now()): LiveFocus | null {
  if (!checkpoint) return null;
  const { at, mode } = checkpoint;
  if (typeof at === 'number' && now - at > STALE_MS) return null;
  const pkg = packageOf(checkpoint.packageId);
  const state = advanceTimer(checkpoint, at, now);
  const length = mode === 'break' ? checkpoint.breakMinutes ?? pkg.breakMinutes ?? 5 : pkg.focusMinutes;
  const untouched = !state.running && !state.isOvertime && mode === 'focus' && state.timeLeft >= length * 60;
  if (untouched) return null;
  const silent = state.running && typeof at === 'number' && now - at > SILENT_MS;
  return {
    mode, length, taskId: checkpoint.taskId,
    running: state.running && !silent,
    done: Math.max(0, Math.min(length, Math.floor((length * 60 - state.timeLeft) / 60))),
    over: state.isOvertime ? Math.floor(state.overtime / 60) : 0,
    leftSeconds: Math.max(0, state.timeLeft),
    overSeconds: state.isOvertime ? state.overtime : 0,
    ...(silent ? { lastSeen: at } : {}),
  };
}
