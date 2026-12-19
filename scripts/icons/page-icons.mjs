// Writes src/features/work/components/pageIcons.data.json: the icons a page can wear (Phosphor's filled set, MIT), with the group each sits under
// in the picker and the words it is found by. Run after updating @phosphor-icons/core: node scripts/icons/page-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { icons } from '@phosphor-icons/core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ASSETS = path.join(ROOT, 'node_modules/@phosphor-icons/core/assets/fill');

/** The picker's groups, in order. An icon goes in the first group whose test it passes (faces and hands before brands). */
const GROUPS = ['people', 'nature', 'food', 'activity', 'travel', 'objects', 'work', 'symbols', 'brands'];
const has = (i, ...categories) => i.categories.some((c) => categories.includes(c));
const tagged = (i, ...words) => i.tags.some((t) => words.includes(t));
const groupOf = (i) => {
  if (has(i, 'brands')) return 'brands';
  if (/^(smiley|user|users|person|hand|hands|heart|baby|ear|eye|eyes|eyeglasses|brain|tooth|skull|ghost|alien|robot|detective)($|-)/.test(i.name) || has(i, 'people')) return 'people';
  if (tagged(i, 'food', 'drink', 'drinks', 'fruit', 'meal', 'kitchen', 'cooking')) return 'food';
  if (has(i, 'games') || tagged(i, 'sport', 'sports', 'exercise', 'fitness')) return 'activity';
  if (has(i, 'nature', 'weather')) return 'nature';
  if (has(i, 'maps & travel')) return 'travel';
  if (has(i, 'arrows')) return 'symbols';
  if (has(i, 'objects', 'commerce', 'finances')) return 'objects';
  if (has(i, 'office', 'communications', 'technology & development', 'media', 'design', 'editor', 'system', 'health & wellness')) return 'work';
  return 'symbols';
};

const rows = icons.map((icon) => {
  const svg = fs.readFileSync(path.join(ASSETS, `${icon.name}-fill.svg`), 'utf8');
  const shapes = [...svg.matchAll(/<(\w+)/g)].map((m) => m[1]).filter((tag) => tag !== 'svg');
  if (shapes.some((tag) => tag !== 'path')) throw new Error(`${icon.name}: not only paths (${shapes})`);
  const d = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(' ');
  const words = [...new Set([...icon.name.split('-'), ...icon.tags.filter((t) => !t.includes('*'))])].join(' ').toLowerCase();
  return [icon.name, GROUPS.indexOf(groupOf(icon)), words, d];
});

// The faces lead their group, then hands and hearts: what a page is most often given.
const lead = (name) => [/^smiley/, /^hand/, /^heart/].findIndex((pattern) => pattern.test(name)) + 1 || 9;
rows.sort((a, b) => lead(a[0]) - lead(b[0]) || a[0].localeCompare(b[0]));

const out = path.join(ROOT, 'src/features/work/components/pageIcons.data.json');
fs.writeFileSync(out, `${JSON.stringify({ groups: GROUPS, icons: rows })}\n`);
console.log(`${rows.length} icons, ${Math.round(fs.statSync(out).size / 1024)} KB`);
console.log(GROUPS.map((g, at) => `${g} ${rows.filter((r) => r[1] === at).length}`).join(' · '));
