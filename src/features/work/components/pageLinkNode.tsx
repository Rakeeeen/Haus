import React from 'react';
import { Node } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react';
import { PageIcon } from '@/features/work/components/PageIcon';
import { IconPage } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** What a page block needs from the page it sits on: a page's title and icon now, opening one, and making a new one inside. */
export interface PageLinkHost {
  titleOf: (id: string) => string | null;
  iconOf: (id: string) => string;
  open: (id: string) => void;
  /** Makes a page inside this one and gives its id at once; absent for someone who may not. */
  create?: () => string;
}

export type HostRef = { readonly current: PageLinkHost | null };
/** Read through a function, so the editor (made once) reaches the page's latest: TipTap would copy a ref given as it was then. */
type PageLinkOptions = { now: () => PageLinkHost | null };

/**
 * How a page inside a page is written in the Markdown: a link of its own kind, on a line of its own —
 * `[Title](haus-page:<id>)`. Any Markdown reader shows it as a link; the title is the page's at the last save, and the
 * block on screen always shows the page's current one.
 */
export const PAGE_LINK = /^\[([^\]\n]*)\]\(haus-page:([\w-]+)\)[ \t]*(?:\n|$)/;
export const pageLinkMarkdown = (id: string, title: string): string => `[${title.replace(/[[\]\n]/g, ' ').trim()}](haus-page:${id})`;
/** A page's text without the block of page `id` (a page deleted from inside it). */
export const dropPageLink = (markdown: string, id: string): string =>
  markdown.replace(new RegExp(`^\\[[^\\]\\n]*\\]\\(haus-page:${id}\\)[ \\t]*(?:\\n|$)`, 'gm'), '').replace(/\n{3,}/g, '\n\n').trim();
/** The ids of the pages a page's text holds as blocks. */
export const linkedPageIds = (markdown: string): Set<string> => new Set([...markdown.matchAll(/\(haus-page:([\w-]+)\)/g)].map((m) => m[1]));

const PageLinkView: React.FC<ReactNodeViewProps> = ({ node, extension, selected, editor }) => {
  const host = (extension.options as PageLinkOptions).now();
  const id = node.attrs.id as string;
  const title = host?.titleOf(id) ?? (node.attrs.title as string);
  const icon = host?.iconOf(id) ?? '';
  return (
    <NodeViewWrapper contentEditable={false} data-drag-handle className="my-1">
      {/* A page's block opens it, as Notion's does: the whole line is the link. */}
      <button
        type="button" onClick={() => host?.open(id)}
        className={`group w-full flex items-center gap-2.5 py-1.5 px-1.5 -mx-1.5 rounded-[8px] text-start cursor-pointer transition-colors hover:bg-ink/6 ${selected && editor.isFocused ? 'bg-ink/8' : ''}`}
      >
        {icon ? <PageIcon value={icon} size={20} className="w-5" /> : <IconPage size={20} className="shrink-0 text-ink-mute" />}
        <span dir="auto" className="min-w-0 truncate font-semibold underline decoration-ink/25 underline-offset-[6px] group-hover:decoration-ink/60">{title.trim() || tr('Untitled')}</span>
      </button>
    </NodeViewWrapper>
  );
};

/** A page inside this page, as a block of the text. Only a page's editor has it (`NoteEditor` with `pages`). */
export const PageLink = Node.create<PageLinkOptions>({
  name: 'pageLink',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addOptions: () => ({ now: () => null }),
  addAttributes: () => ({ id: { default: '' }, title: { default: '' } }),
  parseHTML: () => [{ tag: 'div[data-page-link]', getAttrs: (el) => ({ id: (el as HTMLElement).dataset.pageLink ?? '' }) }],
  renderHTML: ({ node }) => ['div', { 'data-page-link': node.attrs.id }],
  addNodeView() { return ReactNodeViewRenderer(PageLinkView); },
  markdownTokenName: 'pageLink',
  markdownTokenizer: {
    name: 'pageLink',
    level: 'block',
    start: (src) => src.search(/^\[[^\]\n]*\]\(haus-page:/m),
    tokenize: (src) => {
      const found = PAGE_LINK.exec(src);
      return found ? { type: 'pageLink', raw: found[0], text: found[1], id: found[2] } : undefined;
    },
  },
  parseMarkdown: (token, helpers) => helpers.createNode('pageLink', { id: (token as { id?: string }).id ?? '', title: token.text ?? '' }),
  renderMarkdown(node) {
    const id = String(node.attrs?.id ?? '');
    return pageLinkMarkdown(id, this.options.now()?.titleOf(id) ?? String(node.attrs?.title ?? ''));
  },
});
