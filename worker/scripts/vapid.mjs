// Makes Haus's push keys, once. Run it yourself: `node worker/scripts/vapid.mjs`. The private one goes into Cloudflare
// (`npx wrangler secret put VAPID_PRIVATE_KEY`) and nowhere else; the public one is not a secret.
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
const raw = await crypto.subtle.exportKey('raw', pair.publicKey);
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
console.log('Public key  (not a secret):', Buffer.from(raw).toString('base64url'));
console.log('Private key (secret):      ', jwk.d);
