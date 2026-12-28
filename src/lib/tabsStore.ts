import { useSyncExternalStore } from 'react';
import { closedAfter, freshTabs, reopenTab, validTabs, type ClosedTab, type Tabs } from '@/domain/tabs';

const TABS_KEY = 'haus.tabs';
const TITLES_KEY = 'haus.tabTitles';
const CLOSED_KEY = 'haus.closedTabs';
/** How many places' names are kept for tabs to show before their page has loaded. */
const NAMES_KEPT = 80;

export interface TabsState { tabs: Tabs; titles: Record<string, string> }

export const newTabId = (): string => Math.random().toString(36).slice(2, 9);

function read<T>(key: string, ok: (value: unknown) => T | null, fallback: T): T {
  try { return ok(JSON.parse(localStorage.getItem(key) ?? 'null')) ?? fallback; } catch { return fallback; }
}

const load = (): TabsState => ({
  tabs: read(TABS_KEY, validTabs, freshTabs('/', newTabId())),
  titles: read(TITLES_KEY, (v) => (v && typeof v === 'object' ? (v as Record<string, string>) : null), {}),
});

let state: TabsState | null = null;
const listeners = new Set<() => void>();

export const tabsState = (): TabsState => (state ??= load());

function publish(next: TabsState) {
  state = next;
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify(next.tabs));
    localStorage.setItem(TITLES_KEY, JSON.stringify(next.titles));
  } catch { /* storage can be off: the tabs just aren't there next time */ }
  listeners.forEach((listener) => listener());
}

const closedTabs = (): ClosedTab[] => read(CLOSED_KEY, (v) => (Array.isArray(v) ? (v as ClosedTab[]) : null), []);

function keepClosed(closed: ClosedTab[]): void {
  try { localStorage.setItem(CLOSED_KEY, JSON.stringify(closed)); } catch { /* storage can be off */ }
}

/** Changes the tabs; whatever the change closes is remembered, to be brought back. */
export function setTabs(change: (tabs: Tabs) => Tabs): void {
  const before = tabsState().tabs;
  const tabs = change(before);
  if (tabs === before) return;
  keepClosed(closedAfter(closedTabs(), before, tabs));
  publish({ ...tabsState(), tabs });
}

/** Brings back the tab closed last; false when there is none. */
export function reopenClosedTab(): boolean {
  const closed = closedTabs();
  const last = closed.pop();
  if (!last) return false;
  keepClosed(closed);
  publish({ ...tabsState(), tabs: reopenTab(tabsState().tabs, last) });
  return true;
}

export function nameTab(path: string, title: string): void {
  if (tabsState().titles[path] === title) return;
  const kept = Object.entries(tabsState().titles).filter(([p]) => p !== path).slice(-(NAMES_KEPT - 1));
  publish({ ...tabsState(), titles: { ...Object.fromEntries(kept), [path]: title } });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useTabs = (): TabsState => useSyncExternalStore(subscribe, tabsState);
