import { setDoc, type DocumentReference, type DocumentSnapshot } from 'firebase/firestore';
import { onStopAllSharedDocs, reopenSharedDocs, watchDoc } from '@/data/sharedDoc';
import { scopedDoc, storageKey, writeStored } from '@/data/dataScope';
import { dropHeld, heldKeys, heldSteps, hold } from '@/data/heldStore';
import { reportCrash } from '@/data/reportCrash';
import { replayHeld, WATER_COUNTS } from '@/domain/heldChange';
import { WATER_GOAL_KEY, waterGoalOf } from '@/domain/water';
import { same } from '@/domain/mergeChange';
import { sameKind, wrongKind } from '@/domain/storedKind';
import { withoutUndefined } from '@/domain/withoutUndefined';

/**
 * One synced value, shared by every part of the app that uses it.
 *
 * The rule that keeps devices from wiping each other: **nothing is written until the server has said what is saved now.**
 * A device opens with the copy it kept from last time (it may be days old — a phone). A change made before the server answers
 * is shown at once but held, then applied to the server's value and only then written. The same holds after the device has
 * slept or lost the network: it asks again before it writes. What is held is kept on the device (data/heldStore), so a
 * change made with no network is still sent after the app was closed — on top of what the server holds by then, never blind.
 */

/** A change: the new value from the one it is applied to. */
type Op = (current: unknown) => unknown;
interface SyncedState { value: unknown; ready: boolean }

export interface SyncedValue {
  subscribe: (listener: () => void) => () => void;
  getState: () => SyncedState;
  set: (next: unknown, fallback: unknown) => Promise<void>;
}

/**
 * A pause in this page's own clock longer than this means it was asleep, and may have missed what was saved meanwhile.
 * (A hidden tab's timers still fire at least once a minute, so a longer gap is a real sleep.)
 */
const SLEPT_AFTER_MS = 90_000;
/** A phone freezes a page the moment it leaves the screen: away for even this long, it asks the server again. */
const PHONE_AWAY_MS = 3_000;
const BEAT_MS = 5_000;

interface Entry extends SyncedValue { watch: () => void; forgetServer: () => void }

const entries = new Map<string, Entry>();
let lastAwake = Date.now();
let beat: ReturnType<typeof setInterval> | null = null;

/** If the page has just woken from a sleep, every value waits for the server again before anything is written. */
export function noticeSleep(now: number = Date.now()): void {
  const gap = now - lastAwake;
  lastAwake = now;
  if (gap >= SLEPT_AFTER_MS) askServerAgain();
}

/** Every value waits for the server's answer again, and each listener is opened afresh to get it. */
function askServerAgain(): void {
  entries.forEach((entry) => entry.forgetServer());
  reopenSharedDocs();
}

let hiddenAt: number | null = null;

/** The page left the screen, or came back to it. */
export function noticeVisibility(hidden: boolean, touch: boolean, now: number = Date.now()): void {
  if (hidden) { hiddenAt = now; noticeSleep(now); return; }
  const away = hiddenAt === null ? 0 : now - hiddenAt;
  hiddenAt = null;
  if (touch && away >= PHONE_AWAY_MS) { lastAwake = now; askServerAgain(); return; }
  noticeSleep(now);
}

const isTouch = () => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

function startBeat(): void {
  if (beat || typeof document === 'undefined') return;
  lastAwake = Date.now();
  beat = setInterval(() => noticeSleep(), BEAT_MS);
  document.addEventListener('visibilitychange', () => noticeVisibility(document.visibilityState === 'hidden', isTouch()));
  // A page brought back whole from the browser's back-forward store has heard nothing since it left.
  window.addEventListener('pageshow', (event) => { if (event.persisted) askServerAgain(); });
  window.addEventListener('offline', () => entries.forEach((entry) => entry.forgetServer()));
  window.addEventListener('online', () => reopenSharedDocs());
}

onStopAllSharedDocs(() => {
  entries.clear();
  if (beat) clearInterval(beat);
  beat = null;
});

