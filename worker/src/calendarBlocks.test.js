import { describe, expect, it } from 'vitest';
import { retryDelay, sameBlocks, syncWindow, toBlocks } from './calendarBlocks.js';

const event = (over = {}) => ({ id: 'a', summary: 'Exit Project', start: { dateTime: '2026-11-29T06:00:00+02:00' }, end: { dateTime: '2026-11-29T10:00:00+02:00' }, ...over });

describe('toBlocks', () => {
  it('keeps only the name and the times, earliest first', () => {
    const later = event({ id: 'b', summary: '  Review ', start: { dateTime: '2026-11-29T18:00:00+02:00' }, end: { dateTime: '2026-11-29T19:00:00+02:00' }, description: 'private', attendees: [] });
    expect(toBlocks([later, event()])).toEqual([
      { id: 'a', title: 'Exit Project', start: '2026-11-29T06:00:00+02:00', end: '2026-11-29T10:00:00+02:00' },
      { id: 'b', title: 'Review', start: '2026-11-29T18:00:00+02:00', end: '2026-11-29T19:00:00+02:00' },
    ]);
  });

  it('leaves out all-day, cancelled, unnamed and working-location entries', () => {
    expect(toBlocks([
      event({ start: { date: '2026-11-29' }, end: { date: '2026-11-30' } }),
      event({ status: 'cancelled' }),
      event({ summary: '   ' }),
      event({ eventType: 'workingLocation' }),
    ])).toEqual([]);
  });
});

describe('retryDelay', () => {
  it('waits longer each time, up to five minutes', () => {
    expect([1, 2, 3, 4, 20].map(retryDelay)).toEqual([30_000, 60_000, 120_000, 300_000, 300_000]);
  });
});

describe('syncWindow', () => {
  it('runs from the start of yesterday to two weeks after today', () => {
    const { timeMin, timeMax } = syncWindow(new Date(2026, 10, 28, 15, 0));
    expect(new Date(timeMin)).toEqual(new Date(2026, 10, 27));
    expect(new Date(timeMax)).toEqual(new Date(2026, 11, 13));
  });
});

describe('sameBlocks', () => {
  it('notices a moved block', () => {
    const [a] = toBlocks([event()]);
    expect(sameBlocks([a], [{ ...a }])).toBe(true);
    expect(sameBlocks([a], [{ ...a, start: '2026-11-29T07:00:00+02:00' }])).toBe(false);
  });
});
