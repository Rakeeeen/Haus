// Signing in as the service account, and checking a signed-in person's token, with the Web Crypto the Worker has.

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CERTS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const RS256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

const toBase64Url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const encode = (value) => toBase64Url(new TextEncoder().encode(JSON.stringify(value)));
const decode = (part) => JSON.parse(new TextDecoder().decode(fromBase64Url(part)));

const pemToBytes = (pem) => Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));

/** An access token for the service account `key` (its JSON), good for `scopes`. */
export async function serviceToken(key, scopes, now = Date.now(), fetchImpl = fetch) {
  const at = Math.floor(now / 1000);
  const body = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: key.client_email, scope: scopes.join(' '), aud: TOKEN_URL, iat: at, exp: at + 3600 })}`;
  const signer = await crypto.subtle.importKey('pkcs8', pemToBytes(key.private_key), RS256, false, ['sign']);
  const signature = await crypto.subtle.sign(RS256.name, signer, new TextEncoder().encode(body));
  const response = await fetchImpl(TOKEN_URL, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${toBase64Url(signature)}` }) });
  const got = await response.json();
  if (!response.ok) throw new Error(got.error_description || got.error || 'Google refused the service account');
  return got.access_token;
}

/**
 * Who a Firebase ID token says is asking: its uid, e-mail and when that sign-in was made, once its signature, project and dates check out. Null for
 * anything else.
 */
export async function verifyIdToken(token, projectId, now = Date.now(), fetchImpl = fetch) {
  const [head, claims, signature] = String(token ?? '').split('.');
  if (!signature) return null;
  try {
    const { kid, alg } = decode(head);
    const body = decode(claims);
    const at = now / 1000;
    if (alg !== 'RS256' || body.aud !== projectId || body.iss !== `https://securetoken.google.com/${projectId}` || !body.sub || body.exp <= at || body.iat > at + 60) return null;
    const jwk = (await (await fetchImpl(CERTS_URL)).json()).keys.find((k) => k.kid === kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, RS256, false, ['verify']);
    const ok = await crypto.subtle.verify(RS256.name, key, fromBase64Url(signature), new TextEncoder().encode(`${head}.${claims}`));
    return ok && body.email_verified ? { uid: body.sub, email: String(body.email).toLowerCase(), authTime: body.auth_time } : null;
  } catch {
    return null;
  }
}
