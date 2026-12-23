import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isServerCurrent, useFirebaseSync } from '@/data/useFirebaseSync';
import { useCheckpointHeartbeat } from '@/data/useCheckpointHeartbeat';
import { useEndForTask } from '@/data/useEndForTask';
import { useEndPackage } from '@/data/useEndPackage';
import { finishedSession, useFocusRecord } from '@/data/useFocusRecord';
import { useFocusPlan } from '@/data/useFocusPlan';
import { useIshaSave } from '@/data/useIshaSave';
import { useNightPass } from '@/data/useNightPass';
import { packageBreakMinutes, packageOf, type PackageId } from '@/domain/focus/packages';
import {
  advanceTimer, breakTimer, idleTimer, minutesSoFar, minutesWithOvertime, newSessionTimer,
  type FocusCheckpoint, type FocusDayStats, type FocusLogEntry, type FocusNotification, type FocusWeekDay, type TimerState,
} from '@/domain/focus/session';

interface PomodoroContextType {
  timeLeft: number;
  overtime: number;
  isOvertime: boolean;
  running: boolean;
  mode: 'focus' | 'break';
  sessions: number;
  weekStats: FocusWeekDay[];
  logs: FocusLogEntry[];
  history: Record<string, FocusDayStats & { logs?: FocusLogEntry[] }>;
  todayIdx: number;
  focusDuration: number;
  breakDuration: number;
  packageId: PackageId;
  taskId: string | undefined;
  /** The timer on screen is the saved one (the server has answered). */
  hydrated: boolean;
  /** Focus was opened on purpose in the night (Isha to Fajr), so sessions can start; they count on the day that closed. */
  nightOpen: boolean;
  openNight: () => void;
  /** Picks how the next session runs; only while nothing is on the timer. */
  choosePackage: (id: PackageId) => void;
  /** Puts the session (running or about to) on a task, or on none. */
  setTask: (taskId: string | undefined) => void;
  /** The task on the timer was finished: its session ends into the break, and the task comes off. */
  endForTask: () => void;
  /** Starts a session on a task; if one is already on the timer, moves it to that task. */
  startOnTask: (taskId: string) => void;
  setWeekStats: (v: FocusWeekDay[]) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  startBreak: () => void;
  startNewSession: () => void;
  skipBreak: () => void;
  saveProgress: () => void;
}

const PomodoroContext = createContext<PomodoroContextType | null>(null);

/** How often the running timer checks the clock: often, but it counts from timestamps, so a throttled background tab loses nothing. */
const TICK_MS = 200;
/**
 * The Pomodoro timer, shared by the Focus page, the Home card and the floating timer. It counts from timestamps (so a hidden tab
 * can't make it lose time), keeps a checkpoint in Firestore (so a reload, another device can take over), and
 * says through Firestore when a session ends (the notifications read it).
 */
