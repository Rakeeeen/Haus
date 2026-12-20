// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { isSwipeTaken } from '@/ui/swipeTaken';

const put = (html: string): Element => {
  document.body.innerHTML = html;
  return document.getElementById('at')!;
};
const wide = (el: Element, width: number, scrollLeft = 0) => {
  Object.defineProperties(el, { scrollWidth: { value: width }, clientWidth: { value: 100 }, scrollLeft: { value: scrollLeft } });
};

describe('isSwipeTaken', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('leaves the swipe to the page over words being written and over a field that fits', () => {
    expect(isSwipeTaken(put('<div contenteditable="true"><p id="at">words</p></div>'), -5)).toBe(false);
    expect(isSwipeTaken(put('<input id="at" value="title">'), -5)).toBe(false);
  });

  it('leaves it over a list that only keeps its own up-and-down scrolling', () => {
    const at = put('<ul style="overflow-y: auto; overscroll-behavior-x: contain; overscroll-behavior-y: contain"><li id="at">a</li></ul>');
    expect(isSwipeTaken(at, -5)).toBe(false);
  });

  it('gives it to a dialog, to the carousel, and to a row that can still move that way', () => {
    expect(isSwipeTaken(put('<div role="dialog"><p id="at">a</p></div>'), -5)).toBe(true);
    expect(isSwipeTaken(put('<div style="overscroll-behavior-x: contain"><p id="at">a</p></div>'), -5)).toBe(true);
    const row = put('<div id="at" style="overflow-x: auto"></div>');
    wide(row, 300, 0);
    expect(isSwipeTaken(row, 5)).toBe(true);
    expect(isSwipeTaken(row, -5)).toBe(false); // already at its left end
  });
});
