// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { followOtherWindows } from '@/lib/otherWindows';
import { snowOn } from '@/lib/snowChoice';
import { noticeState } from '@/lib/noticeStore';

/** What a window hears when another one writes to storage: the value is there already. */
const elsewhere = (key: string, value: string) => {
  localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }));
};

let stop = () => {};
afterEach(() => { stop(); localStorage.clear(); document.body.className = ''; });

describe('a setting changed in another window', () => {
  const start = (reload = vi.fn()) => {
    window.matchMedia ??= (() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as never;
    stop = followOtherWindows(reload);
    return reload;
  };

  it('the language loads the page again: half of it would stay in the old one', () => {
    const reload = start();
    elsewhere('haus_lang', 'en');
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('the theme is painted at once', () => {
    const reload = start();
    elsewhere('theme', 'dark');
    expect(document.body.classList.contains('dark-theme')).toBe(true);
    expect(reload).not.toHaveBeenCalled();
  });
  it('the notices and their switches are read afresh, so this window does not write its old list back', () => {
    start();
    expect(noticeState().muted).toBe(false);
    elsewhere('haus.notices', JSON.stringify({ list: [], said: [], off: [], muted: true }));
    expect(noticeState().muted).toBe(true);
  });
  it('the snow follows', () => {
    start();
    elsewhere('haus_snow', 'off');
    expect(snowOn(new Date('2026-12-15'))).toBe(false);
  });
});
