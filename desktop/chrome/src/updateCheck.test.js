import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { blake2b512 } from './blake2b';
import { isNewer, isSignedByHaus, readManifest } from './updateCheck';

/** A key pair and a signature written the way minisign writes them. */
function signed(data) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const id = crypto.randomBytes(8);
  const file = (body) => Buffer.from(`untrusted comment: test\n${body.toString('base64')}\n`).toString('base64');
  const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
  const signature = crypto.sign(null, blake2b512(data), privateKey);
  return { key: file(Buffer.concat([Buffer.from('Ed'), id, raw])), signature: file(Buffer.concat([Buffer.from('ED'), id, signature])) };
}

describe('an update', () => {
  it('hashes as OpenSSL does, whatever the length', () => {
    for (const length of [0, 1, 127, 128, 129, 400]) {
      const data = crypto.randomBytes(length);
      expect(blake2b512(data).toString('hex')).toBe(crypto.createHash('blake2b512').update(data).digest('hex'));
    }
  });
  it('is believed only when signed with the key, and unchanged', () => {
    const data = Buffer.from('{"version":"2.1.0"}');
    const { key, signature } = signed(data);
    expect(isSignedByHaus(data, signature, key)).toBe(true);
    expect(isSignedByHaus(Buffer.from('{"version":"9.9.9"}'), signature, key)).toBe(false);
    expect(isSignedByHaus(data, signature)).toBe(false);
  });
  it('is offered only when newer', () => {
    expect(isNewer('2.0.10', '2.0.9')).toBe(true);
    expect(isNewer('2.0.0', '2.0.0')).toBe(false);
    expect(isNewer('1.9.9', '2.0.0')).toBe(false);
  });
  it("takes an archive from Haus's releases only", () => {
    const manifest = { version: '2.1.0', sha512: 'a'.repeat(128), url: 'https://example.com/Haus.zip' };
    expect(() => readManifest(JSON.stringify(manifest))).toThrow();
    const url = 'https://github.com/Rakeeeen/Haus/releases/download/mac-v2.1.0/Haus.zip';
    expect(readManifest(JSON.stringify({ ...manifest, url })).version).toBe('2.1.0');
  });
});
