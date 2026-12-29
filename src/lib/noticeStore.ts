import { useSyncExternalStore } from 'react';
import type { Notice, NoticeKind } from '@/domain/notices';

/** What this device has been told, what it has already said, and which kinds it was asked to keep quiet about. */
export interface ToldNotice extends Notice { at: number; read: boolean }
export interface NoticeState {
  list: ToldNotice[];
  off: NoticeKind[];
  /** No sound on this device. */
  muted: boolean;
  said: string[];
}

const KEY = 'haus.notices';
const LISTED = 50;
const REMEMBERED = 400;
const EMPTY: NoticeState = { list: [], off: [], said: [], muted: false };

let state: NoticeState | null = null;
const listeners = new Set<() => void>();

function load(): NoticeState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<NoticeState> | null;
    return saved && Array.isArray(saved.list) && Array.isArray(saved.said) ? { ...EMPTY, ...saved } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export const noticeState = (): NoticeState => (state ??= load());

function publish(next: NoticeState) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage can be off: they just aren't kept */ }
  listeners.forEach((listener) => listener());
}

/** Another window wrote the list or a switch: what this one holds is old, and writing it back would undo that. */
export function noticesChangedElsewhere(): void {
  state = null;
  listeners.forEach((listener) => listener());
}

/** Keeps what is new and wanted, and hands it back so it can be shown and heard. */
export function tell(notices: readonly Notice[], now: number = Date.now()): ToldNotice[] {
  const { list, off, said, muted } = noticeState();
  const fresh = notices.filter((n) => !said.includes(n.key) && !off.includes(n.kind)).map((n) => ({ ...n, at: now, read: false }));
  if (!fresh.length) return [];
  publish({ off, muted, list: [...fresh, ...list].slice(0, LISTED), said: [...said, ...fresh.map((n) => n.key)].slice(-REMEMBERED) });
  return fresh;
}

/** A notification asked for from the settings, to see and hear one: shown whatever is switched off, and not remembered as said. */
export function preview(notice: Notice, now: number = Date.now()): void {
  const current = noticeState();
  publish({ ...current, list: [{ ...notice, at: now, read: false }, ...current.list].slice(0, LISTED) });
}

export function setSound(on: boolean): void {
  publish({ ...noticeState(), muted: !on });
}

/** Marks as read what `where` picks out (everything, if it isn't said). */
export function markRead(where: (notice: ToldNotice) => boolean = () => true): void {
  const current = noticeState();
  if (current.list.some((n) => !n.read && where(n))) publish({ ...current, list: current.list.map((n) => (!n.read && where(n) ? { ...n, read: true } : n)) });
}

/** Empties the list of what was told before `at` (the day's Isha). What was said stays said. */
export function clearBefore(at: number): void {
  const current = noticeState();
  const list = current.list.filter((n) => n.at >= at);
  if (list.length !== current.list.length) publish({ ...current, list });
}

export function setKind(kind: NoticeKind, on: boolean): void {
  const current = noticeState();
  publish({ ...current, off: on ? current.off.filter((k) => k !== kind) : [...current.off.filter((k) => k !== kind), kind] });
}

/** What a watcher had seen when it last looked (null on this device's first look, when nothing is news). */
export function readMemory<T>(name: string): T | null {
  try { return JSON.parse(localStorage.getItem(`${KEY}.${name}`) ?? 'null') as T | null; } catch { return null; }
}

export function writeMemory(name: string, value: unknown): void {
  try { localStorage.setItem(`${KEY}.${name}`, JSON.stringify(value)); } catch { /* storage can be off */ }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useNotices = (): NoticeState => useSyncExternalStore(subscribe, noticeState);
