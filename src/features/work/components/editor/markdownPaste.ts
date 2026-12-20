import { Extension, type Editor } from '@tiptap/core';
import { Fragment, Slice } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { fromOtherDialects, looksLikeMarkdown } from '@/domain/work/markdownDialects';

/** Lines a code editor says are a program's: those stay code. */
function isCode(event: ClipboardEvent): boolean {
  const from = event.clipboardData?.getData('vscode-editor-data');
  const language = from ? /"mode":"([^"]*)"/.exec(from)?.[1] : undefined;
  return !!language && language !== 'markdown' && language !== 'plaintext';
}

/** Puts Markdown at the cursor as the blocks it means. False when there is nothing in it to put. */
function insertMarkdown(editor: Editor, text: string): boolean {
  const json = editor.markdown?.parse(fromOtherDialects(text));
  if (!json?.content?.length) return false;
  const content: Fragment = editor.schema.nodeFromJSON(json).content;
  // A first or last plain line joins the line it is pasted into; a box, a list or a heading keeps its own shape.
  const open = (node: Fragment['firstChild']) => (node?.type.name === 'paragraph' ? 1 : 0);
  editor.view.dispatch(editor.state.tr.replaceSelection(new Slice(content, open(content.firstChild), open(content.lastChild))).scrollIntoView());
  return true;
}

/**
 * Markdown pasted as text (from a `.md` file, a chat, Notion) arrives as what it means, not as its marks. Plain words, text
 * copied from this editor, and anything pasted into a code block paste as they always did.
 */
export const MarkdownPaste = Extension.create({
  name: 'markdownPaste',
  // Asked before the code block's own paste, which would put a `.md` file copied from a code editor in a code block.
  priority: 1000,
  addProseMirrorPlugins() {
    const { editor } = this;
    return [new Plugin({
      props: {
        handlePaste: (view, event) => {
          const text = event.clipboardData?.getData('text/plain') ?? '';
          const ownCopy = event.clipboardData?.getData('text/html').includes('data-pm-slice');
          if (ownCopy || isCode(event) || view.state.selection.$from.parent.type.spec.code || !looksLikeMarkdown(text)) return false;
          return insertMarkdown(editor, text);
        },
      },
    })];
  },
});
