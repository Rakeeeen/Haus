import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/data/firebase';
import type { NoticeKind } from '@/domain/notices';

/** The public half of the push keys (worker/README.md). Without it this site can't ask a browser for notifications. */
const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
const COL = 'push_subscriptions';

export type PushSupport = 'no' | 'install-first' | 'yes';

/** Whether this browser can be told things while Haus is closed. An iPhone can only once Haus is on its Home Screen. */
export function pushSupport(): PushSupport {
  if (!PUBLIC_KEY || !('serviceWorker' in navigator)) return 'no';
  const waiting = /iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches;
  if ('PushManager' in window && 'Notification' in window) return 'yes';
  return waiting ? 'install-first' : 'no';
}

const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function idOf(endpoint: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(hash).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

const current = async () => (await navigator.serviceWorker.getRegistration('/sw.js'))?.pushManager.getSubscription() ?? null;

export const isPushOn = async (): Promise<boolean> => pushSupport() === 'yes' && Notification.permission === 'granted' && (await current()) !== null;

/** Writes this device's subscription and what it wants kept quiet, for the Worker to send to. */
async function save(subscription: PushSubscription, off: readonly NoticeKind[]) {
  const uid = auth.currentUser?.uid;
  const { endpoint, keys } = subscription.toJSON();
  if (!uid || !endpoint || !keys) return;
  await setDoc(doc(db, COL, await idOf(endpoint)), { uid, endpoint, p256dh: keys.p256dh, auth: keys.auth, off: [...off], updatedAt: new Date().toISOString() });
}

/** Asks the browser, and remembers this device. False when the person said no. */
export async function turnPushOn(off: readonly NoticeKind[]): Promise<boolean> {
  if (pushSupport() !== 'yes' || (await Notification.requestPermission()) !== 'granted') return false;
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY!) });
  await save(subscription, off);
  return true;
}

export async function turnPushOff(): Promise<void> {
  const subscription = await current();
  if (!subscription) return;
  await deleteDoc(doc(db, COL, await idOf(subscription.endpoint)));
  await subscription.unsubscribe();
}

/** The kinds changed: say so for this device, if it is subscribed. */
export async function keepPushKinds(off: readonly NoticeKind[]): Promise<void> {
  const subscription = await current();
  if (subscription) await save(subscription, off);
}
