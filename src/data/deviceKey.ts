// This device's key to the money (SPEC 3.7): a private key behind the fingerprint that never leaves it. In a browser it
// is a passkey; the Mac app has none, so it keeps a key in the Secure Enclave (desktop/chrome/native/key.swift). Both
// sign the Worker's challenge; only the public half and the signatures travel.
import { toBase64Url, fromBase64Url } from '@/lib/base64url';
import { deviceName } from '@/domain/deviceName';
import { passkeysFor, type MoneyKey } from '@/domain/moneyLock';
import { desktopCall, isDesktopApp } from '@/lib/desktopShell';

const MINE = 'money_key_id';

/** What signing a challenge gives back, as the Worker reads it. */
export interface Signed {
  id: string;
  challenge: string;
  proof: Record<string, string>;
}

export interface NewKey extends Signed {
  kind: MoneyKey['kind'];
  publicKey: string;
  rpId: string;
  name: string;
}

/** The Mac app's answer: a key's public half and, when asked to sign, its signature; `cancelled` when the finger said no. */
interface MacAnswer { id?: string; publicKey?: string; signature?: string; cancelled?: boolean }

const mac = (command: string, args?: Record<string, unknown>) => desktopCall<MacAnswer | null>(command, args);
const name = () => deviceName(navigator.userAgent, isDesktopApp());
const challengeBytes = (challenge: string) => new TextEncoder().encode(challenge);

/** The finger said no, or the device would not ask; its message is the device's own word for it. */
export class Cancelled extends Error {}
/** An app too old to hold a key: it has to update before it can open locked money. */
export class AppTooOld extends Error {}

/**
 * Which of `keys` this device can sign with. `knownOnly`: only one it has used before, not one that may have synced here
 * (offering a passkey the device lacks brings up the browser's "use another device", no place for that at the door).
 */
export async function keysHere(keys: readonly MoneyKey[], knownOnly = false): Promise<string[]> {
  if (!isDesktopApp()) {
    const mine = window.localStorage.getItem(MINE);
    return knownOnly && !mine ? [] : passkeysFor(keys, window.location.hostname, mine);
  }
  const mine = await mac('money_key').catch(() => null /* an older app holds no key */);
  return keys.filter((k) => k.kind === 'mac' && k.id === mine?.id).map((k) => k.id);
}

/** Makes this device's key, proven by `challenge`. */
export async function newKey(user: { uid: string; email: string | null }, challenge: string): Promise<NewKey> {
  if (isDesktopApp()) {
    const made = await mac('money_key_new', { challenge, reason: 'lock your money' }).catch(() => { throw new AppTooOld(); });
    if (made?.cancelled) throw new Cancelled();
    if (!made?.id || !made.publicKey || !made.signature) throw new Error('No key');
    return { id: made.id, kind: 'mac', publicKey: made.publicKey, rpId: '', name: name(), challenge, proof: { signature: made.signature } };
  }
  const rpId = window.location.hostname;
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: challengeBytes(challenge),
      rp: { name: 'Haus', id: rpId },
      // Its own "user", so it sits beside the screen lock's passkey instead of replacing it.
      user: { id: new TextEncoder().encode(`${user.uid}:money`), name: `${user.email ?? user.uid} (money)`, displayName: 'Haus · money' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60_000,
    },
  }).catch((error) => { throw (error as { name?: string }).name === 'NotAllowedError' ? new Cancelled((error as Error).message) : error; }) as PublicKeyCredential;
  const response = credential.response as AuthenticatorAttestationResponse;
  const publicKey = response.getPublicKey();
  if (!publicKey) throw new Error('No public key');
  return {
    id: toBase64Url(credential.rawId), kind: 'passkey', publicKey: toBase64Url(publicKey), rpId, name: name(), challenge,
    proof: { clientDataJSON: toBase64Url(response.clientDataJSON), authenticatorData: toBase64Url(response.getAuthenticatorData()) },
  };
}

/** Asks for the fingerprint and signs `challenge` with one of `ids`. */
export async function signWith(ids: readonly string[], challenge: string, reason: string): Promise<Signed> {
  if (isDesktopApp()) {
    const signed = await mac('money_sign', { challenge, reason });
    if (signed?.cancelled) throw new Cancelled();
    if (!signed?.id || !signed.signature) throw new Error('No signature');
    return { id: signed.id, challenge, proof: { signature: signed.signature } };
  }
  const credential = await navigator.credentials.get({
    publicKey: {
      challenge: challengeBytes(challenge),
      allowCredentials: ids.map((id) => ({ id: fromBase64Url(id), type: 'public-key' as const, transports: ['internal', 'hybrid'] as AuthenticatorTransport[] })),
      userVerification: 'required',
      timeout: 60_000,
    },
  }).catch((error) => { throw (error as { name?: string }).name === 'NotAllowedError' ? new Cancelled((error as Error).message) : error; }) as PublicKeyCredential;
  const response = credential.response as AuthenticatorAssertionResponse;
  return {
    id: toBase64Url(credential.rawId), challenge,
    proof: { clientDataJSON: toBase64Url(response.clientDataJSON), authenticatorData: toBase64Url(response.authenticatorData), signature: toBase64Url(response.signature) },
  };
}

/** Remembers which passkey is this browser's, so it is the one offered next time, and used again instead of a new one. */
export const rememberKey = (id: string): void => { if (!isDesktopApp()) window.localStorage.setItem(MINE, id); };
/** For one that wouldn't sign: it may be gone from the device, so the next registering makes a new one in its place. */
export const forgetKey = (): void => window.localStorage.removeItem(MINE);

/** The id of the key this very device made, if it remembers one. */
export async function myKeyId(): Promise<string | null> {
  if (!isDesktopApp()) return window.localStorage.getItem(MINE);
  return (await mac('money_key').catch(() => null /* an older app holds no key */))?.id ?? null;
}
