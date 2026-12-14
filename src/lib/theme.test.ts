// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyStoredTheme, nextThemeChoice, setThemeChoice, themeChoice } from '@/lib/theme';

let systemDark = false;
let onChange: () => void = () => {};

const isDark = () => document.body.classList.contains('dark-theme');
const systemTurns = (dark: boolean) => { systemDark = dark; onChange(); };

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.className = '';
    systemDark = false;
    vi.stubGlobal('matchMedia', () => ({ get matches() { return systemDark; }, addEventListener: (_: string, fn: () => void) => { onChange = fn; } }));
  });

  it('follows the system until a theme is picked', () => {
    applyStoredTheme();
    expect(themeChoice()).toBe('system');
    expect(isDark()).toBe(false);
    systemTurns(true);
    expect(isDark()).toBe(true);
  });

  it('keeps a picked theme whatever the system does, and follows again on "system"', () => {
    applyStoredTheme();
    setThemeChoice('light');
    systemTurns(true);
    expect(isDark()).toBe(false);
    setThemeChoice('system');
    expect(isDark()).toBe(true);
  });

  it('goes round light, dark, system', () => {
    expect([nextThemeChoice('light'), nextThemeChoice('dark'), nextThemeChoice('system')]).toEqual(['dark', 'system', 'light']);
  });
});