export const PomodoroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { plan, setPlan, pkg, taskId } = useFocusPlan();
  const focusDuration = pkg.focusMinutes;
  const [breakDuration, setBreakMinutes] = useState(5);
  const breakLength = useRef(breakDuration);
  const setBreakDuration = useCallback((minutes: number) => { breakLength.current = minutes; setBreakMinutes(minutes); }, []);
  const [timeLeft, setTimeLeft] = useState(focusDuration * 60);
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [overtime, setOvertime] = useState(0);
  const [isOvertime, setIsOvertime] = useState(false);

  const { sessions, weekStats, setWeekStats, logs, history, record, setNotification } = useFocusRecord();
  const { nightOf, nightOpen, openNight, stampNight, clearNight, nightField, dayIndex: todayIdx } = useNightPass();
  /** Puts all five timer numbers at once. */
  const applyTimer = useCallback((state: TimerState) => {
    if (state.mode === 'break') clearNight();
    if (state.mode === 'break' && state.breakMinutes) setBreakDuration(state.breakMinutes);
    setTimeLeft(state.timeLeft);
    setOvertime(state.overtime);
    setIsOvertime(state.isOvertime);
    setMode(state.mode);
    setRunning(state.running);
  }, [clearNight, setBreakDuration]);

  // ── The checkpoint ───────────────────────────────────────────────────────────────────────────────
  // A snapshot of the in-progress timer, so a reload or crash mid-session doesn't lose everything since the last completed
  // session (once ~5 h of focus was lost because nothing was saved until "take a break"/"save").
  //
  // `writtenBy` tags who wrote it — a random id per tab load, of its own. It is how this tab tells "my own
  // periodic write echoing back through Firestore's listener" from "something else (another device) changed this".
  // Comparing values doesn't work: a remote pause a second after a remote start writes a value this tab could have produced.
  const [checkpoint, setCheckpoint, checkpointReady] = useFirebaseSync<FocusCheckpoint | null>('pomodoro_checkpoint', null);
  const instanceId = useRef<string>(crypto.randomUUID());
  const hydratedFromCheckpoint = useRef(false);
  const [hydrated, setHydrated] = useState(false);
  /** The timer as it is now, readable from timers and listeners without re-creating them on every tick. */
  const liveTimer = useRef<TimerState>({ timeLeft, overtime, isOvertime, running, mode });
  useEffect(() => { liveTimer.current = { timeLeft, overtime, isOvertime, running, mode }; }, [timeLeft, overtime, isOvertime, running, mode]);

  const lastWrite = useRef(0);
  /** The timer and its plan, as the checkpoint holds them. */
  const snapshot = useCallback((state: TimerState): FocusCheckpoint => {
    lastWrite.current = Date.now();
    const length = state.mode === 'break' ? { breakMinutes: state.breakMinutes ?? breakLength.current } : {};
    return { ...state, ...length, ...plan.current, ...nightField(state), writtenBy: instanceId.current, at: lastWrite.current };
  }, [plan, nightField]);
  const writeCheckpoint = useCallback((state: TimerState = liveTimer.current) => {
    setCheckpoint(snapshot(state));
  }, [setCheckpoint, snapshot]);

  // On first mount, adopt whatever checkpoint exists (reload/crash recovery). After that, keep adopting later changes — except
  // this tab's own echoes. Anything external is adopted at once and unconditionally, so a remote Start/Pause/Done takes effect
  // on an already-open tab without a reload.
  //
  // Two things this must get right, both found the hard way:
  // 1. Wait for `checkpointReady`. The value is seeded from localStorage before Firestore confirms anything, and may be stale
  //    (a leftover "running" snapshot from a session that has since ended elsewhere). Worse, once adopted, this tab's own
  //    heartbeat writes a fresh `updatedAt`, so useFirebaseSync's "newest write wins" merge would reject Firestore's real
  //    correction for good, and the stale session would just keep ticking.
  // 2. `null` is a real value (idle), not "nothing yet": it must be applied too, so a genuine external clear (a discard elsewhere)
  //    takes this tab back to idle instead of leaving it as it was.
  useEffect(() => {
    if (!checkpointReady) return;
    const isFirstRun = !hydratedFromCheckpoint.current;
    hydratedFromCheckpoint.current = true;
    // Said together with the timer it adopts, so nothing takes the empty timer of the first moment for the real one.
    setHydrated(true);
    if (!isFirstRun && checkpoint?.writtenBy === instanceId.current) return;
    nightOf.current = checkpoint?.mode === 'focus' ? checkpoint.night : undefined;
    if (!checkpoint) { applyTimer(idleTimer(packageOf(plan.current.packageId).focusMinutes)); return; }
    setPlan(checkpoint);
    // A break written before its length travelled with it is at least as long as what is left of it.
    const own = packageOf(checkpoint.packageId).breakMinutes;
    if (checkpoint.mode === 'break') setBreakDuration(checkpoint.breakMinutes ?? own ?? Math.max(5, Math.ceil(checkpoint.timeLeft / 60)));
    // A running snapshot is carried forward to now: it was taken up to a heartbeat ago.
    applyTimer(advanceTimer(checkpoint, checkpoint.at, Date.now()));
  }, [checkpoint, checkpointReady, applyTimer, plan, setPlan]);

  // ── Saying what happened ──────────────────────────────────────────────────────────────────────────────
  const notifyFocus = useCallback((type: FocusNotification['type'], overtimeSeconds = 0, focusedMinutes?: number) => {
    void setNotification({
      id: crypto.randomUUID(), type, focusMinutes: focusDuration, overtimeSeconds, at: new Date().toISOString(),
      // Firestore refuses `undefined`, so the field is only there when there is a number.
      ...(focusedMinutes === undefined ? {} : { focusedMinutes }),
    });
  }, [focusDuration, setNotification]);

  const finished = useCallback((minutes: number, overtimeSeconds: number) => finishedSession(
    { minutes, focusMinutes: focusDuration, overtimeSeconds, taskId: plan.current.taskId, dayIndex: todayIdx },
  ), [focusDuration, todayIdx, plan]);

  /** Ends a focus session that ran `minutes`: records it and goes into its break. */
  const finishIntoBreak = useCallback((minutes: number, overtimeSeconds: number) => {
    // Back from the background, for a moment this page doesn't know whether another device already finished this session:
    // adding it now could count it twice. (With no network at all there is nothing to wait for.)
    if (navigator.onLine !== false && !isServerCurrent('pomodoro_checkpoint')) return;
    const next = breakTimer(packageBreakMinutes(packageOf(plan.current.packageId), minutes));
    record(finished(minutes, overtimeSeconds));
    applyTimer(next);
    writeCheckpoint(next);
  }, [record, finished, applyTimer, writeCheckpoint, plan]);

  const { endPackage, ending } = useEndPackage({ plan, finished, finishIntoBreak, snapshot, onBreak: applyTimer });

  // ── The countdown ────────────────────────────────────────────────────────────────────────────────
  // Counted from when it started plus how much was left (or how much overtime there was), never by adding up ticks, so
  // background throttling can't make it lose time.
  const startedAt = useRef<number | null>(null);
  const baseTimeLeft = useRef<number>(timeLeft);
  const baseOvertime = useRef<number>(overtime);

  useEffect(() => {
    if (!running) return;
    ending.current = false;
    startedAt.current = Date.now();
    baseTimeLeft.current = timeLeft;
    baseOvertime.current = overtime;

    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - (startedAt.current ?? Date.now())) / 1000);
      if (isOvertime) {
        setOvertime(baseOvertime.current + elapsed);
        return;
      }
      const left = Math.max(0, baseTimeLeft.current - elapsed);
      setTimeLeft(left);
      if (left > 0) return;
      if (mode === 'focus' && packageOf(plan.current.packageId).breakMinutes !== null) {
        endPackage();
      } else if (mode === 'focus') {
        // The "time's up" is said now; the full report waits for "Take a break", to include the overtime.
        setIsOvertime(true);
        // A page just woken may be counting a session another device has already finished: it announces nothing.
        if (isServerCurrent('pomodoro_checkpoint')) notifyFocus('focus_timer_up');
      } else {
        // A break is over. The checkpoint holds only a snapshot, no timestamp, so on reload it would resume counting down the last
        // few seconds it held, in real time, however long ago that was. With `running` now false the writer below stops too and
        // would never persist this — leaving a stale "still on break" checkpoint that replays forever. Clearing it (as reset() does) stops that.
        applyTimer(idleTimer(focusDuration));
        // Nor does it clear what is saved: that may by now be the next session, started elsewhere.
        if (!isServerCurrent('pomodoro_checkpoint')) return;
        setCheckpoint(null);
        notifyFocus('break_complete');
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [running, mode, isOvertime, notifyFocus, focusDuration, setCheckpoint, applyTimer, endPackage, ending, plan]);

  useCheckpointHeartbeat(running, writeCheckpoint, lastWrite);

  // ── What the pages can do ────────────────────────────────────────────────────────────────────────
  // Start and pause write the checkpoint at once instead of waiting for the next heartbeat, so a remote reader
  // (another device) sees a pause made here right away, not "eventually".
  const start = useCallback(() => {
    stampNight();
    setRunning(true);
    writeCheckpoint({ ...liveTimer.current, running: true });
  }, [writeCheckpoint, stampNight]);

  const pause = useCallback(() => {
    setRunning(false);
    writeCheckpoint({ ...liveTimer.current, running: false });
  }, [writeCheckpoint]);

  const goIdle = useCallback(() => {
    clearNight();
    applyTimer(idleTimer(focusDuration));
    setCheckpoint(null);
  }, [focusDuration, applyTimer, setCheckpoint, clearNight]);

  const startNewSession = useCallback(() => {
    stampNight();
    const next = newSessionTimer(focusDuration);
    applyTimer(next);
    writeCheckpoint(next);
  }, [focusDuration, applyTimer, writeCheckpoint, stampNight]);

  const choosePackage = useCallback((id: PackageId) => {
    setPlan({ packageId: id, taskId: plan.current.taskId });
    applyTimer(idleTimer(packageOf(id).focusMinutes));
  }, [setPlan, plan, applyTimer]);

  const setTask = useCallback((next: string | undefined) => {
    setPlan({ packageId: plan.current.packageId, taskId: next });
    // A session already on the timer says so at once, so another device logs it on the right task.
    const state = liveTimer.current;
    const started = state.running || state.isOvertime || state.mode === 'break' || state.timeLeft < packageOf(plan.current.packageId).focusMinutes * 60;
    if (started) writeCheckpoint();
  }, [setPlan, plan, writeCheckpoint]);

  const endForTask = useEndForTask({ plan, liveTimer, setPlan, setTask, finished, finishIntoBreak, snapshot, onBreak: applyTimer });

  const startOnTask = useCallback((next: string) => {
    const state = liveTimer.current;
    const idle = !state.running && !state.isOvertime && state.mode === 'focus' && state.timeLeft === packageOf(plan.current.packageId).focusMinutes * 60;
    setPlan({ packageId: plan.current.packageId, taskId: next });
    if (idle) startNewSession();
    else writeCheckpoint();
  }, [setPlan, plan, startNewSession, writeCheckpoint]);

  /** "Take a break", from overtime: the whole session plus the minutes it ran over. */
  const startBreak = useCallback(() => {
    finishIntoBreak(minutesWithOvertime(focusDuration, overtime), overtime);
  }, [focusDuration, overtime, finishIntoBreak]);

  /** "Done", before the timer ends: what has been focused so far. */
  const saveProgress = useCallback(() => {
    if (mode !== 'focus') return;
    finishIntoBreak(minutesSoFar(focusDuration, timeLeft, overtime), overtime);
  }, [mode, focusDuration, timeLeft, overtime, finishIntoBreak]);

  useIshaSave({ mode, running, isOvertime, focusDuration, todayIdx, liveTimer, applyTimer, plan, night: nightOf });

  // One value object per change, so the pages that read the timer re-render when it changes — not whenever this provider does.
  const value = useMemo<PomodoroContextType>(() => ({
    timeLeft, overtime, isOvertime, running, mode, sessions, weekStats, logs, history, todayIdx,
    focusDuration, breakDuration, packageId: pkg.id, taskId, hydrated, nightOpen, openNight, choosePackage, setTask, endForTask, startOnTask,
    setWeekStats, start, pause, reset: goIdle, startBreak, startNewSession, skipBreak: goIdle, saveProgress,
  }), [
    timeLeft, overtime, isOvertime, running, mode, sessions, weekStats, logs, history, todayIdx, focusDuration, breakDuration,
    pkg.id, taskId, hydrated, nightOpen, openNight, choosePackage, setTask, endForTask, startOnTask, setWeekStats, start, pause, goIdle, startBreak, startNewSession, saveProgress,
  ]);

  return <PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>;
};

/** The timer if a provider is above, else null — for a screen that only offers to start one. */
export const usePomodoroOptional = () => useContext(PomodoroContext);

export const usePomodoro = () => {
  const ctx = useContext(PomodoroContext);
  if (!ctx) throw new Error('usePomodoro must be used within PomodoroProvider');
  return ctx;
};
