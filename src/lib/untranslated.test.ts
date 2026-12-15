import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Words written straight into the screen would stay English in Arabic. Everything on screen goes through `tr()` (lib/i18n),
 * so no component may hold English text of its own: not between tags, not in a hint or a label, not as a branch of `? :`.
 */
const WORDS = /[A-Za-z]{2,}/;
/** Attributes and object keys whose value is read by a person. */
const SPOKEN = new Set(['data-tip', 'aria-label', 'placeholder', 'title', 'alt', 'label', 'submitLabel', 'hint']);
/** Names that are the same in both languages, and unit letters drawn beside figures. */
// Names kept as they are in both languages (a language is named in itself, so English stays "English" on the Arabic page).
const SAME = new Set(['Haus', 'ESC', 'Google', 'Payit', 'InstaPay', '24K', '21K', 'K', 'CIB', 'English']);

const sources = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return sources(path);
  return /\.tsx$/.test(name) && !/\.test\.|Preview\.tsx$/.test(name) ? [path] : [];
});

/** Every string that can end up on screen from `node`, through `? :`, `&&`, `||`, `??` and templates, but not through calls. */
function literals(node: ts.Node): string[] {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isTemplateExpression(node)) return [node.head.text, ...node.templateSpans.flatMap((s) => [...literals(s.expression), s.literal.text])];
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)];
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.PlusToken].includes(node.operatorToken.kind)) {
    return [...literals(node.left), ...literals(node.right)];
  }
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return literals(node.expression);
  return [];
}

function found(path: string): string[] {
  const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: string[] = [];
  const check = (texts: string[], at: ts.Node) => {
    for (const text of texts) {
      const words = text.trim();
      if (WORDS.test(words) && !SAME.has(words)) out.push(`${path}:${file.getLineAndCharacterOfPosition(at.getStart()).line + 1} ${words}`);
    }
  };
  const walk = (node: ts.Node) => {
    if (ts.isJsxText(node)) check([node.text], node);
    else if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
      // A <style> block's own text is CSS, not words.
      if (!(ts.isJsxElement(node.parent) && node.parent.openingElement.tagName.getText() === 'style')) check(literals(node.expression), node);
    }
    else if (ts.isJsxAttribute(node) && SPOKEN.has(node.name.getText()) && node.initializer) {
      const value = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (value) check(literals(value), node);
    } else if (ts.isPropertyAssignment(node) && SPOKEN.has(node.name.getText().replace(/['"]/g, ''))) check(literals(node.initializer), node);
    ts.forEachChild(node, walk);
  };
  walk(file);
  return out;
}

describe('every word on screen is translated', () => {
  it('has no English written straight into a component', () => {
    expect(sources('src').flatMap(found)).toEqual([]);
  });
});
