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

/** How long into a running stretch the Focus page gives itself over to the clock, in seconds. */
const FULL_AFTER = 5 * 60;

/** Focus is running and has been for five minutes: the card takes the page. */
export const takesPage = ({ mode, running, isOvertime, timeLeft, total }: Pick<StageInput, 'mode' | 'running' | 'isOvertime' | 'timeLeft' | 'total'>): boolean =>
  running && (isOvertime || (mode === 'focus' && total - timeLeft >= FULL_AFTER));

/** Nothing under way: the states that give the page back. */
const AT_REST: readonly FocusStageState[] = ['ready', 'break-over', 'night', 'friday'];

/** Whether the card has the page: once taken it is kept, through a pause, the overtime and the break, until all is at rest. */
export const keepsPage = (had: boolean, state: FocusStageState, taken: boolean): boolean => taken || (had && !AT_REST.includes(state));
