import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

/** Classes pinned to a side don't turn around in Arabic: use ms- me- ps- pe- start- end- text-start text-end border-s rounded-s. */
const PINNED = /(?<![\w/-])(?:-?(?:ml|mr|pl|pr|left|right|rounded-l|rounded-r|border-l|border-r)-(?:\d|\[|auto|px|full)|text-left|text-right)(?![a-z])/;
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  if (entry.isDirectory()) return files(path);
  return /\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
});

describe('right to left', () => {
  it('animates no logical margin or padding, which framer-motion gives no unit', () => {
    const found = files('src').flatMap((path) => readFileSync(path, 'utf8').split('\n')
      .flatMap((line, i) => (/animate=.*(margin|padding|inset)Inline/.test(line) ? [`${path}:${i + 1}`] : [])));
    expect(found).toEqual([]);
  });

  it('has no class pinned to the left or the right', () => {
    const found = files('src')
      .flatMap((path) => readFileSync(path, 'utf8').split('\n').flatMap((line, i) => (PINNED.test(line) ? [`${path}:${i + 1}`] : [])));
    expect(found).toEqual([]);
  });

  const css = readFileSync('src/styles/global.css', 'utf8').split('\\').join('');
  const sources = () => files('src').map((path) => readFileSync(path, 'utf8')).join('\n');

  it('gives every faded ink a solid Arabic colour (see-through ink shows patches where letters join)', () => {
    const used = new Set(sources().match(/(?<![\w-])(?:[a-z-]+:)*text-(?:ink|rust|sepia|forest|paper|white|black)(?:-faded)?\/\d+/g));
    expect([...used].filter((name) => !css.includes(`.${name}`))).toEqual([]);
  });

  it('keeps a wider screen’s size winning over the Arabic size of the narrow one', () => {
    const small = /(?<![\w:-])text-(?:\[(?:8|9|10|11|12|13)px\]|xs|sm)(?![\w-])/;
    const wider = /(?<![\w-])(?:sm|md|lg|xl):text-(?:\[\d+px\]|xs|sm|base|\d?xl)(?![\w-])/g;
    const missing = sources().split('\n').filter((line) => small.test(line)).flatMap((line) => line.match(wider) ?? [])
      .filter((name) => !css.includes(`.${name}`));
    expect(missing).toEqual([]);
  });
});
