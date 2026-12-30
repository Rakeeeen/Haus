// @vitest-environment jsdom
import React, { useCallback, useEffect, useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setDataScope } from '@/data/dataScope';
import { pendingSessions } from '@/data/pendingSessions';
import { PomodoroProvider, usePomodoro } from '@/data/usePomodoro';

// Firestore's synced values, replaced by a plain in-memory store: each key is a value any hook can read and write.
const store = new Map<string, unknown>();
const watchers = new Set<() => void>();
// Whether the page's copy is the server's (false: just woken).
const server = vi.hoisted(() => ({ current: true }));
vi.mock('@/data/useFirebaseSync', () => ({
  isServerCurrent: () => server.current,
  useFirebaseSync: <T,>(key: string, initial: T) => {
    const [value, setValue] = useState<T>(() => (store.has(key) ? (store.get(key) as T) : initial));
    // A change made on the server (or by another hook) reaches this one, as Firestore's listener would bring it.
    useEffect(() => {
      const refresh = () => { if (store.has(key)) setValue(store.get(key) as T); };
      watchers.add(refresh);
      return () => { watchers.delete(refresh); };
    }, [key]);
    // One identity across renders, like the real hook's (the provider's heartbeat interval depends on it).
    const set = useCallback((next: T | ((v: T) => T)) => {
      setValue((prev) => {
        const resolved = next instanceof Function ? next(prev) : next;
        store.set(key, resolved);
        return resolved;
      });
    }, [key]);
    return [value, set, true] as const;
  },
}));
// The server-side step, played on the same in-memory store.
vi.mock('@/data/valuesTransaction', () => ({
  updateValuesTogether: (keys: string[], compute: (saved: Record<string, unknown>) => Record<string, unknown> | null) => {
    const changes = compute(Object.fromEntries(keys.map((key) => [key, store.get(key)])));
    Object.entries(changes ?? {}).forEach(([key, value]) => store.set(key, value));
    watchers.forEach((refresh) => refresh());
    return Promise.resolve(!!changes);
  },
}));
vi.mock('@/data/usePrayer', () => ({ usePrayer: () => ({ times: undefined }) }));

const wrapper = ({ children }: { children: React.ReactNode }) => <PomodoroProvider>{children}</PomodoroProvider>;
const setup = () => renderHook(() => usePomodoro(), { wrapper });
// Time passes in one-second steps, each followed by a render — as in a browser. One long jump would run every timer
// callback before React could re-render, so the timer's effects (which restart on each state change) would never get a turn.
const tick = (seconds: number) => { for (let i = 0; i < seconds; i++) act(() => { vi.advanceTimersByTime(1000); }); };
const sent = () => store.get('focus_notification') as { type: string; focusMinutes: number; overtimeSeconds: number } | null;

beforeEach(() => {
  store.clear();
  server.current = true;
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-09T10:00:00')); // a Monday morning, long before Isha
});
afterEach(() => vi.useRealTimers());

