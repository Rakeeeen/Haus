import { describe, expect, it } from 'vitest';
import { arabicClock, arabicTimeParts } from '@/domain/arabicClock';

const at = (hour: number, minute: number) => new Date(2026, 11, 26, hour, minute);

describe('a time of day, said', () => {
  it('rounds to five minutes and names the part of the day', () => {
    expect(arabicClock(at(3, 43))).toBe('4 إلا ربع الفجر');
    expect(arabicClock(at(3, 20))).toBe('3 وتلت الفجر');
    expect(arabicClock(at(10, 46))).toBe('11 إلا ربع الصبح');
    expect(arabicClock(at(12, 0))).toBe('12 الضهر');
    expect(arabicClock(at(23, 58))).toBe('12 بالليل');
  });

  it('keeps each unit as a word beside its figure', () => {
    expect(arabicTimeParts(334)).toEqual([{ figure: '5', word: 'ساعات' }, { figure: '34', word: 'دقيقة' }]);
    expect(arabicTimeParts(120)).toEqual([{ figure: '', word: 'ساعتين' }]);
    expect(arabicTimeParts(5)).toEqual([{ figure: '5', word: 'دقايق' }]);
  });
});
