// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { attachSheetPull, pullCloses, PULL_PX } from '@/ui/sheetPull';

const touch = (el: Element, type: string, y: number, at: number, x = 0) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: y }] });
  Object.defineProperty(event, 'timeStamp', { value: at });
  el.dispatchEvent(event);
};
/** A slow drag of `by` px downwards. */
const drag = (el: Element, by: number, x = 0) => {
  touch(el, 'touchstart', 0, 0);
  touch(el, 'touchmove', by / 2, 500, x);
  touch(el, 'touchmove', by, 1000, x);
  touch(el, 'touchend', by, 1500);
  vi.advanceTimersByTime(300);
};

describe('pullCloses', () => {
  it('goes by distance or by a flick, and not when thrown back up', () => {
    expect(pullCloses(PULL_PX + 1, 0)).toBe(true);
    expect(pullCloses(30, 1)).toBe(true);
    expect(pullCloses(30, 0)).toBe(false);
    expect(pullCloses(200, -1)).toBe(false);
  });
});

describe('attachSheetPull', () => {
  let sheet: HTMLDivElement;
  let close: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    document.body.innerHTML = '<div><div id="head" data-pull-head></div><div id="list"><button>row</button></div></div>';
    sheet = document.body.firstElementChild as HTMLDivElement;
    close = vi.fn();
    attachSheetPull(sheet, close);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const row = () => document.querySelector('button') as Element;

  it('closes on a long pull from anywhere, not on a short or sideways one', () => {
    drag(row(), 40);
    drag(row(), 120, 300);
    expect(close).not.toHaveBeenCalled();
    drag(row(), 150);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('leaves a scrolled list to scroll, but its head still pulls', () => {
    (document.getElementById('list') as HTMLElement).scrollTop = 50;
    drag(row(), 150);
    expect(close).not.toHaveBeenCalled();
    drag(document.getElementById('head') as Element, 150);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
