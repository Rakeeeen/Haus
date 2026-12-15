import { tr } from '@/lib/i18n';
/**
 * What the Mac app's menu bar mark shows (`desktop/src-tauri/src/tray.rs` draws it; `app/DesktopTray.tsx` sends this):
 * the Haus logo and a short menu (a glass of water, the focus timer) when no session runs, and the pixel clock with the
 * time left while one does. The app moves the clock itself, from `remaining` and `at`, so it is sent only when something
 * else changes (`trayNeedsSending`), not on every tick.
 */

export type TrayActionId = 'water.add' | 'focus.start' | 'focus.resume' | 'focus.pause' | 'focus.break' | 'focus.skipBreak';

export interface TrayItem {
  id: TrayActionId;
  label: string;
  enabled: boolean;
}

export interface TrayTimer {
  running: boolean;
  mode: 'focus' | 'break';
  /** Seconds left at `at`; below zero, the overtime of a focus session. */
  remaining: number;
  /** The whole session, in seconds. */
  total: number;
  /** When these numbers were true (ms since 1970). */
  at: number;
}

export interface TrayState {
  /** The clock while a session runs (or runs over); null shows the logo. */
  timer: TrayTimer | null;
  items: TrayItem[];
}

export interface TrayInput {
  water: { glasses: number; goal: number; closed: boolean };
  focus: {
    running: boolean;
    isOvertime: boolean;
    mode: 'focus' | 'break';
    timeLeft: number;
    overtime: number;
    totalSecs: number;
    /** Why a new session can't start now, if it can't. */
    locked: 'night' | 'friday' | null;
  };
}

function waterItem({ glasses, goal, closed }: TrayInput['water']): TrayItem {
  if (closed) return { id: 'water.add', label: tr('Water closed until Fajr'), enabled: false };
  if (glasses >= goal) return { id: 'water.add', label: tr('Water done · {n}/{goal}', { n: glasses, goal }), enabled: false };
  return { id: 'water.add', label: tr('Add a glass · {n}/{goal}', { n: glasses, goal }), enabled: true };
}

function focusItem(focus: TrayInput['focus']): TrayItem {
  if (focus.isOvertime) return { id: 'focus.break', label: tr('Take a break'), enabled: true };
  if (focus.running) {
    return focus.mode === 'focus'
      ? { id: 'focus.pause', label: tr('Pause focus'), enabled: true }
      : { id: 'focus.skipBreak', label: tr('Skip break'), enabled: true };
  }
  // Started and set aside (time has gone, some is left): carry on, whatever the hour — as the Home card does.
  if (focus.timeLeft > 0 && focus.timeLeft < focus.totalSecs) {
    return { id: 'focus.resume', label: focus.mode === 'focus' ? tr('Resume focus') : tr('Resume break'), enabled: true };
  }
  if (focus.locked === 'night') return { id: 'focus.start', label: tr('Focus closed until Fajr'), enabled: false };
  if (focus.locked === 'friday') return { id: 'focus.start', label: tr('No focus on Friday'), enabled: false };
  return { id: 'focus.start', label: tr('Start focus'), enabled: true };
}

/** The menu bar's state for this water count and timer. */
export function trayState(input: TrayInput, now: Date = new Date()): TrayState {
  const { focus } = input;
  const active = focus.running || focus.isOvertime;
  return {
    timer: active
      ? {
          running: focus.running,
          mode: focus.mode,
          remaining: focus.isOvertime ? -focus.overtime : focus.timeLeft,
          total: focus.totalSecs,
          at: now.getTime(),
        }
      : null,
    items: [waterItem(input.water), focusItem(focus)],
  };
}

/** How far (seconds) the app's own count may drift from the page's before it is corrected. */
const DRIFT_SECONDS = 1.5;

/** Whether `next` says something the app (last sent `sent`) doesn't already know or can't work out by itself. */
export function trayNeedsSending(sent: TrayState | null, next: TrayState): boolean {
  if (!sent) return true;
  if (JSON.stringify(sent.items) !== JSON.stringify(next.items)) return true;
  const [a, b] = [sent.timer, next.timer];
  if (!a || !b) return a !== b;
  if (a.running !== b.running || a.mode !== b.mode || a.total !== b.total) return true;
  const expected = a.remaining - (a.running ? (b.at - a.at) / 1000 : 0);
  return Math.abs(expected - b.remaining) > DRIFT_SECONDS;
}
