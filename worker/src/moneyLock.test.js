import { describe, expect, it } from 'vitest';
import { derToRaw, moneyLockRequest, OPEN_FOR_MS, toBase64Url } from './moneyLock.js';

const ORIGINS = /^(https:\/\/haus\.rakeeeen\.com|http:\/\/localhost(:\d+)?)$/;
const ORIGIN = 'https://haus.rakeeeen.com';
const RP = 'haus.rakeeeen.com';
const NOW = Date.parse('2026-12-30T10:00:00Z');
const bytes = (text) => new TextEncoder().encode(text);
const sha256 = async (data) => new Uint8Array(await crypto.subtle.digest('SHA-256', data));

/** The one document the lock keeps, as the Worker's store would (dates come back as strings). */
function memoryStore() {
  let doc = null;
  let version = 0;
  return {
    read: () => doc,
    async getAt() { return { fields: doc, updateTime: doc ? String(version) : null }; },
    async commit([{ fields, updateTime }]) {
      if (updateTime !== (doc ? String(version) : null)) return false;
      doc = JSON.parse(JSON.stringify(fields));
      version += 1;
      return true;
    },
  };
}

/** DER, as a browser's authenticator signs; WebCrypto gives r then s. */
function toDer(raw) {
  const int = (half) => {
    let v = [...half];
    while (v.length > 1 && v[0] === 0 && !(v[1] & 0x80)) v = v.slice(1);
    if (v[0] & 0x80) v = [0, ...v];
    return [2, v.length, ...v];
  };
  const body = [...int(raw.slice(0, 32)), ...int(raw.slice(32))];
  return new Uint8Array([0x30, body.length, ...body]);
}

async function device(id, kind = 'passkey') {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = toBase64Url(await crypto.subtle.exportKey('spki', pair.publicKey));
  const sign = async (data) => new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, data));
  const record = async (flags = 0x05, rp = RP) => new Uint8Array([...(await sha256(bytes(rp))), flags, 0, 0, 0, 0]);
  const client = (type, challenge, origin = ORIGIN) => bytes(JSON.stringify({ type, challenge: toBase64Url(bytes(challenge)), origin }));
  return {
    key: { id, kind, publicKey, rpId: kind === 'mac' ? '' : RP, name: id },
    async register(challenge) {
      if (kind === 'mac') return { signature: toBase64Url(await sign(bytes(challenge))) };
      return { clientDataJSON: toBase64Url(client('webauthn.create', challenge)), authenticatorData: toBase64Url(await record(0x45)) };
    },
    async open(challenge, { flags = 0x05, origin = ORIGIN, rp = RP } = {}) {
      if (kind === 'mac') return { signature: toBase64Url(await sign(bytes(challenge))) };
      const data = await record(flags, rp);
      const json = client('webauthn.get', challenge, origin);
      const signature = toDer(await sign(new Uint8Array([...data, ...(await sha256(json))])));
      return { clientDataJSON: toBase64Url(json), authenticatorData: toBase64Url(data), signature: toBase64Url(signature) };
    },
  };
}

const mine = { uid: 'owner', authTime: 1000 };
const thief = { uid: 'owner', authTime: 2000 };

function server(store = memoryStore()) {
  const ask = (who, action, input, now = NOW) => moneyLockRequest({ store, secret: 's3cret', origins: ORIGINS }, who, action, input, now);
  const challenge = async (who, now = NOW) => (await ask(who, 'challenge', {}, now)).body.challenge;
  const enroll = async (who, dev, now = NOW) => {
    const c = await challenge(who, now);
    return ask(who, 'enroll', { ...dev.key, challenge: c, proof: await dev.register(c) }, now);
  };
  const open = async (who, dev, options, now = NOW) => {
    const c = await challenge(who, now);
    return ask(who, 'open', { id: dev.key.id, challenge: c, proof: await dev.open(c, options) }, now);
  };
  /** A change signed for now by `dev`, as the app sends it. */
  const change = async (who, dev, action, input = {}, now = NOW) => {
    const c = (await ask(who, 'challenge', { use: 'change' }, now)).body.challenge;
    return ask(who, action, { ...input, signed: { id: dev.key.id, challenge: c, proof: await dev.open(c) } }, now);
  };
  return { store, ask, challenge, enroll, open, change };
}

