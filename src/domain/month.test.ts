import { describe, it, expect, vi } from 'vitest';
import { locale } from '@/lib/lang';
import { getDateParts, getHijriParts, hijriShiftFor } from '@/domain/month';

vi.mock('@/lib/lang', async (real) => ({ ...(await real<typeof import('@/lib/lang')>()), locale: vi.fn(() => 'en-GB') }));

describe('getDateParts', () => {
  it('returns the day of the month and the month name', () => {
    expect(getDateParts(new Date('2026-10-07T12:00:00'))).toEqual({ day: 7, monthName: 'October' });
  });
  it('handles the first and last day of a year', () => {
    expect(getDateParts(new Date('2026-01-01T00:30:00'))).toEqual({ day: 1, monthName: 'January' });
    expect(getDateParts(new Date('2026-12-31T23:30:00'))).toEqual({ day: 31, monthName: 'December' });
  });
  it('names every month', () => {
    const names = Array.from({ length: 12 }, (_, m) => getDateParts(new Date(2026, m, 15)).monthName);
    expect(new Set(names).size).toBe(12);
  });
});

describe('the Hijri day', () => {
  it('is named in Arabic too, whatever the app’s language tag carries', () => {
    vi.mocked(locale).mockReturnValueOnce('ar-EG-u-nu-latn');
    expect(getHijriParts(0, new Date(2027, 1, 8, 12))).toEqual({ day: 1, monthName: 'رمضان' });
  });

  it('counts it from the same day, shifted by a sighting', () => {
    const day = new Date(2027, 1, 8, 12);
    expect(getHijriParts(0, day).day).toBe(1);
    expect(getHijriParts(1, day).day).toBe(2);
  });
});

describe('matching the calculated Hijri date to the one Egypt announces', () => {
  const firstOfRamadan = new Date(2027, 1, 8, 12);

  it('finds how many days it stands off, over the turn of a month too', () => {
    expect(hijriShiftFor(1, firstOfRamadan)).toBe(0);
    expect(hijriShiftFor(2, firstOfRamadan)).toBe(1);
    expect(hijriShiftFor(30, firstOfRamadan)).toBe(-1);
  });

  it('takes nothing that is further off than a sighting could be', () => {
    expect(hijriShiftFor(15, firstOfRamadan)).toBeNull();
  });
});
