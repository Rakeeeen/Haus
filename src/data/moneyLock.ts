// The money's lock (SPEC 3.7): read from `money_lock/{uid}` (which only the Worker writes), changed by asking the Worker
// with a signature from this device's key.
import { useEffect, useState } from 'react';
import { doc, getDoc, Timestamp, type DocumentData } from 'firebase/firestore';
import { auth, db } from '@/data/firebase';
import { forgetKey, keysHere, myKeyId, newKey, rememberKey, signWith, type NewKey, type Signed } from '@/data/deviceKey';
import { reopenRefused, watchDoc } from '@/data/sharedDoc';
import { NO_LOCK, type MoneyKey, type MoneyLock } from '@/domain/moneyLock';
import { deviceName } from '@/domain/deviceName';
import { isDesktopApp } from '@/lib/desktopShell';
import { tr } from '@/lib/i18n';

const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;
/** A challenge is good for ten minutes; one older than this is asked for again. */
const CHALLENGE_KEPT_MS = 8 * 60_000;

export const moneyLockAvailable = (): boolean => !!WORKER_URL;

async function ask<T>(action: string, body: object = {}): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!WORKER_URL || !token) throw new Error('No Worker');
  const response = await fetch(`${WORKER_URL.replace(/\/+$/, '')}/lock/${action}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  // With the server's own word for why, so a report of it says which check refused.
  if (!response.ok) throw new Error(`Lock ${action} ${response.status}: ${(await response.json().catch(() => ({})) as { error?: string }).error ?? ''}`);
  return await response.json() as T;
}

/** When this sign-in was made: what an opening is tied to. */
const session = async (): Promise<string> => String((await auth.currentUser?.getIdTokenResult())?.claims.auth_time ?? '');

const lockOf = (data: DocumentData | undefined, signedIn: string): MoneyLock => {
  const until = data?.open?.[signedIn] as Timestamp | undefined;
  return { keys: data?.keys ?? [], pending: data?.pending ?? [], openUntil: until?.toMillis() ?? 0, known: data?.known ?? [] };
};

const lockDoc = () => doc(db, 'money_lock', auth.currentUser!.uid);

/** The lock as it stands, once. */
export async function readMoneyLock(): Promise<MoneyLock> {
  return lockOf((await getDoc(lockDoc())).data(), await session());
}

/**
 * The lock, live; `checked` once the server itself has answered (a copy kept here may be old, so nothing is shut on its
 * word). It looks again when an opening runs out.
 */
export function useMoneyLock(enabled = true): { lock: MoneyLock; checked: boolean } {
  const [state, setState] = useState({ lock: NO_LOCK, checked: false });
  const [, tick] = useState(0);

  useEffect(() => {
    if (!enabled || !auth.currentUser) return undefined;
    let stop = () => {};
    let gone = false;
    void session().then((signedIn) => {
      if (gone) return;
      stop = watchDoc(lockDoc(), (snap) => setState({ lock: lockOf(snap.data(), signedIn), checked: !snap.metadata.fromCache }),
        (error) => console.warn('Money lock listen error:', error));
    });
    return () => { gone = true; stop(); };
  }, [enabled]);

  const { openUntil } = state.lock;
  useEffect(() => {
    const left = openUntil - Date.now();
    if (left <= 0) return undefined;
    const timer = window.setTimeout(() => tick((n) => n + 1), Math.min(left + 1000, 2 ** 30));
    return () => window.clearTimeout(timer);
  }, [openUntil]);

  return state;
}

interface ThisDevice {
  /** It has a key, or may have one synced to it, that could sign. */
  holds: boolean;
  /** The key this very device made is waiting to be let in: it can never say yes to itself. */
  waiting: boolean;
  known: boolean;
}

/** What this device is to the lock. */
export function useThisDevice(lock: MoneyLock): ThisDevice {
  const [state, setState] = useState<{ holds: boolean; mine: string | null; known: boolean }>({ holds: false, mine: null, known: false });
  useEffect(() => {
    void Promise.all([keysHere(lock.keys), myKeyId()]).then(([held, mine]) => setState({ holds: held.length > 0, mine, known: true }));
  }, [lock.keys, lock.pending]);
  return { holds: state.holds, known: state.known, waiting: lock.pending.some((k) => k.id === state.mine) };
}

/** What a signature is for: opening the money, or changing the lock. One given for the first can't do the second. */
type Use = 'open' | 'change';
const waiting: Partial<Record<Use, { challenge: Promise<string>; at: number }>> = {};

/**
 * Fetched ahead, so the fingerprint is asked straight from the press: Safari may refuse to show Face ID once the press has
 * had to wait for the server. So there is always one ready for the next press.
 */
export function prepareChallenge(use: Use = 'open'): Promise<string> {
  let ready = waiting[use];
  if (!ready || Date.now() - ready.at > CHALLENGE_KEPT_MS) {
    const challenge = ask<{ challenge: string }>('challenge', { use }).then((answer) => answer.challenge);
    ready = waiting[use] = { challenge, at: Date.now() };
    challenge.catch(() => { delete waiting[use]; });
  }
  return ready.challenge;
}

/** Gets the next one ready; a failure is met again, and said, at the press. */
const readyNext = (use: Use) => { void prepareChallenge(use).catch(() => { /* asked again at the press */ }); };

const takeChallenge = async (use: Use = 'open') => {
  const challenge = await prepareChallenge(use);
  delete waiting[use];
  readyNext(use);
  return challenge;
};

// Back to the screen after a while: what was ready may have run out.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') (Object.keys(waiting) as Use[]).forEach(readyNext);
  });
}

/** Hands the Worker a signature; the money then reads again. */
export async function sendOpening(signed: Signed): Promise<void> {
  await ask('open', signed);
  rememberKey(signed.id);
  reopenRefused();
}

/** Asks for the fingerprint and signs, to open the money; `ids` are this device's keys. */
export const signForMoney = async (ids: readonly string[], reason: string): Promise<Signed> => signWith(ids, await takeChallenge(), reason);

/** Opens the money from this device; false if it holds no key that could. */
export async function openMoney(lock: MoneyLock, reason: string): Promise<boolean> {
  const ids = await keysHere(lock.keys);
  if (!ids.length) return false;
  await sendOpening(await signForMoney(ids, reason));
  return true;
}

/** The passkey this device had before the lock went off, signing again: no second one is made. */
async function sameKeyAgain(old: MoneyKey): Promise<NewKey> {
  // A passkey's prompt takes no words of ours.
  const signed = await signForMoney([old.id], '');
  return { ...signed, kind: 'passkey', publicKey: old.publicKey, rpId: old.rpId, name: deviceName(navigator.userAgent, isDesktopApp()) };
}

/**
 * Lets this device in: with the key it remembers making, wherever the lock has it, else with a new one. The first key locks
 * the money; a later one waits for a yes.
 */
export async function addThisDevice(lock: MoneyLock): Promise<'open' | 'pending'> {
  const mine = await myKeyId();
  if (lock.pending.some((k) => k.id === mine)) return 'pending';
  try {
    if (lock.keys.some((k) => k.id === mine)) {
      await sendOpening(await signForMoney([mine!], tr('open your money')));
      return 'open';
    }
    const old = lock.known.find((k) => k.id === mine && k.rpId === window.location.hostname);
    const key = old ? await sameKeyAgain(old) : await newKey(auth.currentUser!, await takeChallenge());
    const { state } = await ask<{ state: 'open' | 'pending' }>('enroll', key);
    rememberKey(key.id);
    if (state === 'open') reopenRefused();
    return state;
  } catch (error) {
    if (mine) forgetKey();
    throw error;
  }
}

/** A change to the lock, signed for by the finger now: an opening made earlier is not enough (SPEC 3.7). */
async function change(lock: MoneyLock, action: string, body: object = {}): Promise<void> {
  const ids = await keysHere(lock.keys);
  if (!ids.length) throw new Error('No key here');
  const signed = await signWith(ids, await takeChallenge('change'), tr('change your money lock'));
  await ask(action, { ...body, signed });
  rememberKey(signed.id);
}

export const letIn = (lock: MoneyLock, id: string): Promise<void> => change(lock, 'answer', { id, approve: true });
export const turnAway = (id: string): Promise<unknown> => ask('answer', { id, approve: false });
export const removeDevice = (lock: MoneyLock, id: string): Promise<void> => change(lock, 'remove', { id });
export async function unlockForGood(lock: MoneyLock): Promise<void> {
  await change(lock, 'off');
  reopenRefused();
}
