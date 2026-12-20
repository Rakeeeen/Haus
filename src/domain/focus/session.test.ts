import { describe, it, expect } from 'vitest';
import { sessionSavedOnce, addToDay,
  advanceTimer, CHECKPOINT_MAX_ADVANCE_S, breakMinutesFor, breakTimer, closeOutFocusDay, idleTimer, minutesSoFar, minutesWithOvertime, newSessionTimer, recordSession, weekOrSeed,
} from '@/domain/focus/session';

describe('breakMinutesFor — 20% of focus, min 1', () => {
  it('25 minutes → 5', () => expect(breakMinutesFor(25)).toBe(5));
  it('50 minutes → 10', () => expect(breakMinutesFor(50)).toBe(10));
  it('rounds: 35 → 7', () => expect(breakMinutesFor(35)).toBe(7));
  it('never below a minute', () => {
    expect(breakMinutesFor(3)).toBe(1);
    expect(breakMinutesFor(0)).toBe(1);
  });
});

describe('recordSession', () => {
  const week = [{ day: 'Mon', sessions: 1, minutes: 25 }, { day: 'Tue', sessions: 0 }];

  it('adds a session and its minutes to just that day', () => {
    const next = recordSession(week, 1, 40);
    expect(next[1]).toEqual({ day: 'Tue', sessions: 1, minutes: 40 });
    expect(next[0]).toBe(week[0]);
  });

  it('stacks on what the day already has, and never mutates the week', () => {
    expect(recordSession(week, 0, 10)[0]).toMatchObject({ sessions: 2, minutes: 35 });
    expect(week[0]).toEqual({ day: 'Mon', sessions: 1, minutes: 25 });
  });
});

describe('weekOrSeed', () => {
  const seed = [{ day: 'Mon', sessions: 0 }];
  const week = Array.from({ length: 7 }, (_, i) => ({ day: String(i), sessions: 1 }));
  it('keeps a full week', () => expect(weekOrSeed(week, seed)).toBe(week));
  it('falls back to the seed for anything else', () => {
    expect(weekOrSeed(week.slice(0, 3), seed)).toBe(seed);
    expect(weekOrSeed(null, seed)).toBe(seed);
    expect(weekOrSeed('x', seed)).toBe(seed);
  });
});

describe('timer states', () => {
  it('idle is a full focus session, stopped', () => {
    expect(idleTimer(25)).toEqual({ timeLeft: 1500, overtime: 0, isOvertime: false, running: false, mode: 'focus' });
  });
  it('a new session is the same, running', () => {
    expect(newSessionTimer(25)).toEqual({ ...idleTimer(25), running: true });
  });
  it('a break is its own length, running', () => {
    expect(breakTimer(5)).toEqual({ timeLeft: 300, overtime: 0, isOvertime: false, running: true, mode: 'break' });
  });
});

describe('minutes of a session', () => {
  it('with overtime: the whole session plus the whole minutes it ran over', () => {
    expect(minutesWithOvertime(25, 0)).toBe(25);
    expect(minutesWithOvertime(25, 125)).toBe(27);
  });
  it('so far: what has elapsed (plus overtime), at least a minute', () => {
    expect(minutesSoFar(25, 600, 0)).toBe(15);
    expect(minutesSoFar(25, 0, 180)).toBe(28);
    expect(minutesSoFar(25, 1490, 0)).toBe(1);
  });
});

describe('closeOutFocusDay', () => {
  const seed = Array.from({ length: 7 }, (_, i) => ({ day: String(i), sessions: 0 }));
  const week = seed.map((d, i) => (i === 2 ? { ...d, sessions: 3, minutes: 75 } : { ...d, sessions: 1, minutes: 20 }));
  it('archives the day if anything was done, and zeroes just its slot', () => {
    const { archived, nextWeek } = closeOutFocusDay(week, 2, seed);
    expect(archived).toEqual({ sessions: 3, minutes: 75 });
    expect(nextWeek[2]).toEqual({ sessions: 0, minutes: 0 });
    expect(nextWeek[1]).toBe(week[1]);
  });
  it('archives nothing for a day with no sessions', () => {
    expect(closeOutFocusDay(seed, 2, seed).archived).toBeNull();
  });
  it('starts the week over after Friday', () => {
    expect(closeOutFocusDay(week, 4, seed).nextWeek).toBe(seed);
  });
});

