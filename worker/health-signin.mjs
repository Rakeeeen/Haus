// Run by Hamed, once: signs him in to Google Health in the browser and hands what the Worker needs straight to Cloudflare
// as secrets. Nothing is printed or written to disk. Run it from this folder: node health-signin.mjs [client_secret.json]
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { execFile, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const REDIRECT = 'http://127.0.0.1:8765/callback';
const SCOPES = ['activity_and_fitness', 'health_metrics_and_measurements', 'sleep']
  .map((name) => `https://www.googleapis.com/auth/googlehealth.${name}.readonly`);

function clientFile() {
  if (process.argv[2]) return process.argv[2];
  const folder = join(homedir(), 'Downloads');
  const found = readdirSync(folder).filter((n) => n.startsWith('client_secret') && n.endsWith('.json'))
    .map((n) => join(folder, n)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (!found.length) throw new Error('No client_secret*.json in Downloads');
  return found[0];
}

const json = JSON.parse(readFileSync(clientFile(), 'utf8'));
const client = json.web ?? json.installed;

async function refreshToken() {
  const verifier = randomBytes(32).toString('base64url');
  const state = randomBytes(16).toString('base64url');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: client.client_id, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPES.join(' '), state,
    access_type: 'offline', prompt: 'consent',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
  }).toString();

  const code = await new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const back = new URL(req.url, REDIRECT);
      if (back.pathname !== '/callback' || back.searchParams.get('state') !== state) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end('<p>Done. You can close this tab.</p>');
      server.close();
      const got = back.searchParams.get('code');
      if (got) resolve(got); else reject(new Error(back.searchParams.get('error') ?? 'No code'));
    }).listen(8765, '127.0.0.1', () => {
      console.log('Sign in in the browser that opens.');
      execFile('open', [url.href]);
    });
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    signal: AbortSignal.timeout(30_000),
    method: 'POST',
    body: new URLSearchParams({ code, client_id: client.client_id, client_secret: client.client_secret, redirect_uri: REDIRECT, grant_type: 'authorization_code', code_verifier: verifier }),
  });
  const token = await res.json();
  if (!res.ok || !token.refresh_token) throw new Error(`Google gave no long-lived token: ${token.error ?? 'none'}`);
  return token.refresh_token;
}

function keep(name, value) {
  const done = spawnSync('npx', ['wrangler', 'secret', 'put', name], { input: value, stdio: ['pipe', 'inherit', 'inherit'] });
  if (done.status !== 0) throw new Error(`Cloudflare did not take ${name}`);
}

const token = await refreshToken();
keep('GOOGLE_HEALTH_CLIENT_ID', client.client_id);
keep('GOOGLE_HEALTH_CLIENT_SECRET', client.client_secret);
keep('GOOGLE_HEALTH_REFRESH_TOKEN', token);
console.log('\nDone: the Worker reads the watch from its next minute.');
