import { describe, expect, it } from 'vitest';
import { arabicCount, arabicDuration, HOUR, SESSION, spokenFocus, spokenFocusLine } from '@/domain/arabicCount';

describe('counting in Arabic', () => {
  it('gives one, two, a few and many their own forms', () => {
    expect([1, 2, 3, 10, 11, 103].map((n) => arabicCount(n, HOUR))).toEqual(['ساعة', 'ساعتين', '3 ساعات', '10 ساعات', '11 ساعة', '103 ساعات']);
    expect(arabicCount(0, SESSION)).toBe('0 جلسة');
    expect(arabicCount(1.5, HOUR)).toBe('1.5 ساعة');
  });

  it('says a length of time the way it is spoken', () => {
    expect([5, 45, 60, 90, 75, 135, 140].map(arabicDuration)).toEqual(
      ['5 دقايق', '45 دقيقة', 'ساعة', 'ساعة ونص', 'ساعة وربع', 'ساعتين وربع', 'ساعتين و20 دقيقة'],
    );
  });

  it('says a day of focus as Egypt does, to the nearest part of the hour', () => {
    expect([0, 1, 2, 7, 15, 20, 30, 45, 50].map(spokenFocusLine)).toEqual(
      ['0', 'دقيقة', 'دقيقتين', '7 دقايق', 'ربع ساعة', 'تلت ساعة', 'نص ساعة', 'تلت ارباع ساعة', '50 دقيقة'],
    );
    expect([60, 90, 112, 125, 180, 389, 400, 406, 418, 705, 715].map(spokenFocusLine)).toEqual(
      ['ساعة', 'ساعة ونص', 'ساعتين إلا ربع', 'ساعتين', '3 ساعات', '6 ونص', '7 إلا تلت', '7 إلا ربع', '7 ساعات', '12 إلا ربع', '12 ساعة'],
    );
    expect(spokenFocus(389)).toEqual({ lead: '6', tail: 'ونص' });
    expect(spokenFocus(185)).toEqual({ lead: '3', tail: 'ساعات' });
  });
});
