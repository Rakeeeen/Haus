// What a first visit downloads before anything shows: the scripts and styles named by the built index.html, gzipped.
// It may not grow past the budget (docs/QUALITY.md, rule 6); lower the budget when it shrinks. Run after `npm run build`.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 610;
const html = readFileSync('dist/index.html', 'utf8');
const assets = [...new Set([...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]))];
if (!assets.length) throw new Error('No scripts found in dist/index.html: build first.');
const kb = assets.reduce((sum, asset) => sum + gzipSync(readFileSync(`dist/${asset}`)).length, 0) / 1024;
console.log(`First load: ${kb.toFixed(0)} kB gzipped in ${assets.length} files (budget ${BUDGET_KB} kB).`);
if (kb > BUDGET_KB) {
  console.error('Over the budget: make the first load smaller, or move what is new behind a lazy import.');
  process.exit(1);
}
