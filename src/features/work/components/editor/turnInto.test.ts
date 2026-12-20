// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Callout } from '@/features/work/components/editor/calloutNode';
import { Toggle, ToggleSummary } from '@/features/work/components/editor/toggleNode';
import { turnInto, turnTarget, type BlockKind } from '@/features/work/components/editor/turnInto';

let editor: Editor;
const open = (markdown: string) => {
  editor = new Editor({ extensions: [StarterKit, Markdown, TaskList, TaskItem, Toggle, ToggleSummary, Callout], content: markdown, contentType: 'markdown' });
  return editor;
};
// A closed editor still has a short timer of its own to run; the page must outlive it.
afterEach(async () => { editor?.destroy(); await new Promise((done) => setTimeout(done, 30)); });
/** The first block turned into `kind`, as it is then written. */
const turned = (markdown: string, kind: BlockKind) => {
  open(markdown);
  expect(turnInto(editor, 0, kind)).toBe(true);
  return editor.getMarkdown().trim();
};

describe('turnInto', () => {
  it('changes a title and keeps its words and their marks', () => {
    expect(turned('## عنوان **مهم**', 'text')).toBe('عنوان **مهم**');
    expect(turned('كلام', 'h1')).toBe('# كلام');
    expect(turned('كلام', 'todo')).toBe('- [ ] كلام');
  });

  it('opens a callout into what else it can be, keeping what is under its first line', () => {
    const box = '<aside data-icon="ph:leaf">\n\nالأول\n\n- تاني\n\n</aside>';
    expect(turned(box, 'h2')).toBe('## الأول\n\n- تاني');
    expect(turned(box, 'toggle')).toBe('<details>\n<summary>الأول</summary>\n\n- تاني\n\n</details>');
    expect(turned('عنوان', 'callout')).toBe('<aside data-icon="ph:lightbulb">\n\nعنوان\n\n</aside>');
  });

  it('turns a list into lines and lines of code back and forth', () => {
    expect(turned('- أ\n- ب', 'number')).toBe('1. أ\n2. ب');
    expect(turned('- أ\n- ب', 'text')).toBe('أ\n\nب');
    expect(turned('- أ\n- ب', 'code')).toBe('```\nأ\nب\n```');
    expect(turned('```\nx\ny\n```', 'bullet')).toBe('- x\n- y');
  });

  it('does nothing for the kind it already is', () => {
    open('# عنوان');
    expect(turnInto(editor, 0, 'h1')).toBe(false);
  });
});

describe('turnTarget', () => {
  const at = (markdown: string, pos: number) => {
    open(markdown).commands.setTextSelection(pos);
    const found = turnTarget(editor.state);
    return found === null ? null : editor.state.doc.nodeAt(found)!.type.name;
  };

  it("means the box for its only line, and the line itself in a box of several", () => {
    expect(at('<aside data-icon="ph:leaf">\n\nالأول\n\n</aside>', 3)).toBe('callout');
    expect(at('<aside data-icon="ph:leaf">\n\nالأول\n\nتاني\n\n</aside>', 3)).toBe('paragraph');
  });

  it('means the list for a line in it, and the toggle for its own line', () => {
    expect(at('- أ\n- ب', 4)).toBe('bulletList');
    expect(at('<details>\n<summary>سطر</summary>\n\nجوا\n\n</details>', 3)).toBe('toggle');
  });
});
