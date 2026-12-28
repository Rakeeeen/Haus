import React, { useState } from 'react';
import { Node } from '@tiptap/core';
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react';
import { IconPicker } from '@/features/work/components/IconPicker';
import { PageIcon } from '@/shared/work/PageIcon';
import { htmlBlockEnd } from '@/features/work/components/editor/htmlBlock';
import { Pressable } from '@/ui/Pressable';
import { tr } from '@/lib/i18n';

export const CALLOUT_ICON = 'ph:lightbulb';
const OPENING = /^<aside data-icon="([^"]*)">[ \t]*(?:\n|$)/;

const CalloutView: React.FC<ReactNodeViewProps> = ({ node, updateAttributes, editor }) => {
  const [picking, setPicking] = useState(false);
  const icon = (node.attrs.icon as string) || CALLOUT_ICON;
  return (
    // The direction comes from the box's first line (lineDirection.ts), so its icon stands on the side the words start from.
    <NodeViewWrapper className="callout">
      <div contentEditable={false} className="relative shrink-0">
        <Pressable
          disabled={!editor.isEditable} onClick={() => setPicking(true)} aria-label={tr('Page icon')}
          className="callout-icon grid place-items-center w-8 h-8 rounded-[8px] transition-colors enabled:hover:bg-ink/6"
        ><PageIcon value={icon} size={20} /></Pressable>
        {picking && <IconPicker value={icon} onPick={(next) => updateAttributes({ icon: next || CALLOUT_ICON })} onClose={() => setPicking(false)} />}
      </div>
      <NodeViewContent className="callout-body" />
    </NodeViewWrapper>
  );
};

/** Notion's callout: a box with an icon around what matters. Written `<aside data-icon="ph:…">` … `</aside>`. */
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({ icon: { default: CALLOUT_ICON, parseHTML: (el: HTMLElement) => el.dataset.icon || CALLOUT_ICON } }),
  parseHTML: () => [{ tag: 'aside' }],
  renderHTML: ({ node }) => ['aside', { 'data-icon': node.attrs.icon }, 0],
  addNodeView() { return ReactNodeViewRenderer(CalloutView); },

  markdownTokenName: 'callout',
  markdownTokenizer: {
    name: 'callout',
    level: 'block',
    start: (src) => src.search(/^<aside\b/m),
    tokenize: (src, _tokens, lexer) => {
      const head = OPENING.exec(src);
      const block = head && htmlBlockEnd(src, 'aside', head[0].length);
      if (!head || !block) return undefined;
      return { type: 'callout', raw: block.raw, icon: head[1], tokens: lexer.blockTokens(block.body) };
    },
  },
  parseMarkdown: (token, helpers) => {
    const inside = (helpers.parseBlockChildren ?? helpers.parseChildren)(token.tokens || []);
    return helpers.createNode('callout', { icon: (token as { icon?: string }).icon || CALLOUT_ICON }, inside.length ? inside : [helpers.createNode('paragraph')]);
  },
  renderMarkdown: (node, helpers) => `<aside data-icon="${node.attrs?.icon ?? CALLOUT_ICON}">\n\n${helpers.renderChildren(node.content ?? [], '\n\n')}\n\n</aside>`,
});
