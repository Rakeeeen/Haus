import type { Node as PMNode } from '@tiptap/pm/model';

/** The page's words as one string (a line per block), with the way from a place in the string to the editor and back. */
export function docText(doc: PMNode) {
  let text = '';
  const runs: { at: number; pos: number; length: number }[] = [];
  doc.descendants((node, pos) => {
    if (node.isTextblock && text) text += '\n';
    if (node.isText) {
      runs.push({ at: text.length, pos, length: node.text!.length });
      text += node.text;
    }
    return true;
  });
  const posAt = (index: number): number => {
    const run = runs.find((r) => index < r.at + r.length) ?? runs[runs.length - 1];
    return run ? run.pos + Math.max(0, Math.min(run.length, index - run.at)) : 0;
  };
  const indexAt = (pos: number): number => {
    let index = 0;
    for (const run of runs) {
      if (pos <= run.pos) break;
      index = run.at + Math.min(run.length, pos - run.pos);
    }
    return index;
  };
  /** The editor's range of the characters from `from` to `to`. */
  const range = (from: number, to: number) => ({ from: posAt(from), to: posAt(to - 1) + 1 });
  return { text, posAt, indexAt, range };
}
