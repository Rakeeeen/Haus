// The sessions waiting for the server, kept on this device and shared by every part of the app (SPEC 6.17).
import { useSyncExternalStore } from 'react';
import { storageKey } from '@/data/dataScope';
import type { FinishedSession } from '@/domain/focus/session';

const KEY = 'pomodoro_pending';
const listeners = new Set<() => void>();
let read: { raw: string | null; sessions: FinishedSession[] } = { raw: null, sessions: [] };

/** The same list until what is kept changes, as React asks of a store. */
export function pendingSessions(): FinishedSession[] {
  const raw = window.localStorage.getItem(storageKey(KEY));
  if (raw !== read.raw) {
    try { read = { raw, sessions: raw ? (JSON.parse(raw) as FinishedSession[]) : [] }; } catch { read = { raw, sessions: [] }; }
  }
  return read.sessions;
}

function keep(sessions: FinishedSession[]): void {
  if (sessions.length) window.localStorage.setItem(storageKey(KEY), JSON.stringify(sessions));
  else window.localStorage.removeItem(storageKey(KEY));
  listeners.forEach((listener) => listener());
}

export const keepForLater = (session: FinishedSession): void => keep([...pendingSessions(), session]);
export const forgetPending = (session: FinishedSession): void => keep(pendingSessions().filter((s) => s.entry.id !== session.entry.id || s.notification.id !== session.notification.id));

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const usePendingSessions = (): FinishedSession[] => useSyncExternalStore(subscribe, pendingSessions);
