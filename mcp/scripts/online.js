// Puts Haus's MCP server online at https://haus-mcp.vercel.app/mcp, for Claude's custom connector.
//
//   node mcp/scripts/online.js            first time: takes the read-only Firebase key from Downloads
//   node mcp/scripts/online.js            later: sends the current code up, the keys stay as they are
//                                                 (for a new access key, delete mcp/access-key.txt first)
//   node mcp/scripts/online.js --stage    only builds the folder that would be sent (mcp/.deploy)
//
// It also gives Claude its writes (everything but money, through the Worker): a key of their own is made once
// (mcp/food-key.txt) and handed to both the Worker and Vercel, so `npx wrangler login` must have been done.
//
// The Firebase key sent to Vercel must only be able to read (role "Cloud Datastore Viewer"); the bot's own key, which
// can delete everything, is refused. That is checked here by trying to write.

import { execFileSync, spawnSync } from 'child_process';
import { randomBytes } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const STAGE = path.join(ROOT, 'mcp', '.deploy');
const KEY_FILE = path.join(ROOT, 'mcp', 'access-key.txt');
const PROJECT = 'haus-mcp';
const TEAM = 'rakeeen';
const FIREBASE = 'rakeeen-home';
const URL_MCP = `https://${PROJECT}.vercel.app/mcp`;
const FOOD_KEY_FILE = path.join(ROOT, 'mcp', 'food-key.txt');
const WORKER_URL = 'https://haus-worker.hamed-rakeeen.workers.dev';
/** Nine that read, thirty-three that write. */
const TOOLS = 42;

/** Everything the online server imports, laid out as in the repository (report/data.js reads finance.json by path). */
const FILES = [
  ...['about', 'cairo', 'firestore', 'format', 'http', 'libraryTools', 'moneyTools', 'protocol', 'report', 'reportInput', 'schema', 'source', 'tools', 'view', 'workTools', 'write', 'writeDaily', 'writeKit', 'writeNotes', 'writeWork'].map((name) => `mcp/src/${name}.js`),
  'src/constants/finance.json',
  'src/constants/dayRules.json',
];

function stage() {
  fs.mkdirSync(STAGE, { recursive: true });
  // .vercel (which project this folder is) and node_modules stay between runs.
  for (const name of ['api', 'backend', 'mcp', 'src', 'public']) fs.rmSync(path.join(STAGE, name), { recursive: true, force: true });
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(STAGE, file)), { recursive: true });
    fs.writeFileSync(path.join(STAGE, file), text);
  };
  for (const file of FILES) write(file, fs.readFileSync(path.join(ROOT, file)));
  const { dependencies } = JSON.parse(fs.readFileSync(path.join(ROOT, 'mcp', 'package.json'), 'utf8'));
  write('package.json', JSON.stringify({ name: PROJECT, private: true, type: 'module', engines: { node: '22.x' }, dependencies: { 'firebase-admin': dependencies['firebase-admin'] } }, null, 2));
  write('api/mcp.js', "export { default } from '../mcp/src/http.js';\n");
  // The output folder matters: without it Vercel would serve every file here, the source included, to anyone.
  write('public/index.html', 'haus-mcp');
  write('vercel.json', JSON.stringify({
    framework: null,
    outputDirectory: 'public',
    rewrites: [{ source: '/mcp', destination: '/api/mcp' }],
    functions: { 'api/mcp.js': { includeFiles: 'src/constants/*.json', maxDuration: 30 } },
  }, null, 2));
}

/** The newest key file of the project in Downloads that is not the bot's kind, or null. */
function downloadedKey() {
  const folder = path.join(os.homedir(), 'Downloads');
  const found = fs.readdirSync(folder)
    .filter((name) => name.startsWith(FIREBASE) && name.endsWith('.json') && !name.includes('firebase-adminsdk'))
    .map((name) => path.join(folder, name))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return found[0] ?? null;
}

