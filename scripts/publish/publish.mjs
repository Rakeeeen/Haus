// One command publishes Haus (SPEC 15.9): the site, the Worker, Claude's server, the database rules and the Mac app,
// each only when something of it changed since it was last published.
//
//   npm run publish:haus -- --dry              says what would go out, and publishes nothing
//   npm run publish:haus                       says it, asks, then checks and publishes
//   npm run publish:haus -- --notes "…"        the line for a new Mac app release (when its version was raised)
//
// It publishes what is committed: it never commits for you, and stops if anything is left uncommitted.

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The commit each part was last published at, on this machine. */
const RECORD = path.join(ROOT, '.published.json');
const REPO = 'Rakeeeen/Haus';

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
const run = (command, args, cwd = ROOT) => execFileSync(command, args, { cwd, stdio: 'inherit' });
const quiet = (command, args) => spawnSync(command, args, { cwd: ROOT, stdio: 'ignore' }).status === 0;
const record = () => (fs.existsSync(RECORD) ? JSON.parse(fs.readFileSync(RECORD, 'utf8')) : {});
const version = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'desktop/chrome/package.json'), 'utf8')).version;

/** In the order they must go out: what the site relies on goes before the site. */
const PARTS = [
  { id: 'rules', name: 'Database rules', paths: ['firestore.rules'], publish: () => run('node', ['mcp/scripts/deploy-rules.js']) },
  // The Worker carries the app's day rules with it (worker/src/dayClose.js).
  { id: 'worker', name: 'Worker (Cloudflare)', paths: ['worker/src', 'worker/wrangler.toml', 'src/domain', 'src/constants'], publish: () => run('npx', ['--yes', 'wrangler', 'deploy'], path.join(ROOT, 'worker')) },
  { id: 'claude', name: 'Claude’s server (Vercel)', paths: ['mcp/src', 'mcp/package.json', 'mcp/scripts/online.js', 'src/constants/dayRules.json', 'src/constants/finance.json'], publish: () => run('node', ['mcp/scripts/online.js']) },
];

/** Whether anything under `paths` changed since `from`; a part never published from here counts as changed. */
const changed = (from, paths) => !from || git('diff', '--name-only', from, 'HEAD', '--', ...paths) !== '';

function plan() {
  const done = record();
  quiet('git', ['fetch', 'origin', 'main']);
  const ahead = Number(git('rev-list', '--count', 'origin/main..HEAD'));
  const behind = Number(git('rev-list', '--count', 'HEAD..origin/main'));
  const mac = !quiet('gh', ['release', 'view', `mac-v${version()}`, '--repo', REPO]);
  return { parts: PARTS.filter((part) => changed(done[part.id], part.paths)), ahead, behind, mac };
}

function publishSite() {
  // gh's sign-in, since pushing a workflow file needs more than the keychain's token allows.
  run('git', ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential', 'push', 'origin', 'HEAD:main']);
  const head = git('rev-parse', 'HEAD');
  console.log('Waiting for GitHub to build and put it online…');
  for (let tries = 0; tries < 20; tries += 1) {
    const id = execFileSync('gh', ['run', 'list', '--repo', REPO, '--commit', head, '--json', 'databaseId', '--jq', '.[0].databaseId'], { encoding: 'utf8' }).trim();
    if (id) return run('gh', ['run', 'watch', id, '--repo', REPO, '--exit-status']);
    execFileSync('sleep', ['3']);
  }
  throw new Error('GitHub did not start the publish: look at the Actions tab.');
}

async function main() {
  const dry = process.argv.includes('--dry');
  const notes = process.argv.includes('--notes') ? process.argv[process.argv.indexOf('--notes') + 1] : null;
  const { parts, ahead, behind, mac } = plan();

  const lines = [
    ...parts.map((part) => `• ${part.name}`),
    ...(ahead ? [`• The site (${ahead} new commit${ahead > 1 ? 's' : ''})`] : []),
    ...(mac ? [`• The Mac app ${version()}${notes ? '' : ' — needs --notes "what changed", or it is left out'}`] : []),
  ];
  console.log(lines.length ? `To publish:\n${lines.join('\n')}` : 'Everything published is up to date.');
  const uncommitted = git('status', '--porcelain') !== '';
  if (uncommitted) console.log('\nSomething is not committed yet: commit it first.');
  if (behind) console.log(`\nGitHub has ${behind} commit${behind > 1 ? 's' : ''} this copy lacks: pull first.`);
  if (dry || !lines.length) return;
  if (uncommitted || behind) process.exit(1);

  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question('\nPublish these? (y/N) ');
  prompt.close();
  if (answer.trim().toLowerCase() !== 'y') return console.log('Nothing was published.');

  for (const script of ['typecheck', 'test:run', 'build', 'check:size']) run('npm', ['run', script]);
  for (const part of parts) {
    console.log(`\n── ${part.name}`);
    part.publish();
    fs.writeFileSync(RECORD, `${JSON.stringify({ ...record(), [part.id]: git('rev-parse', 'HEAD') }, null, 2)}\n`);
  }
  if (ahead) { console.log('\n── The site'); publishSite(); }
  if (mac && notes) { console.log('\n── The Mac app'); run('desktop/chrome/scripts/release.sh', [notes]); }
  console.log('\nPublished.');
}

main().catch((error) => { console.error(`\n${error.message}`); process.exit(1); });