describe('the focus timer', () => {
  it('starts idle: a full 25 minutes, focus mode, not running', () => {
    const { result } = setup();
    expect(result.current).toMatchObject({ timeLeft: 1500, running: false, mode: 'focus', isOvertime: false, overtime: 0, sessions: 0 });
  });

  it('counts down in real time once started, and keeps a checkpoint', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(10);
    expect(result.current.running).toBe(true);
    expect(result.current.timeLeft).toBe(1490);
    expect((store.get('pomodoro_checkpoint') as { running: boolean }).running).toBe(true);
  });

  it('writes the checkpoint at the start and then about once a minute, not every few seconds', () => {
    const { result } = setup();
    act(() => result.current.start());
    const first = store.get('pomodoro_checkpoint') as { at: number };
    expect(first.at).toBe(Date.now());
    tick(30);
    expect((store.get('pomodoro_checkpoint') as { at: number }).at).toBe(first.at);
    tick(31);
    expect((store.get('pomodoro_checkpoint') as { at: number }).at).toBeGreaterThan(first.at);
  });

  it('writes no heartbeat and records no session while its copy is not the server\'s', () => {
    const { result } = setup();
    act(() => result.current.start());
    const first = store.get('pomodoro_checkpoint') as { at: number };
    server.current = false;
    tick(125);
    act(() => result.current.saveProgress());
    expect((store.get('pomodoro_checkpoint') as { at: number }).at).toBe(first.at);
    expect(result.current.sessions).toBe(0);
  });

  it('pauses where it is', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(30);
    act(() => result.current.pause());
    tick(30);
    expect(result.current.running).toBe(false);
    expect(result.current.timeLeft).toBe(1470);
  });

  it('runs into overtime at zero, and says the time is up', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(1500);
    expect(result.current.isOvertime).toBe(true);
    expect(sent()).toMatchObject({ type: 'focus_timer_up', focusMinutes: 25 });
    tick(45);
    expect(result.current.overtime).toBe(45);
  });

  it('a break after overtime logs the whole session and starts a break of a fifth of it', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(1500 + 125);
    act(() => result.current.startBreak());
    expect(result.current.sessions).toBe(1);
    expect(result.current.logs[0].duration).toBe(27);
    expect(result.current.weekStats[0]).toMatchObject({ day: 'Mon', sessions: 1, minutes: 27 });
    expect(result.current).toMatchObject({ mode: 'break', running: true, isOvertime: false, overtime: 0, breakDuration: 5, timeLeft: 300 });
    expect(sent()).toMatchObject({ type: 'focus_complete', overtimeSeconds: 125 });
  });

  it('"Done" early saves what has been focused so far and starts a break', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(600);
    act(() => result.current.saveProgress());
    expect(result.current.logs[0].duration).toBe(10);
    expect(result.current.weekStats[0].minutes).toBe(10);
    expect(result.current).toMatchObject({ mode: 'break', running: true, breakDuration: 2, timeLeft: 120 });
    expect(sent()).toMatchObject({ type: 'focus_complete', focusMinutes: 25, focusedMinutes: 10, overtimeSeconds: 0 });
  });

  it('saving does nothing during a break', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(600);
    act(() => result.current.saveProgress());
    act(() => result.current.saveProgress());
    expect(result.current.sessions).toBe(1);
  });

  it('a finished break goes back to a fresh idle session and clears the checkpoint', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(600);
    act(() => result.current.saveProgress());
    tick(121);
    expect(result.current).toMatchObject({ mode: 'focus', running: false, timeLeft: 1500 });
    expect(store.get('pomodoro_checkpoint')).toBeNull();
    expect(sent()).toMatchObject({ type: 'break_complete' });
  });

  it('reset and skip-break both go back to idle', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(100);
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ mode: 'focus', running: false, timeLeft: 1500 });
    act(() => result.current.start());
    tick(600);
    act(() => result.current.saveProgress());
    act(() => result.current.skipBreak());
    expect(result.current).toMatchObject({ mode: 'focus', running: false, timeLeft: 1500, isOvertime: false });
    expect(store.get('pomodoro_checkpoint')).toBeNull();
  });

  it('starts a new session straight from the end of a break', () => {
    const { result } = setup();
    act(() => result.current.startNewSession());
    expect(result.current).toMatchObject({ mode: 'focus', running: true, timeLeft: 1500 });
  });
});

describe('several devices counting one session (SPEC 11.7)', () => {
  /** The ids of every announcement written, in order. */
  const announced = (writes: ReadonlyArray<unknown[]>, type: string) =>
    writes.flatMap(([key, value]) => (key === 'focus_notification' && (value as { type: string }).type === type ? [(value as { id: string }).id] : []));

  it('say the time is up, and the break over, as one event each', async () => {
    const writes = vi.spyOn(store, 'set');
    const mac = setup();
    act(() => mac.result.current.start());
    setup(); // the phone, finding the session under way
    tick(1500);
    expect(announced(writes.mock.calls, 'focus_timer_up').length).toBe(2);
    expect(new Set(announced(writes.mock.calls, 'focus_timer_up')).size).toBe(1);

    await act(async () => { mac.result.current.startBreak(); });
    tick(400);
    expect(announced(writes.mock.calls, 'break_complete').length).toBeGreaterThan(1);
    expect(new Set(announced(writes.mock.calls, 'break_complete')).size).toBe(1);
  });
});

describe('a timer changed elsewhere', () => {
  it('is adopted: another device starting a session starts it here', () => {
    store.set('pomodoro_checkpoint', { timeLeft: 900, overtime: 0, isOvertime: false, running: true, mode: 'focus', writtenBy: 'the-bot' });
    const { result } = setup();
    expect(result.current).toMatchObject({ timeLeft: 900, running: true, mode: 'focus' });
  });

  it('is carried forward by the seconds since it was written', () => {
    store.set('pomodoro_checkpoint', { timeLeft: 900, overtime: 0, isOvertime: false, running: true, mode: 'focus', writtenBy: 'the-bot', at: Date.now() - 40_000 });
    const { result } = setup();
    expect(result.current.timeLeft).toBe(860);
  });

  it('a stored idle (null) checkpoint is idle, not "nothing yet"', () => {
    store.set('pomodoro_checkpoint', null);
    const { result } = setup();
    expect(result.current).toMatchObject({ timeLeft: 1500, running: false });
  });

  it('is not re-applied when it is only this tab\'s own write coming back', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(5);
    const own = store.get('pomodoro_checkpoint') as { writtenBy: string };
    expect(own.writtenBy).toBeTruthy();
    // The same write echoing back must not rewind the timer to the older value it holds.
    const before = result.current.timeLeft;
    tick(2);
    expect(result.current.timeLeft).toBeLessThan(before);
  });
});

