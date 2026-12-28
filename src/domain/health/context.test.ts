import { describe, expect, it } from 'vitest';
import { dayContext } from '@/domain/health/context';

const block = (title: string, start: string, end: string) => ({ id: `${title}${start}`, title, start, end });
const blocks = [
  block('Sleep', '2026-03-02T21:00:00', '2026-03-03T04:00:00'),
  block('مذاكرة', '2026-03-02T21:00:00', '2026-03-02T23:00:00'),
  block('امتحان: محاسبة', '2026-03-03T11:00:00', '2026-03-03T13:00:00'),
];

describe('what the calendar says around now', () => {
  it('finds the exam ahead', () => {
    expect(dayContext(blocks, new Date('2026-03-02T22:00:00'))).toEqual({ exam: '2026-03-03T11:00:00', examDays: true, coming: { name: 'محاسبة', days: 1 }, studyUntil: 23 });
  });
  it('keeps exam days for a day after one, and no longer', () => {
    expect(dayContext(blocks, new Date('2026-03-04T10:00:00'))).toMatchObject({ exam: undefined, examDays: true, coming: undefined });
    expect(dayContext(blocks, new Date('2026-03-05T10:00:00'))).toMatchObject({ examDays: false });
  });
});
