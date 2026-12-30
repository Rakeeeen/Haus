// The lock on Hamed's money that the server itself checks (SPEC 3.7). A device holds a private key behind its fingerprint
// (a passkey in a browser, a Secure Enclave key in the Mac app); here only the public half is kept. Signing a challenge of
// ours opens the money for that sign-in (`auth_time`) for a day: firestore.rules reads `money_lock/{uid}.open` and lets
// nothing of the money through otherwise. A stolen Google password signs in as a new session, which holds no key.
//
// money_lock/{uid} = { keys: [...], pending: [...], open: { "<auth_time>": until } }. Only this Worker writes it.

export const OPEN_FOR_MS = 24 * 3600_000;
const CHALLENGE_FOR_MS = 10 * 60_000;
const MOST_KEYS = 8;

const bytes = (text) => new TextEncoder().encode(text);
export const toBase64Url = (data) => btoa(String.fromCharCode(...new Uint8Array(data))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text) => Uint8Array.from(atob(String(text).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const sha256 = async (data) => new Uint8Array(await crypto.subtle.digest('SHA-256', data));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

async function mac(secret, text) {
  const key = await crypto.subtle.importKey('raw', await sha256(bytes(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toBase64Url(await crypto.subtle.sign('HMAC', key, bytes(text)));
}

/** Something only we could have made, for this person's sign-in, good for a few minutes. Nothing is stored. */
async function makeChallenge(secret, who, now = Date.now()) {
  const body = toBase64Url(bytes(JSON.stringify({ u: who.uid, a: who.authTime, e: now + CHALLENGE_FOR_MS, n: toBase64Url(crypto.getRandomValues(new Uint8Array(16))) })));
  return `${body}.${await mac(secret, body)}`;
}

async function isOurChallenge(secret, who, challenge, now) {
  const [body, seal] = String(challenge).split('.');
  if (!seal || !same(bytes(await mac(secret, body)), bytes(seal))) return false;
  try {
    const said = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    return said.u === who.uid && said.a === who.authTime && said.e > now;
  } catch {
    return false;
  }
}

/** A P-256 signature as browsers give it (DER) in the form WebCrypto checks (r then s, 32 bytes each). */
export function derToRaw(der) {
  let at = 2 + (der[1] & 0x80 ? der[1] & 0x7f : 0);
  const out = new Uint8Array(64);
  for (const half of [0, 32]) {
    if (der[at] !== 2) throw new Error('not a signature');
    const length = der[at + 1];
    let value = der.slice(at + 2, at + 2 + length);
    while (value.length > 32) value = value.slice(1);
    out.set(value, half + 32 - value.length);
    at += 2 + length;
  }
  return out;
}

const importKey = (publicKey) => crypto.subtle.importKey('spki', fromBase64Url(publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
const verify = async (publicKey, signature, data) => crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await importKey(publicKey), signature, data);

/** What the browser says it signed: ours, on our own site, for the passkey's own domain. */
function clientData(proof, type, challenge, rpId, origins) {
  const raw = fromBase64Url(proof.clientDataJSON);
  const said = JSON.parse(new TextDecoder().decode(raw));
  const host = new URL(said.origin).hostname;
  if (said.type !== type || said.challenge !== toBase64Url(bytes(challenge))) return null;
  if (!origins.test(said.origin) || (host !== rpId && !host.endsWith(`.${rpId}`))) return null;
  return raw;
}

/** The authenticator's record: made for this domain, with the person present and verified (fingerprint or passcode). */
async function authData(proof, rpId) {
  const data = fromBase64Url(proof.authenticatorData);
  if (data.length < 37 || !same(data.slice(0, 32), await sha256(bytes(rpId)))) return null;
  return (data[32] & 0x05) === 0x05 ? data : null;
}

/** Whether `proof` is this key signing our challenge now. */
async function proves(key, challenge, proof, origins) {
  try {
    if (key.kind === 'mac') return await verify(key.publicKey, fromBase64Url(proof.signature), bytes(challenge));
    const client = clientData(proof, 'webauthn.get', challenge, key.rpId, origins);
    const record = await authData(proof, key.rpId);
    if (!client || !record) return false;
    const signed = new Uint8Array([...record, ...(await sha256(client))]);
    return await verify(key.publicKey, derToRaw(fromBase64Url(proof.signature)), signed);
  } catch {
    return false;
  }
}

/** Whether a new key may be taken in: it reads as a P-256 key, and it was made (or has signed) for our challenge. */
async function isNewKey(key, challenge, proof, origins) {
  try {
    await importKey(key.publicKey);
    if (key.kind === 'mac') return await proves(key, challenge, proof, origins);
    return !!clientData(proof, 'webauthn.create', challenge, key.rpId, origins) && !!(await authData(proof, key.rpId));
  } catch {
    return false;
  }
}

const read = (fields) => ({ keys: fields?.keys ?? [], pending: fields?.pending ?? [], open: fields?.open ?? {} });
const isOpen = (lock, who, now) => Date.parse(lock.open[String(who.authTime)] ?? '') > now;

/** Reads the lock, lets `change` answer and say what it becomes, and writes it back only if nothing else did meanwhile. */
async function update(store, uid, change) {
  const path = `money_lock/${uid}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { fields, updateTime } = await store.getAt(path);
    const { status, body, next } = change(read(fields));
    if (!next) return { status, body };
    const open = Object.fromEntries(Object.entries(next.open).map(([session, until]) => [session, new Date(until)]));
    if (await store.commit([{ path, fields: { keys: next.keys, pending: next.pending, open }, updateTime }])) return { status, body };
  }
  return { status: 409, body: { error: 'busy' } };
}

const opened = (lock, who, now) => {
  const until = new Date(now + OPEN_FOR_MS).toISOString();
  const live = Object.entries(lock.open).filter(([, end]) => Date.parse(end) > now);
  return { status: 200, body: { state: 'open', until }, next: { ...lock, open: { ...Object.fromEntries(live), [String(who.authTime)]: until } } };
};

const no = (status, error) => ({ status, body: { error } });

const newKey = (input, now) => ({
  id: String(input.id ?? '').slice(0, 400),
  kind: input.kind === 'mac' ? 'mac' : 'passkey',
  publicKey: String(input.publicKey ?? '').slice(0, 400),
  rpId: String(input.rpId ?? '').slice(0, 100),
  name: String(input.name ?? '').slice(0, 60),
  addedAt: new Date(now).toISOString(),
});

/**
 * The owner's requests (`who` is already checked to be him). The first key locks the money; after that a new one waits
 * until a device already open says yes, so a stolen session can't add its own.
 */
export async function moneyLockRequest({ store, secret, origins }, who, action, input = {}, now = Date.now()) {
  if (action === 'challenge') return { status: 200, body: { challenge: await makeChallenge(secret, who, now) } };

  if (action === 'enroll') {
    const key = newKey(input, now);
    if (!key.id || !(await isOurChallenge(secret, who, input.challenge, now)) || !(await isNewKey(key, input.challenge, input.proof ?? {}, origins))) return no(400, 'not proven');
    return update(store, who.uid, (lock) => {
      if (lock.keys.some((k) => k.id === key.id)) return no(409, 'already there');
      if (!lock.keys.length) return opened({ ...lock, keys: [key], pending: [] }, who, now);
      if (isOpen(lock, who, now)) return lock.keys.length >= MOST_KEYS ? no(409, 'too many') : opened({ ...lock, keys: [...lock.keys, key] }, who, now);
      const pending = [...lock.pending.filter((k) => k.id !== key.id), key].slice(-3);
      return { status: 200, body: { state: 'pending' }, next: { ...lock, pending } };
    });
  }

  if (action === 'open') {
    if (!(await isOurChallenge(secret, who, input.challenge, now))) return no(400, 'stale challenge');
    const { fields } = await store.getAt(`money_lock/${who.uid}`);
    const key = read(fields).keys.find((k) => k.id === input.id);
    if (!key || !(await proves(key, input.challenge, input.proof ?? {}, origins))) return no(403, 'not proven');
    return update(store, who.uid, (lock) => (lock.keys.some((k) => k.id === key.id) ? opened(lock, who, now) : no(403, 'not proven')));
  }

  // Everything else changes the lock itself: only from a session that has opened it.
  return update(store, who.uid, (lock) => (isOpen(lock, who, now) ? change(lock, action, input) : no(403, 'locked')));
}

/** A new device's answer, a key removed, or the lock switched off. */
function change(lock, action, input) {
  const done = (next) => ({ status: 200, body: { state: 'done' }, next });
  if (action === 'answer') {
    const asked = lock.pending.find((k) => k.id === input.id);
    if (!asked) return no(404, 'nothing to answer');
    const pending = lock.pending.filter((k) => k.id !== input.id);
    return done({ ...lock, pending, keys: input.approve === true && lock.keys.length < MOST_KEYS ? [...lock.keys, asked] : lock.keys });
  }
  if (action === 'remove') {
    const keys = lock.keys.filter((k) => k.id !== input.id);
    // The last key gone would leave the money locked with nothing to open it: that is what `off` is for.
    return keys.length ? done({ ...lock, keys }) : no(409, 'last key');
  }
  if (action === 'off') return done({ keys: [], pending: [], open: {} });
  return no(404, 'no such thing');
}
