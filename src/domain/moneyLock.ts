/**
 * The money's lock as the app sees it (SPEC 3.7). The Worker keeps it (worker/src/moneyLock.js) and firestore.rules
 * enforce it; this only decides what to show.
 */

export interface MoneyKey {
  id: string;
  kind: 'passkey' | 'mac';
  /** The website a passkey belongs to; empty for the Mac app's key. */
  rpId: string;
  name: string;
  addedAt: string;
}

/** The lock for this sign-in: the devices that open it, those asking to, and until when this one is open. */
export interface MoneyLock {
  keys: MoneyKey[];
  pending: MoneyKey[];
  openUntil: number;
}

export const NO_LOCK: MoneyLock = { keys: [], pending: [], openUntil: 0 };

export type LockState = 'off' | 'open' | 'locked';

export const lockState = (lock: MoneyLock, now: number = Date.now()): LockState => {
  if (!lock.keys.length) return 'off';
  return lock.openUntil > now ? 'open' : 'locked';
};

/**
 * The passkeys to offer on `host`: the one this browser is known to hold, else any made for this website (one synced from
 * another Apple device may well be here).
 */
export function passkeysFor(keys: readonly MoneyKey[], host: string, mine: string | null): string[] {
  const here = keys.filter((k) => k.kind === 'passkey' && k.rpId === host).map((k) => k.id);
  return mine && here.includes(mine) ? [mine] : here;
}

/** What a device is called in the list of those that open the money. */
export function deviceName(userAgent: string, macApp: boolean): string {
  if (macApp) return 'Mac · Haus';
  const system = /iPhone/.test(userAgent) ? 'iPhone' : /iPad/.test(userAgent) ? 'iPad' : /Android/.test(userAgent) ? 'Android'
    : /Macintosh/.test(userAgent) ? 'Mac' : /Windows/.test(userAgent) ? 'Windows' : 'Linux';
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /Chrome|CriOS/.test(userAgent) ? 'Chrome' : /Firefox|FxiOS/.test(userAgent) ? 'Firefox' : 'Safari';
  return `${system} · ${browser}`;
}