describe('a session running when Isha comes (SPEC 6.9)', () => {
  it('runs on, and ends when he ends it: into its break, counted on the day that closed', () => {
    vi.setSystemTime(new Date('2026-11-09T18:50:00')); // fallback Isha is 19:00
    const { result } = setup();
    act(() => result.current.start());
    tick(15 * 60);
    expect(result.current).toMatchObject({ running: true, mode: 'focus', sessions: 0 });
    act(() => result.current.saveProgress());
    expect(result.current).toMatchObject({ mode: 'break', running: true, sessions: 1 });
    expect(result.current.logs[0]).toMatchObject({ duration: 15, day: new Date('2026-11-09T12:00:00').toDateString() });
  });
});

describe('everything closed while the timer ran (SPEC 6.12)', () => {
  const left = (timeLeft: number, at: Date) => store.set('pomodoro_checkpoint', { timeLeft, overtime: 0, isOvertime: false, running: true, mode: 'focus', packageId: 'free', id: 's1', at: at.getTime(), writtenBy: 'another' });

  it('counts the closed time', () => {
    left(600, new Date('2026-11-09T09:30:00'));
    const { result } = setup();
    expect(result.current).toMatchObject({ running: true, isOvertime: true, overtime: 20 * 60 });
  });
  it('long after, asks: a yes records all of it once', async () => {
    left(600, new Date('2026-11-09T06:00:00'));
    const { result } = setup();
    expect(result.current.away).toEqual({ counted: 25 + 230, seen: 15 });
    expect(result.current.running).toBe(false);
    await act(async () => result.current.answerAway(true));
    expect(result.current).toMatchObject({ away: null, sessions: 1, mode: 'focus', running: false });
    expect(result.current.logs[0]).toMatchObject({ id: 's1', duration: 255 });
  });
  it('long after, a no records only what a device saw', async () => {
    left(600, new Date('2026-11-09T06:00:00'));
    const { result } = setup();
    await act(async () => result.current.answerAway(false));
    expect(result.current.logs.map((line) => line.duration)).toEqual([15]);
  });
});

describe('one session, one line (SPEC 6.17)', () => {
  it('a press that another device has already saved adds nothing', async () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(5 * 60);
    const id = (store.get('pomodoro_checkpoint') as { id: string }).id;
    store.set('pomodoro_logs', [{ id, duration: 5, time: 'x' }]);
    store.set('pomodoro_sessions', 1);
    await act(async () => result.current.saveProgress());
    expect(store.get('pomodoro_sessions')).toBe(1);
    expect(store.get('pomodoro_logs')).toHaveLength(1);
  });
});

describe('focus opened on purpose in the night', () => {
  beforeEach(() => { localStorage.clear(); vi.setSystemTime(new Date('2026-11-09T22:00:00')); });

  it('stays closed until it is opened, and is open for the rest of that night only', () => {
    const { result } = setup();
    expect(result.current.nightOpen).toBe(false);
    act(() => result.current.openNight());
    expect(result.current.nightOpen).toBe(true);
    tick(7 * 3600); // past Fajr (the fallback is 04:00)
    expect(result.current.nightOpen).toBe(false);
  });

  it('runs on, unrecorded until it is ended', () => {
    const { result } = setup();
    act(() => result.current.openNight());
    act(() => result.current.start());
    tick(35 * 60);
    expect(result.current).toMatchObject({ running: true, sessions: 0, mode: 'focus' });
    expect(store.get('pomodoro_checkpoint')).toMatchObject({ running: true });
  });

  it('counts live on the closed day\'s slot, so it shows all night, even after midnight', () => {
    vi.setSystemTime(new Date('2026-11-10T00:30:00')); // Tuesday's small hours: still Monday's night
    const { result } = setup();
    act(() => result.current.openNight());
    act(() => result.current.start());
    tick(15 * 60);
    act(() => result.current.saveProgress());
    expect(result.current).toMatchObject({ mode: 'break', sessions: 1, todayIdx: 0 });
    expect(result.current.weekStats[0]).toMatchObject({ sessions: 1, minutes: 15 });
  });

  it('is forgotten when the timer is reset, so the next session is an ordinary one', () => {
    const { result } = setup();
    act(() => result.current.openNight());
    act(() => result.current.start());
    act(() => result.current.reset());
    vi.setSystemTime(new Date('2026-11-10T10:00:00')); // morning: a session can start again
    act(() => result.current.start());
    expect(store.get('pomodoro_checkpoint')).toMatchObject({ running: true });
    expect(store.get('pomodoro_checkpoint')).not.toHaveProperty('night');
  });
});

