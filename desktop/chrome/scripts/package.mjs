// Builds dist/Haus.app: Electron's own app under Haus's name and icon, with src/ and the addon inside, signed ad-hoc
// (as the old app is: built on this Mac, so macOS never quarantines it). Run: npm run build.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'com.rakeeeen.haus.chromium';
const { version } = JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'), 'utf8'));
const APP = path.join(HERE, 'dist', 'Haus.app');
const CONTENTS = path.join(APP, 'Contents');
const run = (command, args) => execFileSync(command, args, { stdio: 'inherit' });
const set = (plist, key, value) => run('/usr/bin/plutil', ['-replace', key, '-string', value, plist]);

run('sh', [path.join(HERE, 'scripts', 'build-native.sh')]);
fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(path.dirname(APP), { recursive: true });
run('/usr/bin/ditto', [path.join(HERE, 'node_modules', 'electron', 'dist', 'Electron.app'), APP]);

/** The program inside a bundle, and what its Info.plist calls it. */
function rename(bundle, from, to, id) {
  const plist = path.join(bundle, 'Contents', 'Info.plist');
  fs.renameSync(path.join(bundle, 'Contents', 'MacOS', from), path.join(bundle, 'Contents', 'MacOS', to));
  set(plist, 'CFBundleExecutable', to);
  set(plist, 'CFBundleName', to);
  set(plist, 'CFBundleDisplayName', to);
  set(plist, 'CFBundleIdentifier', id);
}

// Electron finds its helpers by the app's name, so they are renamed with it.
const frameworks = path.join(CONTENTS, 'Frameworks');
for (const [suffix, id] of [['', ''], [' (GPU)', '.gpu'], [' (Plugin)', '.plugin'], [' (Renderer)', '.renderer']]) {
  const bundle = path.join(frameworks, `Haus Helper${suffix}.app`);
  fs.renameSync(path.join(frameworks, `Electron Helper${suffix}.app`), bundle);
  rename(bundle, `Electron Helper${suffix}`, `Haus Helper${suffix}`, `${ID}.helper${id}`);
}
rename(APP, 'Electron', 'Haus', ID);

const plist = path.join(CONTENTS, 'Info.plist');
set(plist, 'CFBundleShortVersionString', version);
set(plist, 'CFBundleVersion', version);
set(plist, 'LSMinimumSystemVersion', '13.0');
set(plist, 'LSApplicationCategoryType', 'public.app-category.productivity');
set(plist, 'NSHumanReadableCopyright', 'Rakeeeen');
// Electron's own app, its integrity record and its icon give way to Haus's.
run('/usr/bin/plutil', ['-remove', 'ElectronAsarIntegrity', plist]);
fs.rmSync(path.join(CONTENTS, 'Resources', 'default_app.asar'));
fs.rmSync(path.join(CONTENTS, 'Resources', 'electron.icns'));
fs.copyFileSync(path.join(HERE, '..', 'icons', 'icon.icns'), path.join(CONTENTS, 'Resources', 'icon.icns'));
set(plist, 'CFBundleIconFile', 'icon.icns');

const inside = path.join(CONTENTS, 'Resources', 'app');
for (const file of ['package.json', 'build/haus.node', ...fs.readdirSync(path.join(HERE, 'src')).filter((name) => !name.endsWith('.test.js')).map((name) => `src/${name}`)]) {
  fs.mkdirSync(path.dirname(path.join(inside, file)), { recursive: true });
  fs.copyFileSync(path.join(HERE, file), path.join(inside, file));
}
// The money key's program goes where macOS looks for an app's helpers, and is signed before the app around it.
const helper = path.join(CONTENTS, 'Helpers', 'Haus');
fs.mkdirSync(path.dirname(helper), { recursive: true });
run('/usr/bin/ditto', [path.join(HERE, 'build', 'key', 'Haus'), helper]);
run('/usr/bin/codesign', ['--force', '--sign', '-', helper]);
run('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', APP]);
run('/usr/bin/codesign', ['--verify', '--deep', '--strict', APP]);
console.log(`built ${APP} (${version})`);
