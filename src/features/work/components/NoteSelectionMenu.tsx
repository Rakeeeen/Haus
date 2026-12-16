import React from 'react';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { IconButton } from '@/ui/Button';
import { SELECTION_TOOLS } from '@/features/work/components/noteBlocks';

/**
 * Nothing sits over the page: the marks show in a small menu over the text only once some is selected, as in Notion (the
 * blocks are under "/"). It follows the selection itself (`useEditorState`), so the page isn't drawn again with every key.
 */
export const NoteSelectionMenu: React.FC<{ editor: Editor }> = ({ editor }) => {
  const on = useEditorState({ editor, selector: ({ editor: e }) => SELECTION_TOOLS.map((tool) => tool.isActive(e)) });
  return (
    <BubbleMenu
      editor={editor}
      // Text only: a page's block or a table cell picked whole is not something to make bold.
      shouldShow={({ editor: e, from, to }) => from !== to && e.isEditable && !e.isActive('pageLink') && !e.isActive('codeBlock')}
      className="flex gap-0.5 p-1 rounded-box bg-paper-dark border border-ink/14 shadow-[0_8px_24px_rgb(0_0_0/0.12)]"
    >
      {SELECTION_TOOLS.map((tool, i) => (
        <IconButton
          key={tool.label} size="sm" tone={on[i] ? 'ink' : 'ghost'} aria-label={tool.label} aria-pressed={on[i]} data-tip={tool.label}
          onMouseDown={(e) => e.preventDefault()} onClick={() => tool.run(editor)}
        >
          <tool.Icon size={16} />
        </IconButton>
      ))}
    </BubbleMenu>
  );
};