function readLocal(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(storageKey(key));
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// audit-disable-line fn-size — one value's life with the server: its steps share the held change and the confirmed state
function createEntry(key: string, ref: DocumentReference | null): Entry {
  const localKey = storageKey(key);
  const stampKey = `${localKey}_updatedAt`;
  const listeners = new Set<() => void>();
  let state: SyncedState = { value: readLocal(key), ready: ref === null };
  /** The server has answered since the page opened or woke. */
  let confirmed = false;
  /** The document is known to be saved: only then is a write of the same value skipped. */
  let exists = false;
  let watching = false;

  const publish = (value: unknown, ready: boolean = state.ready) => {
    if (value === state.value && ready === state.ready) return;
    state = { value, ready };
    listeners.forEach((listener) => listener());
  };

  /** Local first, then Firestore. */
  const write = async (value: unknown) => {
    const at = new Date().toISOString();
    // An `undefined` anywhere makes Firestore refuse the whole write: the screen would show the change, then the old value would
    // come back from the server.
    value = withoutUndefined(value);
    writeStored(key, value, at);
    publish(value);
    if (!ref) return;
    try {
      await setDoc(ref, { value, updatedAt: at });
      exists = true;
    } catch (error) {
      console.error('Firestore Sync Error:', error);
      reportCrash(error, `Write of ${key} failed`);
    }
  };

  const take = (value: unknown, updatedAt: string | undefined) => {
    window.localStorage.setItem(localKey, JSON.stringify(value));
    if (updatedAt) window.localStorage.setItem(stampKey, updatedAt);
    // The same value again (the server confirming the copy kept here) keeps its identity, so nothing re-renders for it.
    publish(same(value, state.value) ? state.value : value);
  };

  const onSnapshot = (snap: DocumentSnapshot) => {
    const saved = snap.exists() ? (snap.data() as { value: unknown; updatedAt?: string }) : null;
    const fromCache = snap.metadata?.fromCache === true;
    if (saved) exists = true;

    if (fromCache) {
      // The server has stopped answering (no network): what is changed from here on waits for it, like at the start.
      if (confirmed) { confirmed = false; publish(state.value, false); }
      // The copy Firestore keeps here: enough to paint with, never enough to write from.
      if (!saved || heldSteps(key).length) return;
      const localAt = window.localStorage.getItem(stampKey);
      if (!localAt || !saved.updatedAt || Date.parse(saved.updatedAt) >= Date.parse(localAt)) take(saved.value, saved.updatedAt);
      return;
    }

    confirmed = true;
    const steps = heldSteps(key);
    // A change waiting is never applied over a saved value of another kind: both stay as they are.
    if (steps.length && saved && !sameKind(saved.value, steps[0].before)) {
      reportCrash(new Error(wrongKind(key, saved.value, steps[0].before)), 'Change kept waiting');
    } else if (steps.length) {
      const most = WATER_COUNTS.includes(key) ? waterGoalOf(readLocal(WATER_GOAL_KEY)) : undefined;
      const next = replayHeld(steps, saved ? saved.value : steps[0].before, most);
      dropHeld(key);
      publish(state.value, true);
      if (saved && same(next, saved.value)) take(saved.value, saved.updatedAt);
      else void write(next);
      return;
    }
    if (saved) take(saved.value, saved.updatedAt);
    publish(state.value, true);
  };

  const entry: Entry = {
    watch() {
      if (watching || !ref) return;
      watching = true;
      startBeat();
      watchDoc(ref, onSnapshot, (error) => console.warn('Firestore Listen Error:', error));
    },
    forgetServer() {
      if (!ref) return;
      confirmed = false;
      publish(state.value, false);
    },
    subscribe(listener) {
      listeners.add(listener);
      entry.watch();
      return () => { listeners.delete(listener); };
    },
    getState: () => state,
    async set(next, fallback) {
      noticeSleep();
      entry.watch();
      if (ref && typeof navigator !== 'undefined' && navigator.onLine === false) entry.forgetServer();
      const before = state.value === undefined ? fallback : state.value;
      // What is saved isn't what this name holds: writing would destroy it (docs/QUALITY.md, 7).
      if (!sameKind(before, fallback)) return reportCrash(new Error(wrongKind(key, before, fallback)), 'Write refused');
      const after = typeof next === 'function' ? (next as Op)(before) : next;
      if (!ref) { await write(after); return; }
      if (confirmed) {
        // Nothing new to say: no write (and no read for every other screen that listens).
        if (exists && same(after, before)) return;
        await write(after);
        return;
      }
      if (!same(after, before)) hold(key, { before, after, counted: typeof next === 'function' });
      window.localStorage.setItem(localKey, JSON.stringify(after));
      publish(after);
    },
  };
  return entry;
}

/**
 * Whether what this page holds for `key` is the server's, right now. For the writes the app repeats by itself (a heartbeat):
 * when it isn't, they are skipped, not held — held, one would be applied over whatever another device did meanwhile.
 */
export function isCurrent(key: string, ref: DocumentReference | null): boolean {
  noticeSleep();
  return syncedValue(key, ref).getState().ready;
}

/** The shared value for `key`, saved at `ref` (null: this person has no Firestore access, so it is the local copy alone). */
export function syncedValue(key: string, ref: DocumentReference | null): SyncedValue {
  const id = ref ? ref.path : `local:${storageKey(key)}`;
  let entry = entries.get(`${id}|${storageKey(key)}`);
  if (!entry) {
    entry = createEntry(key, ref);
    entries.set(`${id}|${storageKey(key)}`, entry);
  }
  return entry;
}

const nothing = () => {};
/** Opens every value that has a change waiting, so it is sent even if no screen showing it is opened this time. */
export function resumeHeld(): void {
  heldKeys().forEach((key) => syncedValue(key, scopedDoc(key)).subscribe(nothing));
}

