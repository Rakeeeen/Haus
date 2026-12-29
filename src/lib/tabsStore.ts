import { useSyncExternalStore } from 'react';
import { extraWindowTab } from '@/lib/desktopShell';
import { currentLang } from '@/lib/lang';
import { closedAfter, freshTabs, reopenTab, validTabs, type ClosedTab, type Tabs } from '@/domain/tabs';

const TABS_KEY = 'haus.tabs';
/** The names are words: kept by language, so a change of it doesn't leave tabs named in the old one. */
const TITLES_KEY = `haus.tabTitles.${currentLang()}`;
const CLOSED_KEY = 'haus.closedTabs';
/** How many places' names are kept for tabs to show before their page has loaded. */
const NAMES_KEPT = 80;

export interface TabsState { tabs: Tabs; titles: Record<string, string> }

export const newTabId = (): string => Math.random().toString(36).slice(2, 9);

/** The first window keeps its tabs for next time. A window a tab was torn into keeps its own only while it is open. */
const storage = (): Storage => (extraWindowTab() ? sessionStorage : localStorage);

/** What a window opens with when nothing is kept: Home, or the tab torn into it. */
function firstTabs(): Tabs {
  const torn = extraWindowTab() as Tabs['list'][number] | null;
  return (torn && validTabs({ list: [torn], active: torn.id })) || freshTabs('/', newTabId());
}

function read<T>(key: string, ok: (value: unknown) => T | null, fallback: T): T {
  try { return ok(JSON.parse(storage().getItem(key) ?? 'null')) ?? fallback; } catch { return fallback; }
}

const load = (): TabsState => ({
  tabs: read(TABS_KEY, validTabs, firstTabs()),
  titles: read(TITLES_KEY, (v) => (v && typeof v === 'object' ? (v as Record<string, string>) : null), {}),
});

let state: TabsState | null = null;
const listeners = new Set<() => void>();

export const tabsState = (): TabsState => (state ??= load());

function publish(next: TabsState) {
  state = next;
  try {
    storage().setItem(TABS_KEY, JSON.stringify(next.tabs));
    storage().setItem(TITLES_KEY, JSON.stringify(next.titles));
  } catch { /* storage can be off: the tabs just aren't there next time */ }
  listeners.forEach((listener) => listener());
}

const closedTabs = (): ClosedTab[] => read(CLOSED_KEY, (v) => (Array.isArray(v) ? (v as ClosedTab[]) : null), []);

function keepClosed(closed: ClosedTab[]): void {
  try { storage().setItem(CLOSED_KEY, JSON.stringify(closed)); } catch { /* storage can be off */ }
}

/** Changes the tabs; whatever the change closes is remembered, to be brought back. */
export function setTabs(change: (tabs: Tabs) => Tabs): void {
  const before = tabsState().tabs;
  const tabs = change(before);
  if (tabs === before) return;
  keepClosed(closedAfter(closedTabs(), before, tabs));
  publish({ ...tabsState(), tabs });
}

/** Takes a tab out without keeping it to bring back: it lives on in another window. */
export function dropTab(change: (tabs: Tabs) => Tabs): void {
  publish({ ...tabsState(), tabs: change(tabsState().tabs) });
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
