import { describe, expect, it } from 'vitest';
import { readTab, windowAt } from './tornTab';

const area = { x: 0, y: 25, width: 1440, height: 875 };

describe('a torn tab', () => {
  it('is taken with its way back and forward', () => {
    const tab = { id: 'ab12', entries: ['/', '/water'], at: 1 };
    expect(readTab(tab)).toEqual(tab);
  });
  it('is refused when it is not one', () => {
    expect(readTab({ id: 'a', entries: ['https://example.com'], at: 0 })).toBeNull();
    expect(readTab({ id: 'a', entries: ['/'], at: 3 })).toBeNull();
    expect(readTab(undefined)).toBeNull();
  });
  it('opens where it was dropped, and stays on the screen', () => {
    expect(windowAt({ x: 500, y: 300 }, { width: 1000, height: 700 }, area)).toEqual({ x: 280, y: 200, width: 1000, height: 700 });
    expect(windowAt({ x: 5000, y: -90 }, { width: 2000, height: 700 }, area)).toEqual({ x: 0, y: 25, width: 1440, height: 700 });
  });
});
