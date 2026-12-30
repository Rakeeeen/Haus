// The money's lock (SPEC 3.7): read from `money_lock/{uid}` (which only the Worker writes), changed by asking the Worker
// with a signature from this device's key.
import { useEffect, useState } from 'react';
import { doc, getDoc, Timestamp, type DocumentData } from 'firebase/firestore';
import { auth, db } from '@/data/firebase';
import { keysHere, newKey, rememberKey, signWith, type Signed } from '@/data/deviceKey';
import { reopenRefused, watchDoc } from '@/data/sharedDoc';
import { NO_LOCK, type MoneyLock } from '@/domain/moneyLock';

const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;
/** A challenge is good for ten minutes; one older than this is asked for again. */
const CHALLENGE_KEPT_MS = 8 * 60_000;

export const moneyLockAvailable = (): boolean => !!WORKER_URL;

async function ask<T>(action: string, body: object = {}): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!WORKER_URL || !token) throw new Error('No Worker');
  const response = await fetch(`${WORKER_URL.replace(/\/+$/, '')}/lock/${action}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`Lock ${response.status}`);
  return await response.json() as T;
}

/** When this sign-in was made: what an opening is tied to. */
const session = async (): Promise<string> => String((await auth.currentUser?.getIdTokenResult())?.claims.auth_time ?? '');

const lockOf = (data: DocumentData | undefined, signedIn: string): MoneyLock => {
  const until = data?.open?.[signedIn] as Timestamp | undefined;
  return { keys: data?.keys ?? [], pending: data?.pending ?? [], openUntil: until?.toMillis() ?? 0 };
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

let waiting: { challenge: Promise<string>; at: number } | null = null;

/** Fetched ahead, so the fingerprint is asked straight from the press (Safari wants that). */
export function prepareChallenge(): Promise<string> {
  if (!waiting || Date.now() - waiting.at > CHALLENGE_KEPT_MS) {
    const challenge = ask<{ challenge: string }>('challenge').then((answer) => answer.challenge);
    waiting = { challenge, at: Date.now() };
    challenge.catch(() => { waiting = null; });
  }
  return waiting.challenge;
}

const takeChallenge = async () => { const challenge = await prepareChallenge(); waiting = null; return challenge; };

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

/** Makes this device's key. The first one locks the money; a later one from a locked session waits for a yes. */
export async function addThisDevice(): Promise<'open' | 'pending'> {
  const user = auth.currentUser!;
  const key = await newKey(user, await takeChallenge());
  const { state } = await ask<{ state: 'open' | 'pending' }>('enroll', key);
  rememberKey(key.id);
  if (state === 'open') reopenRefused();
  return state;
}

export const answerDevice = (id: string, approve: boolean): Promise<unknown> => ask('answer', { id, approve });
export const removeDevice = (id: string): Promise<unknown> => ask('remove', { id });
export const unlockForGood = (): Promise<unknown> => ask('off');
