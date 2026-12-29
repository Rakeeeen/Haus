import { describe, expect, it } from 'vitest';
import { afterAway } from '@/domain/focus/away';
import type { FocusCheckpoint } from '@/domain/focus/session';

const times = { Fajr: '05:00', Isha: '19:00' };
const at = (hour: number, minute = 0, day = 9) => new Date(2026, 10, day, hour, minute).getTime();
/** A free session of 25 minutes, ten minutes left, last seen at `seen`. */
const running = (seen: number, more: Partial<FocusCheckpoint> = {}): FocusCheckpoint =>
  ({ timeLeft: 600, overtime: 0, isOvertime: false, running: true, mode: 'focus', at: seen, packageId: 'free', ...more });
const back = (cp: FocusCheckpoint, now: number) => afterAway(cp, new Date(now), times);

describe('coming back after every device was closed (SPEC 6.12)', () => {
  it('counts the closed time: past the goal it is overtime', () => {
    expect(back(running(at(10)), at(10, 30))).toEqual({ kind: 'carry', state: expect.objectContaining({ timeLeft: 0, isOvertime: true, overtime: 20 * 60, running: true }) });
  });
  it('leaves a paused timer as it was', () => {
    const paused = running(at(10), { running: false });
    expect(back(paused, at(15))).toEqual({ kind: 'carry', state: paused });
  });
  it('more than two hours past the goal, asks: all of it, or what was last seen', () => {
    expect(back(running(at(10)), at(13))).toEqual({ kind: 'ask', counted: 25 + 170, seen: 15, overtime: 170 * 60, endedAt: at(13), seenAt: at(10) });
  });
  it('stops at Fajr', () => {
    expect(back(running(at(22)), at(9, 0, 10))).toMatchObject({ kind: 'ask', counted: 25 + (7 * 60 - 10) });
    expect(back(running(at(4, 30)), at(5, 20))).toEqual({ kind: 'finish', minutes: 25 + 20, overtime: 20 * 60, endedAt: at(5), next: null });
  });
  it('a package that ran out is recorded whole, its break going on if there is any left', () => {
    const pkg = running(at(10), { packageId: '45-15', timeLeft: 600 });
    expect(back(pkg, at(10, 15))).toEqual({ kind: 'finish', minutes: 45, overtime: 0, endedAt: at(10, 10), next: expect.objectContaining({ mode: 'break', timeLeft: 10 * 60 }) });
    expect(back(pkg, at(11))).toEqual({ kind: 'finish', minutes: 45, overtime: 0, endedAt: at(10, 10), next: null });
    expect(back(pkg, at(14))).toEqual({ kind: 'ask', counted: 45, seen: 35, overtime: 0, endedAt: at(10, 10), seenAt: at(10) });
  });
  it('a break that is over is over', () => {
    const resting = running(at(10), { mode: 'break', timeLeft: 120 });
    expect(back(resting, at(10, 1))).toEqual({ kind: 'carry', state: expect.objectContaining({ timeLeft: 60 }) });
    expect(back(resting, at(12))).toEqual({ kind: 'idle' });
  });
});
