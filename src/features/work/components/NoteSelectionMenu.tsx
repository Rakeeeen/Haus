import React, { useState } from 'react';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { IconButton } from '@/ui/Button';
import { SELECTION_TOOLS } from '@/features/work/components/noteBlocks';
import { ColorMenu } from '@/features/work/components/editor/ColorMenu';
import { IconColors, IconComment, IconHighlight } from '@/ui/icons';
import { commentOn } from '@/features/work/components/editor/commentLayer';
import type { EditorComments } from '@/features/work/useInlineComments';
import { tr } from '@/lib/i18n';

/**
 * Nothing sits over the page: the marks show in a small menu over the text only once some is selected, as in Notion (the
 * blocks are under "/"). The highlighter and the ink open their colours under the marks. It follows the selection itself (`useEditorState`), so the page isn't drawn again with every key.
 */
export const NoteSelectionMenu: React.FC<{ editor: Editor; comments?: EditorComments }> = ({ editor, comments }) => {
  const comment = () => {
    const { from, to } = editor.state.selection;
    const on = commentOn(editor.view, from, to);
    if (!on || !comments) return;
    // The selection is let go, so this menu steps aside for the comment.
    editor.commands.setTextSelection(to);
    editor.commands.blur();
    comments.compose(on.anchor, on.at);
  };
  const on = useEditorState({ editor, selector: ({ editor: e }) => SELECTION_TOOLS.map((tool) => tool.isActive(e)) });
  const [colors, setColors] = useState<'highlight' | 'textColor' | null>(null);
  const opener = (mark: 'highlight' | 'textColor', label: string, Icon: React.FC<{ size?: number }>) => (
    <IconButton
      size="sm" tone={colors === mark ? 'ink' : 'ghost'} aria-label={label} aria-expanded={colors === mark} data-tip={label}
      onMouseDown={(e) => e.preventDefault()} onClick={() => setColors(colors === mark ? null : mark)}
    >
      <Icon size={16} />
    </IconButton>
  );
  return (
    <BubbleMenu
      editor={editor}
      // Kept inside the window: a line by the page's edge would push it off.
      options={{ shift: { padding: 8 } }}
      // Text only: a page's block or a table cell picked whole is not something to make bold.
      shouldShow={({ editor: e, from, to }) => from !== to && e.isEditable && !e.isActive('pageLink') && !e.isActive('codeBlock')}
      className="flex flex-col gap-1 p-1 rounded-box bg-paper-dark border border-ink/14 shadow-[0_8px_24px_rgb(0_0_0/0.12)]"
    >
      <div className="flex gap-0.5 justify-center">
      {SELECTION_TOOLS.map((tool, i) => (
        <IconButton
          key={tool.label} size="sm" tone={on[i] ? 'ink' : 'ghost'} aria-label={tool.label} aria-pressed={on[i]} data-tip={tool.label}
          onMouseDown={(e) => e.preventDefault()} onClick={() => tool.run(editor)}
        >
          <tool.Icon size={16} />
        </IconButton>
      ))}
        {opener('highlight', tr('Highlight'), IconHighlight)}
        {opener('textColor', tr('Text color'), IconColors)}
        {comments?.canWrite && (
          <IconButton size="sm" tone="ghost" aria-label={tr('Comment')} data-tip={tr('Comment')} onMouseDown={(e) => e.preventDefault()} onClick={comment}>
            <IconComment size={16} />
          </IconButton>
        )}
      </div>
      {colors && <ColorMenu editor={editor} mark={colors} onDone={() => setColors(null)} />}
    </BubbleMenu>
  );
};