describe('focus packages', () => {
  const settle = () => act(async () => { await Promise.resolve(); });
  const taskTime = () => store.get('focus_task_time') as Record<string, { minutes: number; sessions: number }> | undefined;
  beforeEach(() => localStorage.clear());

  it('logs the session when the focus runs out, starts the break by itself, and ends idle', async () => {
    const { result } = setup();
    act(() => result.current.choosePackage('25-5'));
    act(() => result.current.startOnTask('t1'));
    tick(25 * 60);
    await settle();
    expect(result.current).toMatchObject({ mode: 'break', timeLeft: 300, isOvertime: false, sessions: 1 });
    expect(taskTime()).toEqual({ t1: { minutes: 25, sessions: 1, days: { '2026-11-09': 25 } } });
    tick(300);
    expect(result.current).toMatchObject({ mode: 'focus', running: false, timeLeft: 1500, sessions: 1 });
    expect(store.get('pomodoro_checkpoint')).toBeNull();
  });

  it('counts what was focused when stopped early, with less break', () => {
    const { result } = setup();
    act(() => result.current.choosePackage('45-15'));
    act(() => result.current.setTask('t1'));
    act(() => result.current.start());
    tick(15 * 60);
    act(() => result.current.saveProgress());
    expect(result.current).toMatchObject({ mode: 'break', timeLeft: 300, sessions: 1 });
    expect(taskTime()).toEqual({ t1: { minutes: 15, sessions: 1, days: { '2026-11-09': 15 } } });
  });

  it('does not log it again when another device already has', async () => {
    const { result } = setup();
    act(() => result.current.choosePackage('25-5'));
    act(() => result.current.start());
    tick(25 * 60 - 1);
    // The other device has saved it: the server holds the break (this page has not heard yet).
    store.set('pomodoro_checkpoint', { mode: 'break', running: true, isOvertime: false, overtime: 0, timeLeft: 300 });
    tick(2);
    await settle();
    expect(store.get('pomodoro_sessions')).toBeUndefined();
  });

  it('keeps the free session as it was: overtime, not an automatic break', () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(25 * 60 + 5);
    expect(result.current).toMatchObject({ isOvertime: true, mode: 'focus', sessions: 0 });
  });
});

describe('a session of under a minute (SPEC 6.4)', () => {
  it('is not recorded when ended: the timer just comes to rest', () => {
    const view = setup();
    act(() => view.result.current.start());
    tick(40);
    act(() => view.result.current.saveProgress());
    expect(store.get('pomodoro_sessions') ?? 0).toBe(0);
    expect(store.get('pomodoro_logs') ?? []).toEqual([]);
    expect([view.result.current.mode, view.result.current.running, view.result.current.timeLeft]).toEqual(['focus', false, 25 * 60]);
  });
});

describe('a session finished with no network (SPEC 6.17)', () => {
  const online = (on: boolean) => Object.defineProperty(navigator, 'onLine', { value: on, configurable: true });
  beforeEach(() => { localStorage.clear(); setDataScope({ kind: 'owner' }); });
  afterEach(() => { online(true); setDataScope({ kind: 'none' }); });

  it('shows at once, waits whole on the device, and is saved once when the network is back', async () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(5 * 60);
    online(false);
    act(() => result.current.saveProgress());

    expect(result.current.sessions).toBe(1);
    expect(store.get('pomodoro_sessions')).toBeUndefined();
    expect(pendingSessions()).toHaveLength(1);

    online(true);
    await act(async () => { window.dispatchEvent(new Event('online')); });
    expect(store.get('pomodoro_sessions')).toBe(1);
    expect((store.get('pomodoro_logs') as unknown[])).toHaveLength(1);
    expect(pendingSessions()).toHaveLength(0);
    expect(result.current.sessions).toBe(1);
  });

  it('is not counted again if another device saved it meanwhile', async () => {
    const { result } = setup();
    act(() => result.current.start());
    tick(5 * 60);
    online(false);
    act(() => result.current.saveProgress());
    const [waiting] = pendingSessions();
    store.set('pomodoro_logs', [waiting.entry]);
    store.set('pomodoro_sessions', 1);
    online(true);
    await act(async () => { window.dispatchEvent(new Event('online')); });
    expect(store.get('pomodoro_sessions')).toBe(1);
    expect(pendingSessions()).toHaveLength(0);
  });
});
