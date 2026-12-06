import { useSyncExternalStore } from 'react';

/**
 * What the back / forward swipe looks like right now (`ui/useHistorySwipe` writes it, `ui/HistorySwipeArrow` draws it): which
 * way the fingers pull, how far toward going (0 to 1: 1 is far enough), and whether the swipe is over.
 */
export interface HistorySwipeView {
  way: 'back' | 'forward' | null;
  /** 0 to 1: how far the fingers have pulled toward the distance that counts. */
  amount: number;
  /** The fingers are down and moving, or the swipe has ended (the arrow then leaves). */
  phase: 'pulling' | 'ended';
  /** Ended and gone: the arrow leaves as a success. */
  went: boolean;
}

/** How long the arrow takes to leave (`ui/HistorySwipeArrow`'s transition, with a little to spare). */
const LEAVE_MS = 300;

const IDLE: HistorySwipeView = { way: null, amount: 0, phase: 'ended', went: false };

let view: HistorySwipeView = IDLE;
const listeners = new Set<() => void>();

function set(next: HistorySwipeView) {
  view = next;
  listeners.forEach((listener) => listener());
}

/** The fingers pull `travelled` wheel px (negative: back) of the `needed` that counts. */
export function pullSwipe(travelled: number, needed: number): void {
  const way = travelled < 0 ? 'back' : 'forward';
  set({ way, amount: Math.min(1, Math.abs(travelled) / needed), phase: 'pulling', went: false });
}

/** The swipe is over: the arrow leaves (`went`: it counted, and the page has moved). */
export function endSwipe(went: boolean): void {
  if (view.way === null) return;
  const ended: HistorySwipeView = { ...view, amount: went ? 1 : view.amount, phase: 'ended', went };
  set(ended);
  // After the arrow has left, take it out of the page (unless a new swipe has begun since).
  window.setTimeout(() => { if (view === ended) clearSwipe(); }, LEAVE_MS);
}

/** Nothing is showing. */
export function clearSwipe(): void {
  if (view !== IDLE) set(IDLE);
}

export function useHistorySwipeView(): HistorySwipeView {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => view,
  );
}
