import type { Editor } from '@tiptap/core';
import { Fragment, type Node as PMNode, type Schema } from '@tiptap/pm/model';
import { TextSelection, type EditorState } from '@tiptap/pm/state';
import { CALLOUT_ICON } from '@/features/work/components/editor/calloutNode';

/** Notion's "Turn into": a block that is already written becomes another kind, keeping its words and what is inside it. */

export type BlockKind = 'text' | 'h1' | 'h2' | 'h3' | 'bullet' | 'number' | 'todo' | 'toggle' | 'callout' | 'quote' | 'code';

/** What can be turned: a table, a page's block or a divider stays what it is. */
const TURNABLE = new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'toggle', 'callout', 'blockquote', 'codeBlock']);
const BOXES = new Set(['callout', 'blockquote', 'toggle']);

export const canTurn = (node: PMNode): boolean => TURNABLE.has(node.type.name);

export function kindOf(node: PMNode): BlockKind | null {
  if (node.type.name === 'heading') return `h${Math.min(3, node.attrs.level as number)}` as BlockKind;
  const kinds: Record<string, BlockKind> = {
    paragraph: 'text', bulletList: 'bullet', orderedList: 'number', taskList: 'todo', toggle: 'toggle', callout: 'callout', blockquote: 'quote', codeBlock: 'code',
  };
  return kinds[node.type.name] ?? null;
}

/** A line of words, and the blocks that hang under it. */
interface Line { words: Fragment; under: PMNode[] }

const rest = (node: PMNode, from = 1): PMNode[] => {
  const found: PMNode[] = [];
  node.forEach((child, _offset, i) => { if (i >= from) found.push(child); });
  return found;
};

function linesOf(node: PMNode, schema: Schema): Line[] {
  switch (node.type.name) {
    case 'paragraph':
    case 'heading': return [{ words: node.content, under: [] }];
    case 'codeBlock': return node.textContent.split('\n').map((text) => ({ words: text ? Fragment.from(schema.text(text)) : Fragment.empty, under: [] }));
    case 'bulletList':
    case 'orderedList':
    case 'taskList': return rest(node, 0).map((item) => ({ words: item.firstChild?.content ?? Fragment.empty, under: rest(item) }));
    case 'toggle': return [{ words: node.firstChild!.content, under: rest(node) }];
    default: {
      // A callout or a quote: a single block inside is what it says; else its opening line, with the others under it.
      if (node.childCount === 1) return linesOf(node.firstChild!, schema);
      const first = node.firstChild!;
      return [first.isTextblock ? { words: first.content, under: rest(node) } : { words: Fragment.empty, under: rest(node, 0) }];
    }
  }
}

function build(kind: BlockKind, lines: Line[], schema: Schema): PMNode[] {
  const { nodes } = schema;
  const paragraph = (words: Fragment) => nodes.paragraph.create(null, words);
  const plain = () => lines.flatMap((line) => [paragraph(line.words), ...line.under]);
  const list = (type: string, item: string) => [nodes[type].create(null, lines.map((line) => nodes[item].create(null, [paragraph(line.words), ...line.under])))];
  switch (kind) {
    case 'text': return plain();
    case 'h1':
    case 'h2':
    case 'h3': return lines.flatMap((line) => [nodes.heading.create({ level: Number(kind[1]) }, line.words), ...line.under]);
    case 'bullet': return list('bulletList', 'listItem');
    case 'number': return list('orderedList', 'listItem');
    case 'todo': return list('taskList', 'taskItem');
    case 'toggle': return lines.map((line) => nodes.toggle.create({ level: 0, open: true }, [nodes.toggleSummary.create(null, line.words), ...line.under]));
    case 'callout': return [nodes.callout.create({ icon: CALLOUT_ICON }, plain())];
    case 'quote': return [nodes.blockquote.create(null, plain())];
    case 'code': {
      const text = lines.flatMap((line) => [line.words.textBetween(0, line.words.size, '\n', '\n'), ...line.under.map((n) => n.textContent)]).join('\n');
      return [nodes.codeBlock.create(null, text ? schema.text(text) : null)];
    }
  }
}

/** Turns the block at `pos` into `kind`, the cursor left on it. */
export function turnInto(editor: Editor, pos: number, kind: BlockKind): boolean {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node || !canTurn(node) || kindOf(node) === kind) return false;
  const tr = state.tr.replaceWith(pos, pos + node.nodeSize, build(kind, linesOf(node, state.schema), state.schema));
  view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1))).scrollIntoView());
  return true;
}

/**
 * The block the cursor means: the innermost one that stands on its own, in the page or inside a box — except that the only
 * line of a callout or a quote means the box itself. Null when there is none to turn.
 */
export function turnTarget(state: EditorState): number | null {
  const { $from } = state.selection;
  let found: number | null = null;
  for (let depth = 1; depth <= $from.depth; depth++) {
    const node = $from.node(depth);
    const parent = $from.node(depth - 1);
    const free = depth === 1 || (BOXES.has(parent.type.name) && (parent.type.name === 'toggle' || parent.childCount > 1));
    if (free && canTurn(node)) found = $from.before(depth);
  }
  return found;
}
