/**
 * The rules in CLAUDE.md and docs/ARCHITECTURE.md, checked on every test run instead of only
 * written down: which layer may import which, who may touch Firebase or the icon library, no
 * native hover hints, no hardcoded icon line ends, no dev sign-in bypass left in, no file
 * past 400 lines. Every source file is read as TypeScript (not searched as text), so a
 * comment or a string never trips a rule.
 *
 * KNOWN_EXCEPTIONS lists what already broke a rule when this check arrived. It may only
 * shrink: an entry that no longer breaks its rule fails the test until it is removed.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'src');
const MAX_LINES = 400;

/** "rule: file → what it imports" for each break that was already there. Only ever remove lines. */
const KNOWN_EXCEPTIONS = new Set<string>([
  'ui-imports-props-only: ui/DatePicker.tsx → @/domain/work/tasks',
  'ui-imports-props-only: ui/PageHeader.tsx → @/domain/work/text',
  'ui-imports-props-only: ui/TimePicker.tsx → @/domain/clock',
]);

interface SourceFile {
  path: string; // relative to src/, with forward slashes
  lines: number;
  imports: string[];
  nativeTitles: number[];
  literalLineEnds: number[];
  mentionsDevBypass: boolean;
}

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listSourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

function readSource(full: string): SourceFile {
  const text = readFileSync(full, 'utf8');
  const kind = full.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const tree = ts.createSourceFile(full, text, ts.ScriptTarget.Latest, true, kind);
  const file: SourceFile = {
    path: relative(SRC, full).split(sep).join('/'),
    lines: text.split('\n').length,
    imports: [],
    nativeTitles: [],
    literalLineEnds: [],
    mentionsDevBypass: text.includes('__dev_skip_auth'),
  };
  const lineOf = (node: ts.Node) => tree.getLineAndCharacterOfPosition(node.getStart()).line + 1;

  const visit = (node: ts.Node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier
      && ts.isStringLiteral(node.moduleSpecifier)) {
      file.imports.push(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
      && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      file.imports.push(node.arguments[0].text);
    }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText();
      const element = node.parent.parent;
      const tag = ts.isJsxOpeningLikeElement(element) ? element.tagName.getText() : '';
      // A lowercase tag is a real DOM element: its `title` is the browser's own tooltip.
      if (name === 'title' && /^[a-z]/.test(tag)) file.nativeTitles.push(lineOf(node));
      if ((name === 'strokeLinecap' || name === 'strokeLinejoin') && node.initializer
        && ts.isStringLiteral(node.initializer)) file.literalLineEnds.push(lineOf(node));
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return file;
}

const isTest = (path: string) => /\.test\.tsx?$/.test(path) || path === 'setupTests.ts';
const files = listSourceFiles(SRC).map(readSource);
const appFiles = files.filter((file) => !isTest(file.path));
const layerOf = (path: string) => path.split('/')[0];
const featureOf = (path: string) => path.split('/')[1];

/** Every import that breaks a layer rule, as "rule: file → import". */
function importBreaks(): string[] {
  const breaks: string[] = [];
  for (const file of appFiles) {
    const layer = layerOf(file.path);
    for (const spec of file.imports) {
      const broke = (rule: string) => breaks.push(`${rule}: ${file.path} → ${spec}`);
      const target = spec.startsWith('@/') ? spec.slice(2).split('/')[0] : null;

      if (spec.startsWith('../')) broke('use-the-@-alias');
      if (/^@?firebase(\/|$)/.test(spec) && layer !== 'data') broke('only-data-talks-to-firebase');
      if (target === 'app' && layer !== 'app') broke('nothing-imports-the-app-shell');

      if (layer === 'domain' && (['features', 'ui', 'data', 'shared', 'app'].includes(target ?? '') || spec === 'react')) {
        broke('domain-is-pure');
      }
      if (layer === 'data' && target === 'features') broke('data-knows-no-screen');
      if (layer === 'shared' && target === 'features') broke('shared-knows-no-screen');
      if (layer === 'ui' && ['domain', 'data', 'features', 'shared'].includes(target ?? '')) broke('ui-imports-props-only');
      if (layer === 'features' && target === 'features' && spec.split('/')[2] !== featureOf(file.path)) {
        broke('no-feature-reaches-into-another');
      }
    }
  }
  return breaks;
}

describe('Haus architecture rules (CLAUDE.md, docs/ARCHITECTURE.md)', () => {
  it('found the source files', () => {
    expect(appFiles.length).toBeGreaterThan(100);
  });

  it('every import follows the layer rules', () => {
    const fresh = importBreaks().filter((entry) => !KNOWN_EXCEPTIONS.has(entry));
    expect(fresh).toEqual([]);
  });

  it('the known exceptions only shrink: a fixed one is taken off the list', () => {
    const current = new Set(importBreaks());
    const fixed = [...KNOWN_EXCEPTIONS].filter((entry) => !current.has(entry));
    expect(fixed).toEqual([]);
  });

  it('no DOM element uses the browser\'s title tooltip (use data-tip)', () => {
    const found = appFiles.flatMap((file) => file.nativeTitles.map((line) => `${file.path}:${line}`));
    expect(found).toEqual([]);
  });

  it('no SVG hardcodes its line ends (use ICON_STROKE_LINECAP / ICON_STROKE_LINEJOIN)', () => {
    const found = appFiles.flatMap((file) => file.literalLineEnds.map((line) => `${file.path}:${line}`));
    expect(found).toEqual([]);
  });

  it('no dev sign-in bypass is left in', () => {
    const found = files.filter((file) => file.mentionsDevBypass && file.path !== 'architecture.test.ts');
    expect(found.map((file) => file.path)).toEqual([]);
  });

  it(`no file is longer than ${MAX_LINES} lines (generated *.data.ts aside)`, () => {
    const long = appFiles
      .filter((file) => !file.path.endsWith('.data.ts') && file.lines > MAX_LINES)
      .map((file) => `${file.path} (${file.lines})`);
    expect(long).toEqual([]);
  });

  // The docs are kept on Hamed's machine, not in the public repository: where they are absent there is nothing to check.
  it.skipIf(!existsSync(join(ROOT, 'docs/ARCHITECTURE.md')))('every top-level folder under src/ is described in docs/ARCHITECTURE.md', () => {
    const architecture = readFileSync(join(ROOT, 'docs/ARCHITECTURE.md'), 'utf8');
    const folders = readdirSync(SRC).filter((name) => statSync(join(SRC, name)).isDirectory());
    expect(folders.filter((name) => !architecture.includes(`  ${name}/`))).toEqual([]);
  });
});
