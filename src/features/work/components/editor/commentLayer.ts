import { textRects } from '@/features/work/components/editor/textBox';
import { Extension } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { anchorOf, findAnchor, type CommentAnchor, type CommentThread } from '@/domain/work/commentAnchor';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN, ICON_STROKE_WIDTH } from '@/ui/icons';
import { docText } from '@/features/work/components/editor/docText';
import { tr } from '@/lib/i18n';

/** What the page's editor knows of its comments. */
interface CommentsHost {
  threads: readonly CommentThread[];
  /** The thread that is open. */
  active: string | null;
  open: (key: string, at: DOMRect) => void;
  /** Threads whose words are no longer in the page. */
  missing: (keys: string[]) => void;
}
/** Read through a function: the editor is made once, and TipTap would copy an object (a ref) given to it as it was then. */
export type CommentsNow = () => CommentsHost | null;

const BUBBLE = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="${ICON_STROKE_WIDTH}" stroke-linecap="${ICON_STROKE_LINECAP}" stroke-linejoin="${ICON_STROKE_LINEJOIN}" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-.9L3 20.5l1.6-4.4a8.4 8.4 0 1 1 16.4-4.6Z"/></svg>`;

export const commentKey = new PluginKey<DecorationSet>('pageComments');

/** What a comment on the words from `from` to `to` hangs on, and where on screen they end. */
export function commentOn(view: EditorView, from: number, to: number): { anchor: CommentAnchor; at: DOMRect } | null {
  const words = docText(view.state.doc);
  const anchor = anchorOf(words.text, words.indexAt(from), words.indexAt(to));
  if (!anchor.quote.trim()) return null;
  const pieces = textRects(view, from, to);
  const end = pieces[pieces.length - 1] ?? view.coordsAtPos(from);
  return { anchor, at: new DOMRect(end.left, end.top, 0, end.bottom - end.top) };
}

function mark(thread: CommentThread, host: CommentsHost) {
  return (view: EditorView) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'comment-mark';
    button.contentEditable = 'false';
    button.dataset.thread = thread.key;
    button.setAttribute('aria-label', tr('Open the comment'));
    button.dataset.tip = tr('Open the comment');
    button.innerHTML = BUBBLE + (thread.comments.length > 1 ? `<span>${thread.comments.length}</span>` : '');
    // The press stays here: the open comment would take it for a press elsewhere and close before the click.
    button.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
    button.addEventListener('click', () => { if (view.dom.isConnected) host.open(thread.key, button.getBoundingClientRect()); });
    return button;
  };
}

/** The commented words washed in, each with a small bubble after it; the ones that can't be found are reported. */
function decorate(doc: PMNode, now: CommentsNow): DecorationSet {
  const host = now();
  if (!host?.threads.length) { host?.missing([]); return DecorationSet.empty; }
  const words = docText(doc);
  const marks: Decoration[] = [];
  const missing: string[] = [];
  for (const thread of host.threads) {
    const at = findAnchor(words.text, thread);
    if (at < 0) { missing.push(thread.key); continue; }
    const { from, to } = words.range(at, at + thread.quote.length);
    const open = host.active === thread.key;
    marks.push(Decoration.inline(from, to, { class: open ? 'commented commented-open' : 'commented' }));
    marks.push(Decoration.widget(to, mark(thread, host), { side: 1, key: `${thread.key}:${thread.comments.length}` }));
  }
  host.missing(missing);
  return DecorationSet.create(doc, marks);
}

export const CommentLayer = Extension.create<{ now: CommentsNow }>({
  name: 'pageComments',
  addOptions: () => ({ now: () => null }),
  addProseMirrorPlugins() {
    const { now } = this.options;
    return [new Plugin<DecorationSet>({
      key: commentKey,
      state: {
        init: (_, state) => decorate(state.doc, now),
        // Drawn again when the writing changes, or when the comments do (`commentKey` meta).
        apply: (tr, old) => (tr.docChanged || tr.getMeta(commentKey) ? decorate(tr.doc, now) : old),
      },
      props: { decorations: (state) => commentKey.getState(state) },
    })];
  },
});
