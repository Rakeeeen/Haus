// Puts a downloaded Haus where this one is (a .tar.gz holding Haus.app). The old one is moved aside first and put back if
// the new one can't take its place, so there is always one that opens.
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

async function replaceApp(archive, bundle) {
  // Beside the app, so that each move is a rename on one disk.
  const work = await fs.mkdtemp(path.join(path.dirname(bundle), '.haus-update-'));
  try {
    const packed = path.join(work, 'update.tar.gz');
    await fs.writeFile(packed, archive);
    await run('/usr/bin/tar', ['-xzf', packed, '-C', work]);
    const fresh = path.join(work, 'Haus.app');
    await fs.access(path.join(fresh, 'Contents', 'Info.plist'));
    const aside = path.join(work, `old-${os.userInfo().uid}.app`);
    await fs.rename(bundle, aside);
    try { await fs.rename(fresh, bundle); } catch (error) { await fs.rename(aside, bundle); throw error; }
  } finally {
    await fs.rm(work, { recursive: true, force: true });
  }
}

module.exports = { replaceApp };
