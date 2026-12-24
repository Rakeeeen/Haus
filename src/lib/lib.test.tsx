// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDraft, DRAFT_TTL_MS, loadDraft, saveDraft } from '@/lib/draftMemory';
import { applyStoredTheme, setThemeChoice } from '@/lib/theme';
import { isDay, manyOf, oneOf, useStoredState } from '@/lib/useStoredState';

beforeEach(() => { localStorage.clear(); document.body.className = ''; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('useStoredState', () => {
  const valid = oneOf(['a', 'b'] as const);
  it('starts from the default, and remembers a change across a remount', () => {
    const first = renderHook(() => useStoredState('k', 'a' as 'a' | 'b', valid));
    expect(first.result.current[0]).toBe('a');
    act(() => first.result.current[1]('b'));
    expect(first.result.current[0]).toBe('b');
    const second = renderHook(() => useStoredState('k', 'a' as 'a' | 'b', valid));
    expect(second.result.current[0]).toBe('b');
  });
  it('ignores a stored value the screen no longer understands', () => {
    localStorage.setItem('k', JSON.stringify('zzz'));
    expect(renderHook(() => useStoredState('k', 'a' as 'a' | 'b', valid)).result.current[0]).toBe('a');
    localStorage.setItem('k', '{not json');
    expect(renderHook(() => useStoredState('k', 'a' as 'a' | 'b', valid)).result.current[0]).toBe('a');
  });
  it('the validators', () => {
    expect(oneOf(['x'])('x')).toBe(true);
    expect(oneOf(['x'])('y')).toBe(false);
    expect(manyOf(['x', 'y'])(['x', 'y'])).toBe(true);
    expect(manyOf(['x', 'y'])(['x', 'z'])).toBe(false);
    expect(manyOf(['x'])('x')).toBe(false);
    expect(isDay('2026-11-09')).toBe(true);
    expect(isDay('9 Nov')).toBe(false);
    expect(isDay(20261109)).toBe(false);
  });
});

describe('draftMemory', () => {
  it('keeps a draft and gives it back', () => {
    saveDraft('d', { title: 'x' });
    expect(loadDraft('d')).toEqual({ title: 'x' });
  });
  it('lets go of it after ten minutes, and removes it', () => {
    saveDraft('d', { title: 'x' }, 1_000);
    expect(loadDraft('d', 1_000 + DRAFT_TTL_MS)).toEqual({ title: 'x' });
    expect(loadDraft('d', 1_000 + DRAFT_TTL_MS + 1)).toBeNull();
    expect(localStorage.getItem('d')).toBeNull();
  });
  it('clears on request, and survives a broken value', () => {
    saveDraft('d', 1);
    clearDraft('d');
    expect(loadDraft('d')).toBeNull();
    localStorage.setItem('d', '{oops');
    expect(loadDraft('d')).toBeNull();
  });
});

describe('theme', () => {
  it('applies the saved theme, switches, and remembers', () => {
    const isDark = () => document.body.classList.contains('dark-theme');
    applyStoredTheme();
    expect(isDark()).toBe(false);
    setThemeChoice('dark');
    expect(isDark()).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    document.body.className = '';
    applyStoredTheme();
    expect(isDark()).toBe(true);
    setThemeChoice('light');
    expect(isDark()).toBe(false);
  });
  it('paints the browser bar from the palette, at once', () => {
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = 'body { --paper: #D6D6D6 } body.dark-theme { --paper: #0A0A0A }';
    const meta = document.head.appendChild(document.createElement('meta'));
    meta.name = 'theme-color';
    setThemeChoice('dark');
    expect(meta.content).toBe('#0A0A0A');
    setThemeChoice('light');
    expect(meta.content).toBe('#D6D6D6');
    style.remove();
    meta.remove();
  });
});

describe('the task-done sound', () => {
  /** A fresh copy of the sounds (they keep what they decoded) over a pretend audio. */
  async function stubAudio() {
    vi.resetModules();
    const start = vi.fn();
    const levels: Array<{ value: number }> = [];
    const fetched = vi.fn().mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(0) });
    vi.stubGlobal('fetch', fetched);
    vi.stubGlobal('AudioContext', class {
      state = 'running';
      decodeAudioData = async () => ({});
      createBufferSource() { return { start, connect: (to: unknown) => to }; }
      createGain() { const gain = { value: 1 }; levels.push(gain); return { gain, connect: () => {} }; }
    });
    const { playTaskDone } = await import('@/lib/sound');
    const heard = () => new Promise((resolve) => setTimeout(resolve, 0));
    return { playTaskDone, heard, start, levels, fetched };
  }
  it('plays from memory at a modest volume: the file is fetched once, and two in a row ring over each other', async () => {
    const { playTaskDone, heard, start, levels, fetched } = await stubAudio();
    playTaskDone();
    playTaskDone();
    await heard();
    expect(start).toHaveBeenCalledTimes(2);
    expect(fetched).toHaveBeenCalledTimes(1);
    expect(levels[0].value).toBeGreaterThan(0);
    expect(levels[0].value).toBeLessThan(0.7);
  });
  it('stays silent when switched off', async () => {
    const { playTaskDone, heard, start } = await stubAudio();
    localStorage.setItem('haus_sound', 'off');
    playTaskDone();
    await heard();
    expect(start).not.toHaveBeenCalled();
  });
  it('never throws when the browser will not play it', async () => {
    const { playTaskDone } = await stubAudio();
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('no audio'); } });
    expect(() => playTaskDone()).not.toThrow();
  });
});
