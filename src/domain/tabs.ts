/**
 * Browser-like tabs inside Haus. A tab is a stack of places (paths) and where in it the tab stands, so each has a back and a
 * forward of its own. There is always at least one tab.
 */
/** `pinned` tabs stand first, small. */
export interface Tab { id: string; entries: string[]; at: number; pinned?: boolean }
export interface Tabs { list: Tab[]; active: string }

/** How many places back a tab remembers. */
const DEPTH = 50;

export const pathOf = (tab: Tab): string => tab.entries[tab.at];
export const activeTab = (tabs: Tabs): Tab => tabs.list.find((t) => t.id === tabs.active) ?? tabs.list[0];
export const freshTabs = (path: string, id: string): Tabs => ({ list: [{ id, entries: [path], at: 0 }], active: id });

const change = (tabs: Tabs, next: (tab: Tab) => Tab): Tabs => ({ ...tabs, list: tabs.list.map((t) => (t.id === activeTab(tabs).id ? next(t) : t)) });

/** A new tab at `path`, beside the one in front, brought to the front. */
export function openTab(tabs: Tabs, path: string, id: string): Tabs {
  const after = tabs.list.findIndex((t) => t.id === activeTab(tabs).id) + 1;
  return { list: [...tabs.list.slice(0, after), { id, entries: [path], at: 0 }, ...tabs.list.slice(after)], active: id };
}

/** Pins a tab or lets it go; the pinned ones stand first, in the order they were pinned. */
export function togglePin(tabs: Tabs, id: string): Tabs {
  const tab = tabs.list.find((t) => t.id === id);
  if (!tab) return tabs;
  const others = tabs.list.filter((t) => t.id !== id);
  const pinned = others.filter((t) => t.pinned).length;
  const next = { ...tab, pinned: !tab.pinned };
  return { ...tabs, list: [...others.slice(0, pinned), next, ...others.slice(pinned)] };
}

/** Moves a tab to `index` among the others: anywhere, pinned or not. */
export function moveTab(tabs: Tabs, id: string, index: number): Tabs {
  const tab = tabs.list.find((t) => t.id === id);
  if (!tab) return tabs;
  const others = tabs.list.filter((t) => t.id !== id);
  const at = Math.max(0, Math.min(index, others.length));
  if (tabs.list.indexOf(tab) === at) return tabs;
  return { ...tabs, list: [...others.slice(0, at), tab, ...others.slice(at)] };
}

/** Closes every tab but this one and the pinned ones. */
export function closeOthers(tabs: Tabs, id: string): Tabs {
  if (!tabs.list.some((t) => t.id === id)) return tabs;
  return { list: tabs.list.filter((t) => t.id === id || t.pinned), active: id };
}

/** Closes a tab; its neighbour comes to the front. The last one isn't closed. */
export function closeTab(tabs: Tabs, id: string): Tabs {
  const index = tabs.list.findIndex((t) => t.id === id);
  if (index < 0 || tabs.list.length === 1) return tabs;
  const list = tabs.list.filter((t) => t.id !== id);
  return { list, active: tabs.active === id ? list[Math.min(index, list.length - 1)].id : tabs.active };
}

/** A tab that was closed, with where it stood. */
export interface ClosedTab { tab: Tab; index: number }
/** How many closed tabs can be brought back. */
const CLOSED_KEPT = 20;

/** The closed tabs after a change to `tabs`, the latest last. */
export function closedAfter(closed: readonly ClosedTab[], tabs: Tabs, next: Tabs): ClosedTab[] {
  const gone = tabs.list.flatMap((tab, index) => (next.list.some((t) => t.id === tab.id) ? [] : [{ tab, index }]));
  // The leftmost goes on last, so it is back first and each one after finds its own place.
  return gone.length ? [...closed, ...gone.reverse()].slice(-CLOSED_KEPT) : [...closed];
}

/** Puts a closed tab back where it was, its way back and forward and its pin with it, and brings it to the front. */
export function reopenTab(tabs: Tabs, { tab, index }: ClosedTab): Tabs {
  const at = Math.min(index, tabs.list.length);
  return { list: [...tabs.list.slice(0, at), tab, ...tabs.list.slice(at)], active: tab.id };
}

export const activate = (tabs: Tabs, id: string): Tabs => (tabs.list.some((t) => t.id === id) ? { ...tabs, active: id } : tabs);

/** How the page got to where it is: a new place, the same spot swapped, or the browser going back or forward. */
export type Arrival = 'PUSH' | 'REPLACE' | 'POP';

/** The page is now at `path`: the front tab remembers it. */
export function visit(tabs: Tabs, path: string, arrival: Arrival): Tabs {
  const tab = activeTab(tabs);
  if (pathOf(tab) === path) return tabs;
  return change(tabs, (t) => {
    if (arrival === 'REPLACE') return { ...t, entries: t.entries.map((e, i) => (i === t.at ? path : e)) };
    if (arrival === 'POP' && t.entries[t.at - 1] === path) return { ...t, at: t.at - 1 };
    if (arrival === 'POP' && t.entries[t.at + 1] === path) return { ...t, at: t.at + 1 };
    const entries = [...t.entries.slice(0, t.at + 1), path].slice(-DEPTH);
    return { ...t, entries, at: entries.length - 1 };
  });
}

export const canStep = (tab: Tab, by: -1 | 1): boolean => tab.at + by >= 0 && tab.at + by < tab.entries.length;
export const step = (tabs: Tabs, by: -1 | 1): Tabs => (canStep(activeTab(tabs), by) ? change(tabs, (t) => ({ ...t, at: t.at + by })) : tabs);

/** Tabs read back from storage, or null when they can't be used. */
export function validTabs(value: unknown): Tabs | null {
  const tabs = value as Partial<Tabs> | null;
  const okTab = (t: Partial<Tab>) => typeof t?.id === 'string' && Array.isArray(t.entries) && t.entries.length > 0
    && t.entries.every((e) => typeof e === 'string' && e.startsWith('/')) && Number.isInteger(t.at) && (t.at as number) >= 0 && (t.at as number) < t.entries.length;
  if (!tabs || !Array.isArray(tabs.list) || !tabs.list.length || !tabs.list.every(okTab)) return null;
  return tabs.list.some((t) => t.id === tabs.active) ? (tabs as Tabs) : { list: tabs.list, active: tabs.list[0].id };
}
