// Makes Haus's push keys and puts them where they belong, once: `node worker/scripts/vapid.mjs`. The private key goes
// straight into Cloudflare and is never printed, so it can't end up in a chat or a log; the public one is not a secret
// and is written into wrangler.toml. Needs `npx wrangler login` to have been done.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const worker = fileURLToPath(new URL('..', import.meta.url));
const config = `${worker}wrangler.toml`;

const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
const { d: privateKey } = await crypto.subtle.exportKey('jwk', pair.privateKey);

const put = spawnSync('npx', ['wrangler', 'secret', 'put', 'VAPID_PRIVATE_KEY'], { cwd: worker, input: privateKey, stdio: ['pipe', 'inherit', 'inherit'] });
if (put.status !== 0) {
  console.error('\nCloudflare did not take the key, so nothing was changed. Try `npx wrangler login`, then run this again.');
  process.exit(1);
}
writeFileSync(config, readFileSync(config, 'utf8').replace(/^VAPID_PUBLIC_KEY = ".*"$/m, `VAPID_PUBLIC_KEY = "${publicKey}"`));
console.log(`\nDone. Public key (not a secret), now in wrangler.toml:\n${publicKey}`);
