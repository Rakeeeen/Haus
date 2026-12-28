import { describe, expect, it } from 'vitest';
import { focusStage, keepsPage, takesPage, type StageInput } from '@/domain/focus/stage';

const idle: StageInput = { mode: 'focus', running: false, isOvertime: false, timeLeft: 1500, total: 1500, fridayLocked: false, nightLocked: false };
const of = (over: Partial<StageInput>) => focusStage({ ...idle, ...over });

describe('the focus card', () => {
  it('names what the timer is doing', () => {
    expect([of({}), of({ running: true }), of({ timeLeft: 900 }), of({ isOvertime: true, timeLeft: 0 })]).toEqual(['ready', 'running', 'paused', 'overtime']);
    expect([of({ mode: 'break', running: true, timeLeft: 100 }), of({ mode: 'break', timeLeft: 0 })]).toEqual(['break', 'break-over']);
  });

  it('is locked only before anything has started', () => {
    expect([of({ nightLocked: true }), of({ fridayLocked: true, nightLocked: true })]).toEqual(['night', 'friday']);
    expect(of({ nightLocked: true, timeLeft: 900 })).toBe('paused');
  });
});

describe('the clock taking the page', () => {
  const running = { mode: 'focus' as const, running: true, isOvertime: false, total: 1500 };
  it('after five minutes of focus, and gives it back on a pause or a break', () => {
    expect(takesPage({ ...running, timeLeft: 1201 })).toBe(false);
    expect(takesPage({ ...running, timeLeft: 1200 })).toBe(true);
    expect(takesPage({ ...running, timeLeft: 900, running: false })).toBe(false);
    expect(takesPage({ ...running, timeLeft: 0, mode: 'break' })).toBe(false);
    expect(takesPage({ ...running, timeLeft: 0, isOvertime: true })).toBe(true);
  });
});

describe('keeping the page', () => {
  it('holds it through a pause, the overtime and the break, until everything is at rest', () => {
    for (const state of ['running', 'paused', 'overtime', 'break'] as const) expect(keepsPage(true, state, false)).toBe(true);
    for (const state of ['ready', 'break-over', 'night', 'friday'] as const) expect(keepsPage(true, state, false)).toBe(false);
  });

  it('is not given to a session that never earned it', () => {
    expect(keepsPage(false, 'break', false)).toBe(false);
    expect(keepsPage(false, 'running', true)).toBe(true);
  });
});
