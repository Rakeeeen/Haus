import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/core';
import { commentOn } from '@/features/work/components/editor/commentLayer';
import type { EditorComments } from '@/features/work/useInlineComments';
import { Button } from '@/ui/Button';
import { IconComment } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * For someone who may comment but not write: picking words in the page offers "Comment" under them. (A writer has it in the
 * menu over their selection.) The browser's own selection is read, since a page that can't be typed in keeps none of its own.
 */
export const SelectionCommentButton: React.FC<{ editor: Editor; comments: EditorComments }> = ({ editor, comments }) => {
  const [picked, setPicked] = useState<{ from: number; to: number; box: DOMRect } | null>(null);

  useEffect(() => {
    const read = () => {
      const selection = window.getSelection();
      const root = editor.view.dom;
      if (!selection || selection.isCollapsed || !selection.rangeCount) return setPicked(null);
      const range = selection.getRangeAt(0);
      if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return setPicked(null);
      const from = editor.view.posAtDOM(range.startContainer, range.startOffset);
      const to = editor.view.posAtDOM(range.endContainer, range.endOffset);
      setPicked(to > from ? { from, to, box: range.getBoundingClientRect() } : null);
    };
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, [editor]);

  if (!picked) return null;
  const start = () => {
    const on = commentOn(editor.view, picked.from, picked.to);
    if (on) comments.compose(on.anchor, on.at);
    window.getSelection()?.removeAllRanges();
  };
  return createPortal(
    <div className="absolute z-[10000]" style={{ top: picked.box.bottom + window.scrollY + 8, left: Math.max(8, picked.box.left + picked.box.width / 2 - 48) + window.scrollX }}>
      <Button size="sm" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={start}>
        <IconComment size={14} />
        {tr('Comment')}
      </Button>
    </div>,
    document.body,
  );
};