async function checkReadOnly(account) {
  if (account.type !== 'service_account' || account.project_id !== FIREBASE) throw new Error(`That is not a key of ${FIREBASE}`);
  if (account.client_email.startsWith('firebase-adminsdk')) throw new Error("That is the admin key, which can delete everything. Make a new one with the role 'Cloud Datastore Viewer'.");
  const { initializeApp, cert, deleteApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const app = initializeApp({ credential: cert(account) }, 'check');
  const db = getFirestore(app);
  try {
    await db.collection('system').doc('status').get().catch((error) => { throw new Error(`The key cannot read (${error.message}). Does it have the role 'Cloud Datastore Viewer'? A new role can take a minute.`); });
    const probe = db.collection('_readonly_check').doc(randomBytes(8).toString('hex'));
    try { await probe.create({ at: new Date().toISOString() }); } catch (error) {
      if (error.code === 7) return; // PERMISSION_DENIED: what we want
      throw error;
    }
    await probe.delete();
    throw new Error("This key can write. Give it only the role 'Cloud Datastore Viewer'.");
  } finally {
    await db.terminate();
    await deleteApp(app);
  }
}

/** The key kept in `file`, made the first time. */
function keyIn(file) {
  if (!fs.existsSync(file)) fs.writeFileSync(file, `${randomBytes(32).toString('base64url')}\n`, { mode: 0o600 });
  return fs.readFileSync(file, 'utf8').trim();
}

const CLI = ['--yes', 'vercel@69'];
const vercel = (args, options = {}) => execFileSync('npx', [...CLI, ...args], { cwd: STAGE, stdio: 'inherit', ...options });

async function ask(key, method, params) {
  const response = await fetch(URL_MCP, {
    signal: AbortSignal.timeout(30_000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  return { status: response.status, body: await response.json().catch(() => null /* not JSON: the status says enough */) };
}

async function checkOnline(key) {
  const check = (ok, what) => { if (!ok) throw new Error(`Failed: ${what}`); console.log(`✅ ${what}`); };
  check((await ask(null, 'tools/list')).status === 401, 'refused without the key');
  for (const file of ['src/constants/finance.json', 'mcp/src/http.js']) {
    check((await fetch(`https://${PROJECT}.vercel.app/${file}`)).status === 404, `${file} is not public`);
  }
  // The address goes on answering with the version before for a moment after a deploy: wait for the new one.
  let offered = 0;
  for (let tries = 0; tries < 20 && offered !== TOOLS; tries += 1) {
    if (tries) await new Promise((done) => setTimeout(done, 3000));
    offered = (await ask(key, 'tools/list')).body?.result?.tools?.length ?? 0;
  }
  check(offered === TOOLS, `the ${TOOLS} tools answer (got ${offered})`);
  const today = await ask(key, 'tools/call', { name: 'haus_today', arguments: {} });
  check(today.body?.result && !today.body.result.isError, `reads Haus ${today.body?.result?.isError ? today.body.result.content[0].text : ''}`);
}

async function main() {
  stage();
  if (process.argv.includes('--stage')) return console.log(`Built ${STAGE}`);

  const keyPath = downloadedKey();
  const account = keyPath && JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  if (account) {
    console.log(`🔑 Checking that ${path.basename(keyPath)} can only read…`);
    await checkReadOnly(account);
    console.log('✅ read-only');
  }

  if (spawnSync('npx', [...CLI, 'whoami'], { cwd: STAGE, stdio: 'ignore' }).status !== 0) vercel(['login']);
  vercel(['link', '--yes', '--scope', TEAM, '--project', PROJECT]);

  const key = keyIn(KEY_FILE);
  const setVariable = (name, value) => vercel(['env', 'add', name, '--environment', 'production', '--sensitive', '--force', '--yes', '--scope', TEAM], { input: value, stdio: ['pipe', 'inherit', 'inherit'] });
  // Sent every time, so a new key is one deleted file and one run away.
  setVariable('MCP_ACCESS_KEY', key);
  const foodKey = keyIn(FOOD_KEY_FILE);
  execFileSync('npx', ['wrangler', 'secret', 'put', 'FOOD_KEY'], { cwd: path.join(ROOT, 'worker'), input: foodKey, stdio: ['pipe', 'inherit', 'inherit'] });
  setVariable('HAUS_WORKER_URL', WORKER_URL);
  setVariable('HAUS_FOOD_KEY', foodKey);
  if (account) {
    setVariable('FIREBASE_SERVICE_ACCOUNT', JSON.stringify(account));
  } else {
    const names = vercel(['env', 'ls', 'production', '--scope', TEAM], { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
    if (!names.includes('FIREBASE_SERVICE_ACCOUNT')) throw new Error(`No ${FIREBASE}-….json in Downloads: make the read-only key first.`);
  }

  vercel(['deploy', '--prod', '--yes', '--scope', TEAM]);
  await checkOnline(key);

  spawnSync('pbcopy', { input: key });
  console.log(`\nIn Claude → Add custom connector:\n  Name:     Haus\n  URL:      ${URL_MCP}\n  Sign-in:  API key (Authorization: Bearer)\n  Key:      copied to the clipboard (also in mcp/access-key.txt)`);
  if (keyPath) console.log(`\nNow delete ${keyPath}`);
}

main().catch((error) => { console.error(`\n❌ ${error.message}`); process.exit(1); });
