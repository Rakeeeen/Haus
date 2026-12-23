import { describe, expect, it, vi } from 'vitest';
import { encrypt, fromB64, sendPush, toB64, vapidHeader } from './webpush.js';
import { pushTo } from './push.js';
import { focusEnded, remind, renewsOn, water } from './reminders.js';

const text = new TextEncoder();
const join = (...parts) => Uint8Array.from(parts.flatMap((part) => [...new Uint8Array(part)]));
const hkdf = async (salt, ikm, info, length) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info },
  await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), length * 8));

/** A browser's side of a subscription, to open what was sealed for it, as RFC 8291 says it does. */
async function browser() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return {
    keys: { p256dh: toB64(pub), auth: toB64(auth) },
    async open(body) {
      const salt = body.slice(0, 16), idlen = body[20], sender = body.slice(21, 21 + idlen), sealed = body.slice(21 + idlen);
      const key = await crypto.subtle.importKey('raw', sender, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: key }, pair.privateKey, 256);
      const material = await hkdf(auth, shared, join(text.encode('WebPush: info\0'), pub, sender), 32);
      const cek = await hkdf(salt, material, text.encode('Content-Encoding: aes128gcm\0'), 16);
      const nonce = await hkdf(salt, material, text.encode('Content-Encoding: nonce\0'), 12);
      const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
      const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, sealed));
      return new TextDecoder().decode(plain.slice(0, -1));
    },
  };
}

async function keys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = toB64(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { pair, vapid: { publicKey, privateKey: (await crypto.subtle.exportKey('jwk', pair.privateKey)).d, subject: 'https://haus.test' } };
}

const pretend = (documents = {}, collections = {}) => ({
  ownerUid: 'me', appUrl: 'https://haus.test/', sent: [],
  store: {
    get: async (path) => documents[path] ?? null,
    set: async (path, value) => { documents[path] = value; },
    list: async (name) => collections[name] ?? [],
    remove: vi.fn(),
  },
  push(device, payload) { this.sent.push([device.uid, payload.title]); return Promise.resolve('sent'); },
});

describe('web push', () => {
  it('seals a message only its browser can open', async () => {
    const to = await browser();
    expect(await to.open(await encrypt('أهلا', to.keys))).toBe('أهلا');
  });

  it('signs for the service it is sending to', async () => {
    const { pair, vapid } = await keys();
    const header = await vapidHeader('https://push.example/abc', vapid, 0);
    const [, head, claims, signature] = header.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=/);
    expect(JSON.parse(new TextDecoder().decode(fromB64(claims)))).toEqual({ aud: 'https://push.example', exp: 43200, sub: 'https://haus.test' });
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, fromB64(signature), text.encode(`${head}.${claims}`))).toBe(true);
  });

  it('says when a browser is gone', async () => {
    const to = await browser();
    const { vapid } = await keys();
    const device = { endpoint: 'https://push.example/abc', ...to.keys };
    expect(await sendPush(device, {}, vapid, async () => ({ status: 410, ok: false }))).toBe('gone');
    expect(await sendPush(device, {}, vapid, async () => ({ status: 201, ok: true }))).toBe('sent');
  });
});

describe('what a closed Haus still says', () => {
  const now = new Date('2026-12-23T10:00:00Z');
  const devices = [{ id: 'd', uid: 'me', off: ['water'] }];

  it('keeps a kind quiet where it was asked to', async () => {
    const deps = pretend();
    expect(await pushTo(deps, 'me', { kind: 'water', key: 'k', title: 't', to: 'water' }, devices)).toBe(0);
    expect(await pushTo(deps, 'me', { kind: 'focus', key: 'k', title: 't', to: 'pomodoro' }, devices)).toBe(1);
  });

  it('tells a session’s end once', async () => {
    const deps = pretend({ 'dashboard/pomodoro_checkpoint': { value: { running: true, mode: 'focus', timeLeft: 60, at: now.getTime() - 90_000 } } });
    await focusEnded(deps, devices, now);
    await focusEnded(deps, devices, now);
    expect(deps.sent).toEqual([['me', 'وقت التركيز خلص']]);
  });

  it('reminds of water only by day, and not once it is drunk', async () => {
    const deps = pretend({ 'dashboard/hydration_glasses': { value: 12, updatedAt: now.toISOString() } });
    deps.prayers = async () => ({ fajr: now.getTime() - 5 * 3600_000, maghrib: now.getTime() + 3600_000 });
    await water(deps, [{ id: 'd', uid: 'me' }], now);
    expect(deps.sent).toEqual([]);
  });

  it('knows the day a subscription renews', () => {
    expect(renewsOn({ renewalDay: 23, startDate: '2026-10-23', intervalMonths: 2 }, '2026-12-23')).toBe(true);
    expect(renewsOn({ renewalDay: 23, startDate: '2026-11-23', intervalMonths: 2 }, '2026-12-23')).toBe(false);
  });

  it('does nothing when no device asked', async () => {
    const deps = pretend();
    deps.store.get = vi.fn();
    await remind(deps, now);
    expect(deps.store.get).not.toHaveBeenCalled();
  });
});
