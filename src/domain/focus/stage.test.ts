import { describe, expect, it } from 'vitest';
import { focusStage, stageProgress, type StageInput } from '@/domain/focus/stage';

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

  it('measures how far through it is', () => {
    expect([stageProgress({ ...idle }), stageProgress({ ...idle, timeLeft: 375 }), stageProgress({ ...idle, isOvertime: true, timeLeft: 0 })]).toEqual([0, 0.75, 1]);
  });
});
