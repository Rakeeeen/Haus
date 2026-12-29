import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The rules of docs/QUALITY.md that a machine can hold, beside the layer rules of `src/architecture.test.ts`. They run
 * with every test run, so with every publish. When one fails, the code is what changes; a baseline below only goes down.
 */
const files = (dir: string, ext: RegExp): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return files(path, ext);
  return ext.test(name) ? [path] : [];
});

/**
 * Animating a size or a position in the layout makes the browser lay the page out again on every frame (QUALITY 5). These
 * are the ones there already are; the plan's step ب takes the Home ones out.
 */
const LAYOUT_MOTION: Record<string, number> = {
  'src/features/home/components/Strip.tsx': 3,
  'src/styles/global.css': 4,
};
const SIZE = 'height|width|marginTop|marginBottom|top|left|right';
const ANIMATED = new RegExp(`animate=\\{\\{[^}]*\\b(${SIZE})\\b`);
const TRANSITIONED = /transition(-property)?:[^;]*(?<![-\w])(height|width|min-height|max-height|margin[a-z-]*|top|left|right)(?![-\w])/;

describe('motion (QUALITY 5)', () => {
  it('adds no new animation of a size or a place in the layout', () => {
    const found: Record<string, number> = {};
    for (const path of files('src', /\.(tsx|css)$/).filter((p) => !p.includes('.test.'))) {
      const rule = path.endsWith('.css') ? TRANSITIONED : ANIMATED;
      const count = readFileSync(path, 'utf8').split('\n').filter((line) => rule.test(line)).length;
      if (count) found[path] = count;
    }
    expect(found).toEqual(LAYOUT_MOTION);
  });
});

// The description is kept on Hamed's machine, not in the public repository: where it is absent there is nothing to check.
describe.skipIf(!existsSync('docs/SPEC.md'))('the written behaviour (QUALITY 1)', () => {
  const written = existsSync('docs/SPEC.md') ? readFileSync('docs/SPEC.md', 'utf8') : '';
  const numbers = [...written.matchAll(/^- \*\*(\d+\.\d+)\*\*/gm)].map((m) => m[1]);
  it('gives every rule a number of its own', () => {
    expect(numbers.filter((n, i) => numbers.indexOf(n) !== i)).toEqual([]);
  });
  it('holds every number the code points at', () => {
    const pointed = files('src', /\.tsx?$/).flatMap((path) => [...readFileSync(path, 'utf8').matchAll(/SPEC (\d+\.\d+)/g)].map((m) => ({ path, n: m[1] })));
    expect(pointed.filter(({ n }) => !numbers.includes(n))).toEqual([]);
  });
});

describe('the Mac tab bar', () => {
  // It is `sticky` against the page's own scroll. A box around it that hides what overflows becomes a scroller of its own,
  // and the bar then leaves with the page. `clip` cuts the same and scrolls nothing.
  it('has no box around it that hides overflow', () => {
    expect(readFileSync('src/app/App.tsx', 'utf8')).not.toMatch(/overflow(-[xy])?-hidden/);
  });
});
