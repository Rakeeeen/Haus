import { describe, expect, it } from 'vitest';
import { activeTab, closeOthers, closeTab, moveTab, togglePin, freshTabs, openTab, closedAfter, reopenTab, pathOf, step, validTabs, visit } from '@/domain/tabs';

const at = (tabs: ReturnType<typeof freshTabs>) => pathOf(activeTab(tabs));

describe('tabs', () => {
  it('gives each tab its own way back and forward', () => {
    let tabs = visit(visit(freshTabs('/', 'a'), '/water', 'PUSH'), '/work', 'PUSH');
    tabs = openTab(tabs, '/finance', 'b');
    expect(at(tabs)).toBe('/finance');
    expect(step(tabs, -1)).toBe(tabs);
    tabs = { ...tabs, active: 'a' };
    tabs = step(tabs, -1);
    expect(at(tabs)).toBe('/water');
    expect(at(step(tabs, 1))).toBe('/work');
  });

  it('follows the browser’s own back and forward, and forgets the way forward on a new place', () => {
    let tabs = visit(visit(freshTabs('/', 'a'), '/water', 'PUSH'), '/', 'POP');
    expect(activeTab(tabs)).toMatchObject({ entries: ['/', '/water'], at: 0 });
    expect(at(visit(tabs, '/water', 'POP'))).toBe('/water');
    tabs = visit(tabs, '/work', 'PUSH');
    expect(activeTab(tabs).entries).toEqual(['/', '/work']);
    expect(activeTab(visit(tabs, '/finance', 'REPLACE')).entries).toEqual(['/', '/finance']);
  });

  it('closes a tab onto its neighbour, and never the last', () => {
    const two = openTab(freshTabs('/', 'a'), '/water', 'b');
    expect(closeTab(two, 'b')).toMatchObject({ active: 'a', list: [{ id: 'a' }] });
    expect(closeTab(freshTabs('/', 'a'), 'a').list).toHaveLength(1);
  });

  it('keeps pinned tabs first, and through closing the others', () => {
    let tabs = openTab(openTab(freshTabs('/', 'a'), '/water', 'b'), '/finance', 'c');
    tabs = togglePin(tabs, 'c');
    expect(tabs.list.map((t) => t.id)).toEqual(['c', 'a', 'b']);
    expect(closeOthers(tabs, 'b').list.map((t) => t.id)).toEqual(['c', 'b']);
    expect(togglePin(tabs, 'c').list[0]).toMatchObject({ id: 'c', pinned: false });
  });

  it('moves a tab anywhere, pinned or not', () => {
    const three = togglePin(openTab(openTab(freshTabs('/', 'a'), '/water', 'b'), '/finance', 'c'), 'a');
    const order = (t: typeof three) => t.list.map((x) => x.id).join('');
    expect(order(moveTab(three, 'c', 0))).toBe('cab');
    expect(order(moveTab(three, 'a', 9))).toBe('bca');
    expect(moveTab(three, 'b', 1)).toBe(three);
  });

  it('takes back only what it can use from storage', () => {
    expect(validTabs(null)).toBeNull();
    expect(validTabs({ list: [{ id: 'a', entries: [], at: 0 }], active: 'a' })).toBeNull();
    expect(validTabs({ list: [{ id: 'a', entries: ['/'], at: 3 }], active: 'a' })).toBeNull();
    expect(validTabs({ list: [{ id: 'a', entries: ['/'], at: 0 }], active: 'gone' })?.active).toBe('a');
  });
});

describe('a closed tab', () => {
  it('comes back where it was, with its history and pin', () => {
    let tabs = openTab(visit(freshTabs('/', 'a'), '/water', 'PUSH'), '/work', 'b');
    tabs = togglePin({ ...tabs, active: 'a' }, 'a');
    const next = closeTab(tabs, 'a');
    const [closed] = closedAfter([], tabs, next);
    expect(reopenTab(next, closed)).toEqual(tabs);
  });
});
