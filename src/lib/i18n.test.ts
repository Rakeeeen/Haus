// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { AR } from '@/constants/ar';
import { byLang, tr } from '@/lib/i18n';
import { shownClockTime } from '@/domain/clock';
import { applyStoredLang, currentLang, isRtl, locale } from '@/lib/lang';

afterEach(() => { localStorage.clear(); applyStoredLang(); });

describe('language', () => {
  it('is English left to right until Arabic is picked', () => {
    applyStoredLang();
    expect([currentLang(), isRtl(), tr('Add Glass'), locale()]).toEqual(['en', false, 'Add Glass', 'en-GB']);
    localStorage.setItem('haus_lang', 'ar');
    applyStoredLang();
    expect([currentLang(), isRtl(), document.documentElement.lang, tr('Add Glass'), byLang(1, 2)]).toEqual(['ar', true, 'ar', AR['Add Glass'], 2]);
  });

  it('fills in names, and writes Arabic dates with 0-9', () => {
    localStorage.setItem('haus_lang', 'ar');
    expect(tr('Week {n}', { n: 3 })).toBe('أسبوع 3');
    expect(new Date(2026, 11, 14).toLocaleDateString(locale(), { day: 'numeric' })).toBe('14');
  });

  it('writes a stored focus time with ص/م on the Arabic page', () => {
    expect(shownClockTime('8:10 AM')).toBe('8:10 AM');
    localStorage.setItem('haus_lang', 'ar');
    expect([shownClockTime('8:10 AM'), shownClockTime('9:05 PM')]).toEqual(['8:10 ص', '9:05 م']);
  });

  it('keeps the same blanks in both languages', () => {
    const blanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    expect(Object.entries(AR).filter(([en, ar]) => blanks(en) !== blanks(ar))).toEqual([]);
  });
});
