/** What the Focus page's card is showing: one of these at a time, and its words and buttons follow from it. */
export type FocusStageState = 'ready' | 'running' | 'paused' | 'overtime' | 'break' | 'break-over' | 'night' | 'friday';

export interface StageInput {
  mode: 'focus' | 'break';
  running: boolean;
  isOvertime: boolean;
  timeLeft: number;
  /** The length of this stretch, in seconds. */
  total: number;
  fridayLocked: boolean;
  nightLocked: boolean;
}

export function focusStage({ mode, running, isOvertime, timeLeft, total, fridayLocked, nightLocked }: StageInput): FocusStageState {
  if (isOvertime) return 'overtime';
  if (mode === 'break') return timeLeft === 0 ? 'break-over' : 'break';
  if (running) return 'running';
  if (timeLeft < total) return 'paused';
  // A lock only closes what hasn't started.
  if (fridayLocked) return 'friday';
  return nightLocked ? 'night' : 'ready';
}

/** How far through the stretch the clock is, 0 to 1. Past the time, all of it. */
export const stageProgress = ({ isOvertime, timeLeft, total }: Pick<StageInput, 'isOvertime' | 'timeLeft' | 'total'>): number =>
  isOvertime ? 1 : total > 0 ? Math.min(1, Math.max(0, (total - timeLeft) / total)) : 0;
