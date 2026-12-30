import { describe, expect, it } from 'vitest';
import { unsaved, withPending } from '@/domain/focus/pending';
import type { FinishedSession } from '@/domain/focus/session';

const session = (id: string, day = 'Wed Dec 30 2026'): FinishedSession => ({
  dayIndex: 2,
  entry: { id, day, time: '10:00 AM', duration: 25 },
  notification: { id: `n-${id}`, type: 'focus_complete', focusMinutes: 25, overtimeSeconds: 0, focusedMinutes: 25, at: '2026-12-30T08:00:00.000Z' },
});
const week = Array.from({ length: 7 }, (_, i) => ({ day: String(i), sessions: 0, minutes: 0 }));

describe('sessions waiting for the server (SPEC 6.17)', () => {
  it('are shown on top of what is saved, today’s counted into today', () => {
    const shown = withPending({ sessions: 1, logs: [session('a').entry], week }, [session('b'), session('c', 'Tue Dec 29 2026')], 'Wed Dec 30 2026');
    expect(shown.sessions).toBe(2);
    expect(shown.logs.map((l) => l.id)).toEqual(['c', 'b', 'a']);
    expect(shown.week[2]).toMatchObject({ sessions: 1, minutes: 25 });
  });

  it('are never counted twice once another device has saved them', () => {
    const saved = { sessions: 1, logs: [session('a').entry], week };
    expect(unsaved([session('a')], saved.logs)).toEqual([]);
    expect(withPending(saved, [session('a')], 'Wed Dec 30 2026')).toEqual(saved);
  });
});
