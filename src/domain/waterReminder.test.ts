import { describe, expect, it } from 'vitest';
import { waterNag, waterNotice } from '@/domain/waterReminder';

const day = (hour: number, minute = 0) => new Date(2026, 11, 23, hour, minute);
// Water from 07:00 to 17:00, so 12 glasses are due by 16:00: one every 45 minutes.
const base = { phase: { open: true, late: false }, fajr: day(5).getTime(), maghrib: day(17).getTime(), goal: 12, glasses: 0, lastAt: 0 };

describe('a water reminder', () => {
  it('comes when he is behind the day’s pace, not by the clock', () => {
    expect(waterNotice({ ...base, now: day(7, 30) })).toBeNull();
    expect(waterNotice({ ...base, now: day(8) })?.body).toBe('No water yet today');
    expect(waterNotice({ ...base, now: day(10), glasses: 4 })).toBeNull();
    expect(waterNotice({ ...base, now: day(10), glasses: 3 })?.body).toBe('3 of 12: a glass now keeps you on pace');
  });

  it('stays quiet through the hour after two glasses in one, even behind the pace', () => {
    const drinks = [day(9, 5).getTime(), day(9, 50).getTime()];
    const late = { ...base, glasses: 2, drinks };
    expect(waterNotice({ ...late, now: day(10, 45) })).toBeNull();
    expect(waterNotice({ ...late, now: day(11, 10) })).not.toBeNull();
    expect(waterNotice({ ...late, drinks: [day(7).getTime(), day(9, 50).getTime()], now: day(10, 45) })).not.toBeNull();
  });

  it('leaves a glass just drunk to settle, however far behind', () => {
    const now = day(13);
    expect(waterNotice({ ...base, now, glasses: 4, drinks: [day(12, 40).getTime()] })).toBeNull();
    expect(waterNotice({ ...base, now, glasses: 4, drinks: [day(12).getTime()] })?.body).toBe('4 of 12: 4 behind. One now, the rest slowly');
  });

  it('comes sooner when well behind, and rarely once several went unanswered', () => {
    const behind = { ...base, now: day(13), glasses: 2 };
    expect(waterNotice({ ...behind, lastAt: day(12, 10).getTime() })).not.toBeNull();
    expect(waterNotice({ ...behind, lastAt: day(12, 10).getTime(), unanswered: 3 })).toBeNull();
    expect(waterNotice({ ...behind, lastAt: day(11).getTime(), unanswered: 3 })).not.toBeNull();
  });

  it('waits for a focus session to end', () => {
    expect(waterNotice({ ...base, now: day(10), focusing: true })).toBeNull();
  });

  it('does not ask for a flood when the day is nearly over', () => {
    expect(waterNotice({ ...base, now: day(16), glasses: 3 })?.body).toBe('3 of 12, and little time left: drink what you comfortably can');
  });

  it('stops at Maghrib and at the goal, and is silent while water is shut', () => {
    expect(waterNotice({ ...base, now: day(17) })).toBeNull();
    expect(waterNotice({ ...base, now: day(15), glasses: 12 })).toBeNull();
    expect(waterNotice({ ...base, now: day(10), phase: { open: false, late: false } })).toBeNull();
  });

  it('follows a fast through its open night', () => {
    const night = { ...base, phase: { open: true, late: true } };
    expect(waterNotice({ ...night, now: day(21) })).not.toBeNull();
    expect(waterNotice({ ...night, now: day(3) })).not.toBeNull();
    expect(waterNotice({ ...night, now: day(17, 20) })).toBeNull();
  });

  it('runs a guest’s day to midnight', () => {
    expect(waterNotice({ ...base, now: day(20) })).toBeNull();
    expect(waterNotice({ ...base, now: day(20), allDay: true })).not.toBeNull();
  });
});

describe('the teasing follow-up', () => {
  const asked = day(10).getTime();
  const nag = (now: Date, glasses = 1, had: number | null = 1, unanswered = 1) => waterNag({ ...base, now, glasses, askedAt: asked, had, unanswered });

  it('comes ten minutes after a reminder no glass answered, within that hour', () => {
    expect(nag(day(10, 9))).toBeNull();
    expect(nag(day(10, 10))?.kind).toBe('water');
    expect(nag(day(11))).toBeNull();
  });

  it('keeps quiet after a glass, with nothing to follow, or once he has let two pass', () => {
    expect(nag(day(10, 15), 2)).toBeNull();
    expect(nag(day(10, 15), 1, null)).toBeNull();
    expect(nag(day(10, 15), 1, 1, 2)).toBeNull();
  });

  it('is told once per reminder', () => {
    expect(nag(day(10, 10))?.key).toBe(nag(day(10, 40))?.key);
  });
});

describe('the day’s water starts when he woke (SPEC 5.9)', () => {
  const at = (hhmm: string) => new Date(`2026-12-15T${hhmm}:00`);
  const state = (now: string, woke?: string) => ({
    now: at(now), phase: { open: true, late: false }, fajr: at('05:00').getTime(), maghrib: at('17:00').getTime(),
    woke: woke ? at(woke).getTime() : null, glasses: 0, goal: 12, lastAt: 0,
  });
  it('asks nothing of a morning still asleep, and counts from the waking', () => {
    expect(waterNotice(state('09:30', '10:00'))).toBeNull();
    expect(waterNotice(state('10:05', '10:00'))).toBeNull();
    expect(waterNotice(state('12:00', '10:00'))).not.toBeNull();
    expect(waterNotice(state('09:30'))).not.toBeNull();
  });
});

