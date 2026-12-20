// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Callout } from '@/features/work/components/editor/calloutNode';
import { Highlight, TextColor } from '@/features/work/components/editor/colorMarks';
import { makeToggle } from '@/features/work/components/editor/toggleKeys';
import { Toggle, ToggleSummary } from '@/features/work/components/editor/toggleNode';

let editor: Editor;
const open = (markdown: string) => {
  editor = new Editor({
    extensions: [StarterKit, Markdown, TaskList, TaskItem.configure({ nested: true }), Toggle, ToggleSummary, Callout, Highlight, TextColor],
    content: markdown,
    contentType: 'markdown',
  });
  return editor;
};
afterEach(() => editor?.destroy());

/** What is written is read back as the same blocks and written the same way again. */
const roundTrip = (markdown: string) => {
  const written = open(markdown).getMarkdown();
  editor.destroy();
  expect(open(written).getMarkdown()).toBe(written);
  return written;
};
const types = () => (editor.getJSON().content ?? []).map((node) => node.type);

describe('toggles', () => {
  const nested = '<details data-level="3">\n<summary>السياق</summary>\n\n- تاجر\n- فرد\n\n<details>\n<summary>شوية **ملاحظات**</summary>\n\n- [ ] خطوات قليلة\n\n</details>\n\n</details>\n\nبعدها';

  it('reads a heading toggle with another inside it, and writes them back', () => {
    expect(roundTrip(nested)).toBe(nested);
    expect(types()).toEqual(['toggle', 'paragraph']);
    const [outer] = editor.getJSON().content!;
    expect(outer.attrs?.level).toBe(3);
    expect(outer.content?.map((node) => node.type)).toEqual(['toggleSummary', 'bulletList', 'toggle']);
  });

  it('keeps one with nothing inside', () => {
    expect(roundTrip('<details>\n<summary>فاضية</summary>\n</details>')).toBe('<details>\n<summary>فاضية</summary>\n</details>');
  });

  it('turns the line the cursor is on into one', () => {
    open('عنوان');
    expect(makeToggle(editor, 0)).toBe(true);
    expect(editor.getMarkdown().trim()).toBe('<details>\n<summary>عنوان</summary>\n</details>');
  });
});

describe('callouts and colours', () => {
  it('reads a callout and writes it back', () => {
    const box = '<aside data-icon="ph:lightbulb">\n\nالمهم\n\n- حاجة\n\n</aside>';
    expect(roundTrip(box)).toBe(box);
    expect(types()).toEqual(['callout']);
  });

  it('reads a highlight and a colour, with bold words inside them', () => {
    const line = 'كلام <mark data-color="purple">**مهم** جدا</mark> و<span data-text-color="blue">أزرق</span>';
    expect(roundTrip(line)).toBe(line);
    const marks = editor.getJSON().content![0].content!.flatMap((part) => part.marks?.map((mark) => mark.type) ?? []);
    expect(new Set(marks)).toEqual(new Set(['highlight', 'bold', 'textColor']));
  });
});