describe('advanceTimer — a snapshot carried forward to now', () => {
  const at = 1_000_000;
  const running = { timeLeft: 600, overtime: 0, isOvertime: false, running: true, mode: 'focus' as const };

  it('takes the seconds since the snapshot off a running countdown', () => {
    expect(advanceTimer(running, at, at + 42_900).timeLeft).toBe(558);
  });

  it('adds them to the overtime of a session that has run over', () => {
    expect(advanceTimer({ ...running, timeLeft: 0, isOvertime: true, overtime: 30 }, at, at + 20_000).overtime).toBe(50);
  });

  it('never goes below zero, and never counts a clock that is behind the snapshot', () => {
    expect(advanceTimer({ ...running, timeLeft: 5 }, at, at + 20_000).timeLeft).toBe(0);
    expect(advanceTimer(running, at, at - 5_000)).toBe(running);
  });

  it('leaves a paused timer, and a snapshot with no time on it, as written', () => {
    const paused = { ...running, running: false };
    expect(advanceTimer(paused, at, at + 30_000)).toBe(paused);
    expect(advanceTimer(running, undefined, at + 30_000)).toBe(running);
  });

  it('stops carrying a snapshot forward once its tab has clearly gone', () => {
    expect(advanceTimer(running, at, at + 3 * 3_600_000).timeLeft).toBe(600 - CHECKPOINT_MAX_ADVANCE_S);
  });
});

describe('sessionSavedOnce', () => {
  const session = { dayIndex: 0, entry: { time: '7:00 PM', duration: 10, taskId: 't' }, notification: { id: 'n', type: 'focus_complete' as const, focusMinutes: 25, overtimeSeconds: 0, at: 'x' } };
  const week = [{ day: 'Mon', sessions: 1, minutes: 25 }] as never;
  const saved = { sessions: 1, logs: undefined, week, taskTime: undefined };

  it('saves once: nothing when another device already cleared the checkpoint or started the break', () => {
    expect(sessionSavedOnce({ ...saved, checkpoint: null }, session, week)).toBeNull();
    expect(sessionSavedOnce({ ...saved, checkpoint: { mode: 'break' } }, session, week)).toBeNull();
  });

  it('adds the session to the count, the log, the day and its task', () => {
    const next = sessionSavedOnce({ ...saved, checkpoint: { mode: 'focus' } }, session, week);
    expect(next).toMatchObject({ checkpoint: null, sessions: 2, logs: [session.entry], taskTime: { t: { minutes: 10, sessions: 1 } } });
    expect(next?.week[0]).toMatchObject({ minutes: 35 });
  });

  it('adds a night session to its closed day\'s history and touches nothing that is live', () => {
    const history = { 'Mon Nov 09 2026': { sessions: 3, minutes: 90 } };
    const next = sessionSavedOnce({ ...saved, history, checkpoint: { mode: 'focus' } }, { ...session, nightOf: 'Mon Nov 09 2026' }, week);
    expect(next).toMatchObject({ checkpoint: null, sessions: 1, logs: [], history: { 'Mon Nov 09 2026': { sessions: 4, minutes: 100 } }, taskTime: { t: { minutes: 10, sessions: 1 } } });
    expect(next?.week).toBe(week);
  });
});

describe('addToDay', () => {
  it('starts a day that has nothing yet, and adds to one that has, keeping what else it holds', () => {
    expect(addToDay({}, 'a', 25)).toEqual({ a: { sessions: 1, minutes: 25 } });
    expect(addToDay({ a: { sessions: 2, minutes: 50, logs: [] } as never }, 'a', 10)).toEqual({ a: { sessions: 3, minutes: 60, logs: [] } });
  });
  it('does not change the history it was given', () => {
    const history = { a: { sessions: 1, minutes: 5 } };
    addToDay(history, 'a', 5);
    expect(history).toEqual({ a: { sessions: 1, minutes: 5 } });
  });
});
