// Web Push by the standards, with the runtime's own crypto: VAPID (RFC 8292) to say who sends, and the message encrypted
// for one browser (RFC 8291 over RFC 8188's aes128gcm), so the push service in between can't read it.

const text = new TextEncoder();

export const toB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fromB64 = (value) => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const join = (...parts) => Uint8Array.from(parts.flatMap((part) => [...new Uint8Array(part)]));

async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** The `Authorization` header that says this is Haus sending, to the service behind `endpoint`. */
export async function vapidHeader(endpoint, { publicKey, privateKey, subject }, now = Date.now()) {
  const point = fromB64(publicKey); // 0x04, x, y
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: privateKey, x: toB64(point.slice(1, 33)), y: toB64(point.slice(33)) },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = (value) => toB64(text.encode(JSON.stringify(value)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(unsigned));
  return `vapid t=${unsigned}.${toB64(signature)}, k=${publicKey}`;
}

/** `message` encrypted for the browser whose keys these are, as one aes128gcm record with its header. */
export async function encrypt(message, { p256dh, auth }) {
  const browser = fromB64(p256dh);
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const theirs = await crypto.subtle.importKey('raw', browser, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, pair.privateKey, 256);
  const material = await hkdf(fromB64(auth), shared, join(text.encode('WebPush: info\0'), browser, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, material, text.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, material, text.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // 0x02 ends the only record.
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(text.encode(message), [2]));
  return join(salt, [0, 0, 16, 0], [ours.length], ours, sealed);
}

/** Sends one message. 'gone' means the browser no longer takes them: its subscription should be forgotten. */
export async function sendPush(subscription, payload, vapid, fetchImpl = fetch) {
  const response = await fetchImpl(subscription.endpoint, {
    method: 'POST',
    headers: { Authorization: await vapidHeader(subscription.endpoint, vapid), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'normal' },
    body: await encrypt(JSON.stringify(payload), subscription),
  });
  if (response.status === 404 || response.status === 410) return 'gone';
  if (!response.ok) console.warn(`push ${response.status}: ${await response.text()}`);
  return response.ok ? 'sent' : 'failed';
}
