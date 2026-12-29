// What a release says, and whether to believe it (the pure half of updater.js). A release's manifest names the version,
// the archive and its SHA-512, and is signed with Haus's update key (minisign, as `tauri signer sign` writes it): its
// public half is below, the private half stays on the Mac that releases.
const crypto = require('node:crypto');
const { blake2b512 } = require('./blake2b');

const PUBLIC_KEY = 'dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IEQ2M0MzQjI2MTQ3NTQ5QjgKUldTNFNYVVVKanM4MWpGdndwa1hYMnZVTzA5VUhIamJvYlJzbldHODQ3KytmMVJ0bHRqMVpUQmIK';
// An Ed25519 public key's wrapping (SPKI), which Node wants around the 32 bytes.
const SPKI = Buffer.from('302a300506032b6570032100', 'hex');

const line = (base64File, n) => Buffer.from(base64File, 'base64').toString('utf8').split('\n')[n] ?? '';

/** True when `signature` (the .sig file's text) is Haus's own over `data`. */
function isSignedByHaus(data, signature, publicKey = PUBLIC_KEY) {
  try {
    const key = Buffer.from(line(publicKey, 1), 'base64');
    const signed = Buffer.from(line(signature.trim(), 1), 'base64');
    // Two bytes of algorithm, eight of key id, then the key or the signature. "ED": the data is hashed first.
    if (signed.subarray(0, 2).toString() !== 'ED' || !signed.subarray(2, 10).equals(key.subarray(2, 10))) return false;
    const publicHalf = crypto.createPublicKey({ key: Buffer.concat([SPKI, key.subarray(10, 42)]), format: 'der', type: 'spki' });
    return crypto.verify(null, blake2b512(data), publicHalf, signed.subarray(10, 74));
  } catch {
    return false;
  }
}

const parts = (version) => String(version).split('.').map((part) => Number.parseInt(part, 10) || 0);

function isNewer(version, than) {
  const a = parts(version), b = parts(than);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

/** The manifest's fields, when it has all an update needs and the archive is one of Haus's releases. */
function readManifest(text) {
  const { version, url, sha512, notes } = JSON.parse(text);
  const fromHaus = typeof url === 'string' && url.startsWith('https://github.com/Rakeeeen/Haus/releases/download/');
  if (!/^\d+(\.\d+){1,2}$/.test(version ?? '') || !fromHaus || !/^[0-9a-f]{128}$/.test(sha512 ?? '')) throw new Error('unreadable manifest');
  return { version, url, sha512, notes: typeof notes === 'string' ? notes.trim() : '' };
}

module.exports = { isSignedByHaus, isNewer, readManifest };
