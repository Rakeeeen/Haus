// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { applyStoredLang } from '@/lib/lang';

describe('applyStoredLang', () => {
  afterEach(() => { localStorage.clear(); window.location.hash = ''; });

  it('starts someone who came by a shared page link in Arabic', () => {
    window.location.hash = '#/shared/abc';
    applyStoredLang();
    expect(document.documentElement.dir).toBe('rtl');
    expect(localStorage.getItem('haus_lang')).toBe('ar');
  });

  it('keeps what they chose, and leaves every other address as it was', () => {
    localStorage.setItem('haus_lang', 'en');
    window.location.hash = '#/shared/abc';
    applyStoredLang();
    expect(document.documentElement.dir).toBe('ltr');
    localStorage.clear();
    window.location.hash = '#/work';
    applyStoredLang();
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem('haus_lang')).toBeNull();
  });
});
