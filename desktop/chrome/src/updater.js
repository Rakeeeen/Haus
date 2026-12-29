// The app's own update. It looks at the newest release by itself, and the page offers what it finds in the same card a
// newer site is offered in (app/UpdateNotice); pressed, the new app takes this one's place and opens. Only the app around
// the site is updated this way.
const crypto = require('node:crypto');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { app, BrowserWindow, net } = require('electron');
const { tellPage } = require('./page');
const { isSignedByHaus, isNewer, readManifest } = require('./updateCheck');
const { replaceApp } = require('./replaceApp');

const MANIFEST = 'https://github.com/Rakeeeen/Haus/releases/latest/download/haus-chromium.json';
let busy = false;

async function download(url) {
  const response = await net.fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

async function newest() {
  const [manifest, signature] = await Promise.all([download(MANIFEST), download(`${MANIFEST}.sig`)]);
  if (!isSignedByHaus(manifest, signature.toString('utf8'))) throw new Error('the release is not signed by Haus');
  return readManifest(manifest.toString('utf8'));
}

async function install(update) {
  // …/Haus.app/Contents/MacOS/Haus
  const bundle = path.resolve(app.getPath('exe'), '../../..');
  if (!app.isPackaged || !bundle.endsWith('.app')) throw new Error('run from source: nothing to replace');
  const archive = await download(update.url);
  if (crypto.createHash('sha512').update(archive).digest('hex') !== update.sha512) throw new Error('the download is not the release');
  await replaceApp(archive, bundle);
  // Opened through the system once this process is gone, so the Dock doesn't keep two.
  spawn('/bin/sh', ['-c', 'sleep 1; /usr/bin/open "$0"', bundle], { detached: true, stdio: 'ignore' }).unref();
  app.quit();
}

const EVERY_MS = 4 * 60 * 60_000;
let found = null;

async function look() {
  try {
    const update = await newest();
    if (!isNewer(update.version, app.getVersion())) return;
    found = update;
    for (const window of BrowserWindow.getAllWindows()) tellPage(window, 'update', { version: update.version });
  } catch (error) {
    // Offline, or no such release yet: asked again later.
    console.warn(`update: ${error.message}`);
  }
}

/** Looks now and every few hours. Run from source there is nothing to replace, so nothing is looked for. */
function watchForUpdates() {
  if (!app.isPackaged) return;
  void look();
  setInterval(() => void look(), EVERY_MS);
}

/** What was found, for a window opened since. */
const pendingUpdate = () => found && { version: found.version };

async function installUpdate() {
  if (!found) throw new Error('nothing to install');
  if (busy) return;
  busy = true;
  try { await install(found); } finally { busy = false; }
}

module.exports = { watchForUpdates, pendingUpdate, installUpdate };
