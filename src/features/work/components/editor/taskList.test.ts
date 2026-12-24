// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { CheckList } from '@/features/work/components/editor/taskList';

const read = (list: typeof TaskList, markdown: string) =>
  new Editor({ extensions: [StarterKit, Markdown, list, TaskItem.configure({ nested: true })], content: markdown, contentType: 'markdown' }).getJSON();

describe('the checklist reader', () => {
  it.each([
    '- [ ] one\n- [x] two\n\nThen words.',
    '- [ ] one\n  - [ ] inside\n  - a plain bullet inside\n\n- [ ] after a gap',
    '- [ ] one\n\n  still of the first\n\n## A heading\n\n- [x] another list',
    'Words first.\n- [ ] then a box\nand a line at the margin',
    '- a plain list\n- of two\n\n- [ ] a box',
  ])('reads a page as TipTap’s own does: %j', (markdown) => {
    expect(read(CheckList, markdown)).toEqual(read(TaskList, markdown));
  });
});
