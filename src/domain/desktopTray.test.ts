import { describe, expect, it } from 'vitest';
import { trayNeedsSending, trayState, type TrayInput } from '@/domain/desktopTray';

const NOW = new Date('2026-12-03T10:00:00Z');

const idle: TrayInput = {
  water: { glasses: 3, goal: 12, closed: false },
  focus: { running: false, isOvertime: false, mode: 'focus', timeLeft: 1500, overtime: 0, totalSecs: 1500, locked: null },
};
const withFocus = (focus: Partial<TrayInput['focus']>): TrayInput => ({ ...idle, focus: { ...idle.focus, ...focus } });
const withWater = (water: Partial<TrayInput['water']>): TrayInput => ({ ...idle, water: { ...idle.water, ...water } });

describe('trayState', () => {
  it('shows the logo and both actions when nothing runs', () => {
    const state = trayState(idle, NOW);
    expect(state.timer).toBeNull();
    expect(state.items).toEqual([
      { id: 'water.add', label: 'Add a glass · 3/12', enabled: true },
      { id: 'focus.start', label: 'Start focus', enabled: true },
    ]);
  });

  it('shows the clock while a session runs, with what is left', () => {
    const state = trayState(withFocus({ running: true, timeLeft: 900 }), NOW);
    expect(state.timer).toEqual({ running: true, mode: 'focus', remaining: 900, total: 1500, at: NOW.getTime() });
    expect(state.items[1]).toEqual({ id: 'focus.pause', label: 'Pause focus', enabled: true });
  });

  it('counts overtime as time below zero and offers the break', () => {
    const state = trayState(withFocus({ running: true, isOvertime: true, timeLeft: 0, overtime: 200 }), NOW);
    expect(state.timer?.remaining).toBe(-200);
    expect(state.items[1].id).toBe('focus.break');
  });

  it('offers to skip a running break', () => {
    expect(trayState(withFocus({ running: true, mode: 'break', timeLeft: 120, totalSecs: 300 }), NOW).items[1].id).toBe('focus.skipBreak');
  });

  it('goes back to the logo when a session is paused, and offers to resume it', () => {
    const state = trayState(withFocus({ timeLeft: 600 }), NOW);
    expect(state.timer).toBeNull();
    expect(state.items[1]).toEqual({ id: 'focus.resume', label: 'Resume focus', enabled: true });
  });

  it('lets a paused session resume even after Isha', () => {
    expect(trayState(withFocus({ timeLeft: 600, locked: 'night' }), NOW).items[1].enabled).toBe(true);
  });

  it('closes a new session at night and on Friday', () => {
    expect(trayState(withFocus({ locked: 'night' }), NOW).items[1]).toEqual({ id: 'focus.start', label: 'Focus closed until Fajr', enabled: false });
    expect(trayState(withFocus({ locked: 'friday' }), NOW).items[1].enabled).toBe(false);
  });

  it('closes water after Maghrib and once the goal is met', () => {
    expect(trayState(withWater({ closed: true }), NOW).items[0]).toEqual({ id: 'water.add', label: 'Water closed until Fajr', enabled: false });
    expect(trayState(withWater({ glasses: 12 }), NOW).items[0]).toEqual({ id: 'water.add', label: 'Water done · 12/12', enabled: false });
  });
});

describe('trayNeedsSending', () => {
  const running = (remaining: number, at: number) =>
    trayState(withFocus({ running: true, timeLeft: remaining }), new Date(NOW.getTime() + at));

  it('sends the first state', () => {
    expect(trayNeedsSending(null, trayState(idle, NOW))).toBe(true);
  });

  it('does not send a timer that only ticked as the app expects', () => {
    expect(trayNeedsSending(running(900, 0), running(890, 10_000))).toBe(false);
  });

  it('sends a timer that drifted from what the app counts', () => {
    expect(trayNeedsSending(running(900, 0), running(880, 10_000))).toBe(true);
  });

  it('sends a pause, a new menu, or the clock going away', () => {
    expect(trayNeedsSending(running(900, 0), trayState(withFocus({ timeLeft: 900 }), NOW))).toBe(true);
    expect(trayNeedsSending(trayState(idle, NOW), trayState(withWater({ glasses: 4 }), NOW))).toBe(true);
  });

  it('does not resend an unchanged idle state', () => {
    expect(trayNeedsSending(trayState(idle, NOW), trayState(idle, new Date(NOW.getTime() + 60_000)))).toBe(false);
  });
});
