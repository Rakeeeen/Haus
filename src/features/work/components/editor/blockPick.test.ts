// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { BlockPick, deleteBlocks, moveBlocks, pickBlocks, pickedBlocks } from '@/features/work/components/editor/blockPick';

let editor: Editor;
const open = (markdown: string) => {
  editor = new Editor({ extensions: [StarterKit, Markdown, BlockPick], content: markdown, contentType: 'markdown' });
  return editor;
};
// A closed editor still has a short timer of its own to run; the page must outlive it.
afterEach(async () => { editor?.destroy(); await new Promise((done) => setTimeout(done, 30)); });
const text = () => editor.getMarkdown().trim();

describe('picked blocks', () => {
  it('move together and stay picked; undo puts them back', () => {
    open('# أ\n\nب\n\n- ج\n\nد');
    pickBlocks(editor, [0, 2]);
    expect(moveBlocks(editor, [0, 2], 4)).toEqual([1, 3, 0, 2]);
    expect(text().startsWith('ب\n\nد\n\n# أ\n\n- ج')).toBe(true);
    expect(pickedBlocks(editor.state)).toEqual([2, 3]);
    editor.commands.undo();
    expect(text().startsWith('# أ\n\nب\n\n- ج\n\nد')).toBe(true);
  });

  it('say so when a drop would move nothing', () => {
    open('أ\n\nب');
    expect(moveBlocks(editor, [1], 2)).toBeNull();
  });

  it('are deleted together, and putting the cursor in the text lets the pick go', () => {
    open('أ\n\nب\n\nج');
    pickBlocks(editor, [0, 2]);
    deleteBlocks(editor, [0, 2]);
    expect(text()).toBe('ب');
    pickBlocks(editor, [0]);
    editor.commands.setTextSelection(1);
    expect(pickedBlocks(editor.state)).toEqual([]);
  });
});