describe('the money lock (SPEC 3.7)', () => {
  it('locks with the first key and opens that session for a day', async () => {
    const s = server();
    const phone = await device('phone');
    const first = await s.enroll(mine, phone);
    expect(first.body).toEqual({ state: 'open', until: new Date(NOW + OPEN_FOR_MS).toISOString() });
    expect(s.store.read().keys).toHaveLength(1);
    expect((await s.open(mine, phone)).status).toBe(200);
  });

  it('opens with the Mac’s key as with a passkey', async () => {
    const s = server();
    const mac = await device('mac', 'mac');
    await s.enroll(mine, mac);
    expect((await s.open(thief, mac)).status).toBe(200);
  });

  it('keeps a key added from another session waiting until an open one says yes', async () => {
    const s = server();
    const phone = await device('phone');
    const other = await device('laptop');
    await s.enroll(mine, phone);

    expect((await s.enroll(thief, other)).body).toEqual({ state: 'pending' });
    expect((await s.open(thief, other)).status).toBe(403);
    expect((await s.ask(thief, 'answer', { id: 'laptop', approve: true })).status).toBe(403);
    expect((await s.ask(thief, 'off', {})).status).toBe(403);

    expect((await s.change(mine, phone, 'answer', { id: 'laptop', approve: true })).status).toBe(200);
    expect((await s.open(thief, other)).status).toBe(200);
  });

  it('keeps even an open session’s new device waiting', async () => {
    const s = server();
    await s.enroll(mine, await device('phone'));
    expect((await s.enroll(mine, await device('laptop'))).body).toEqual({ state: 'pending' });
  });

  it('changes nothing on the word of an opening made earlier: it asks for the finger again', async () => {
    const s = server();
    const phone = await device('phone');
    await s.enroll(mine, phone);
    await s.enroll(mine, await device('laptop'));
    expect((await s.open(mine, phone)).status).toBe(200);
    for (const [action, input] of [['off', {}], ['remove', { id: 'phone' }], ['answer', { id: 'laptop', approve: true }]]) {
      expect((await s.ask(mine, action, input)).status).toBe(403);
    }
    // A signature given to open the money is not one given to change the lock.
    const c = await s.challenge(mine);
    expect((await s.ask(mine, 'off', { signed: { id: 'phone', challenge: c, proof: await phone.open(c) } })).status).toBe(403);
    expect((await s.change(mine, await device('phone'), 'off')).status).toBe(403); // somebody else's finger
    expect(s.store.read().keys).toHaveLength(1);
    // Saying no to the new device needs no finger.
    expect((await s.ask(mine, 'answer', { id: 'laptop', approve: false })).status).toBe(200);
  });

  it('takes a device’s old key back after the lock was off, so no second one is made', async () => {
    const s = server();
    const phone = await device('phone');
    await s.enroll(mine, phone);
    await s.change(mine, phone, 'off');
    expect(s.store.read().known.map((k) => k.id)).toEqual(['phone']);
    const c = await s.challenge(mine);
    const again = await s.ask(mine, 'enroll', { ...phone.key, challenge: c, proof: await phone.open(c) });
    expect(again.body.state).toBe('open');
  });

  it('forgets a removed key', async () => {
    const s = server();
    const phone = await device('phone');
    const laptop = await device('laptop');
    await s.enroll(mine, phone);
    await s.enroll(mine, laptop);
    await s.change(mine, phone, 'answer', { id: 'laptop', approve: true });
    expect((await s.change(mine, phone, 'remove', { id: 'laptop' })).status).toBe(200);
    expect((await s.open(mine, laptop)).status).toBe(403);
  });

  it('refuses what was not signed by the person, on this site, for this challenge', async () => {
    const s = server();
    const phone = await device('phone');
    const stranger = await device('phone');
    await s.enroll(mine, phone);

    expect((await s.open(mine, stranger)).status).toBe(403);
    expect((await s.open(mine, phone, { flags: 0x01 })).status).toBe(403); // no fingerprint
    expect((await s.open(mine, phone, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await s.open(mine, phone, { rp: 'evil.example' })).status).toBe(403);

    const old = await s.challenge(mine, NOW);
    const late = await s.ask(mine, 'open', { id: 'phone', challenge: old, proof: await phone.open(old) }, NOW + 11 * 60_000);
    expect(late.status).toBe(403);
    const theirs = await s.challenge(mine);
    expect((await s.ask(thief, 'open', { id: 'phone', challenge: theirs, proof: await phone.open(theirs) })).status).toBe(403);
  });

  it('ends a session’s opening after a day, and goes off for a finger given now', async () => {
    const s = server();
    const phone = await device('phone');
    await s.enroll(mine, phone);
    expect((await s.ask(mine, 'answer', { id: 'x', approve: false }, NOW + OPEN_FOR_MS + 1)).status).toBe(403);
    expect((await s.change(mine, phone, 'off', {}, NOW + OPEN_FOR_MS + 1)).status).toBe(200);
    expect(s.store.read()).toMatchObject({ keys: [], pending: [], open: {} });
  });

  it('never removes the last key', async () => {
    const s = server();
    const phone = await device('phone');
    await s.enroll(mine, phone);
    expect((await s.change(mine, phone, 'remove', { id: 'phone' })).status).toBe(409);
  });

  it('reads a DER signature whose numbers are short or padded', () => {
    const der = new Uint8Array([0x30, 0x08, 2, 2, 0, 0x81, 2, 2, 0x12, 0x34]);
    const raw = derToRaw(der);
    expect([raw[31], raw[62], raw[63]]).toEqual([0x81, 0x12, 0x34]);
  });
});
