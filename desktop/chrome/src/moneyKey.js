// This Mac's key to the money (SPEC 3.7), made and used by the small program in native/money-key.swift. What is kept here
// is the key as the Secure Enclave wraps it, which only this Mac's Enclave can open, and its public half.
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

/** Inside the app it sits with the helpers; run from source, where the build leaves it. */
function program() {
  const bundled = path.join(process.resourcesPath ?? '', '..', 'Helpers', 'Haus');
  return fs.existsSync(bundled) ? bundled : path.join(__dirname, '..', 'build', 'key', 'Haus');
}

const run = (args) => new Promise((resolve, reject) => {
  execFile(program(), args, { timeout: 120_000 }, (error, stdout, stderr) => {
    if (error) return reject(new Error(stderr || error.message));
    try { return resolve(JSON.parse(stdout)); } catch { return reject(new Error('No answer from the key')); }
  });
});

/** The keeping of the key, apart from where and how it is run, so that it can be tried without an app. */
function keeper(file, ask) {
  const kept = () => {
    try { return JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { return null; }
  };
  return {
    current: () => (kept() ? { id: kept().id } : null),
    /**
     * A key and its signature over `challenge`. The one already here is used again: it may be open somewhere already,
     * and making another over it would lose it. Only one the Enclave can no longer use is replaced.
     */
    async make(challenge, reason) {
      const old = kept();
      if (old) {
        const signed = await ask(['sign', reason, challenge, old.blob]).catch(() => null /* the Enclave can't use it any more: a new one below */);
        if (signed?.cancelled) return signed;
        if (signed) return { id: old.id, publicKey: old.publicKey, signature: signed.signature };
      }
      const made = await ask(['new', reason, challenge]);
      if (made.cancelled) return made;
      const key = { id: randomUUID(), publicKey: made.publicKey, blob: made.blob };
      fs.mkdirSync(path.dirname(file()), { recursive: true });
      fs.writeFileSync(file(), JSON.stringify(key), { mode: 0o600 });
      return { id: key.id, publicKey: key.publicKey, signature: made.signature };
    },
    async sign(challenge, reason) {
      const key = kept();
      if (!key) throw new Error('No key on this Mac');
      const signed = await ask(['sign', reason, challenge, key.blob]);
      return signed.cancelled ? signed : { id: key.id, signature: signed.signature };
    },
  };
}

// Required only when the app asks, so the tests can load this file without Electron.
const inApp = () => path.join(require('electron').app.getPath('userData'), 'money-key.json');

module.exports = { ...keeper(inApp, run), keeper };
