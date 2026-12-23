import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KEY_PATH = path.join(__dirname, '..', 'serviceAccountKey.json');

let db = null;

/** The Admin SDK, set up on first use. */
function getDb() {
  if (db) return db;
  // The online MCP server has no key file: its (read-only) key arrives in the environment.
  const fromEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!fromEnv && !fs.existsSync(KEY_PATH)) {
    throw new Error('mcp/serviceAccountKey.json is missing — download it from Firebase Console → Project Settings → Service Accounts → Generate new private key.');
  }
  initializeApp({ credential: cert(JSON.parse(fromEnv || fs.readFileSync(KEY_PATH, 'utf8'))) });
  db = getFirestore();
  return db;
}

/** Every document of a collection, as `{ id, ...data }`. */
export async function listDocuments(collection) {
  const snap = await getDb().collection(collection).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** The latest `count` documents of a collection by `field`, newest first. */
export async function listLatest(collection, field, count) {
  const snap = await getDb().collection(collection).orderBy(field, 'desc').limit(count).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
