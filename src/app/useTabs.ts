import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { NAME } from '@/constants/brand';
import { activate, activeTab, canStep, closeOthers, closeTab, moveTab, openTab, pathOf, step, togglePin, visit, type Tabs } from '@/domain/tabs';
import { screenIcon, screenName } from '@/app/screens';
import { nameTab, newTabId, reopenClosedTab, setTabs, tabsState, useTabs } from '@/lib/tabsStore';
import { closeWindow } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

/** Whether a key meant for a tab was pressed while writing: the field keeps it. */
const inField = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest('input, textarea, [contenteditable="true"]');

/** ⌘T a new tab, ⌘W close it, ⌘⇧T the last closed one back, ⌘1…9 go to one. (A browser keeps these for itself; they work in the Mac app.) */
function useTabKeys(open: (path: string) => void, close: (id: string) => void, select: (id: string) => void, reopen: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      if (e.shiftKey) { if (e.code === 'KeyT') { e.preventDefault(); reopen(); } return; }
      const { tabs } = tabsState();
      if (e.code === 'KeyT') open('/');
      else if (e.code === 'KeyW') { if (tabs.list.length > 1) close(tabs.active); else closeWindow(); }
      else if (/^Digit[1-9]$/.test(e.code) && !inField(e.target)) { const tab = tabs.list[Number(e.code.slice(-1)) - 1]; if (tab) select(tab.id); }
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, select, reopen]);
}

/** Ties the tabs to the router: the address is the front tab's place, and each screen's own title names it. */
export function useTabBar() {
  const { tabs, titles } = useTabs();
  const { pathname } = useLocation();
  const arrival = useNavigationType();
  const navigate = useNavigate();

  // Opened at the front door, Haus goes back to where the front tab was left; a link to somewhere else is followed. Decided
  // once, and held until the page gets there, so the door itself is never remembered as a place visited.
  const restoreTo = useRef<string | null | undefined>(undefined);
  if (restoreTo.current === undefined) {
    const left = pathOf(activeTab(tabsState().tabs));
    restoreTo.current = pathname === '/' && left !== '/' ? left : null;
  }
  useEffect(() => {
    if (!restoreTo.current) setTabs((t) => visit(t, pathname, arrival));
    else if (pathname === restoreTo.current) restoreTo.current = null;
    else navigate(restoreTo.current, { replace: true });
  }, [pathname, arrival, navigate]);

  // A screen names itself in the window's title ("Haus — Water"); that name belongs to the place now on show.
  useEffect(() => {
    const title = document.querySelector('title');
    if (!title) return undefined;
    const observer = new MutationObserver(() => {
      const name = document.title.replace(`${NAME} — `, '');
      nameTab(pathOf(activeTab(tabsState().tabs)), name === NAME ? tr('Home') : name);
    });
    observer.observe(title, { childList: true });
    return () => observer.disconnect();
  }, []);

  /** Changes the tabs and goes where the front one now stands. */
  const show = useCallback((change: (t: Tabs) => Tabs) => {
    setTabs(change);
    const path = pathOf(activeTab(tabsState().tabs));
    if (path !== window.location.hash.replace(/^#/, '')) navigate(path, { replace: true });
  }, [navigate]);

  const open = useCallback((path: string) => show((t) => openTab(t, path, newTabId())), [show]);
  const close = useCallback((id: string) => show((t) => closeTab(t, id)), [show]);
  const select = useCallback((id: string) => show((t) => activate(t, id)), [show]);
  const reopen = useCallback(() => {
    if (!reopenClosedTab()) return;
    navigate(pathOf(activeTab(tabsState().tabs)), { replace: true });
  }, [navigate]);
  useTabKeys(open, close, select, reopen);

  const front = activeTab(tabs);
  return {
    tabs: tabs.list.map((tab) => ({ id: tab.id, title: titles[pathOf(tab)] ?? screenName(pathOf(tab)), icon: screenIcon(pathOf(tab)), pinned: !!tab.pinned })),
    active: front.id,
    canBack: canStep(front, -1),
    canForward: canStep(front, 1),
    open, close, select,
    pin: (id: string) => setTabs((t) => togglePin(t, id)),
    move: (id: string, index: number) => setTabs((t) => moveTab(t, id, index)),
    closeOthers: (id: string) => show((t) => closeOthers(t, id)),
    stepBy: (by: -1 | 1) => show((t) => step(t, by)),
  };
}
