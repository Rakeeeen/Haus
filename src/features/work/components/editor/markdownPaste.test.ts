// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { Callout } from '@/features/work/components/editor/calloutNode';
import { MarkdownPaste } from '@/features/work/components/editor/markdownPaste';
import { Toggle, ToggleSummary } from '@/features/work/components/editor/toggleNode';

let editor: Editor;
const open = (content = '') => {
  editor = new Editor({ extensions: [StarterKit, Markdown, Toggle, ToggleSummary, Callout, MarkdownPaste], content, contentType: 'markdown' });
  editor.commands.focus('end');
  return editor;
};
// A closed editor still has a short timer of its own to run; the page must outlive it.
afterEach(async () => { editor?.destroy(); await new Promise((done) => setTimeout(done, 30)); });

const paste = (text: string, extra: Record<string, string> = {}) => {
  const data: Record<string, string> = { 'text/plain': text, ...extra };
  const event = { clipboardData: { getData: (type: string) => data[type] ?? '' } } as unknown as ClipboardEvent;
  return editor.view.someProp('handlePaste', (handle) => handle(editor.view, event, editor.state.selection.content())) ?? false;
};
const types = () => (editor.getJSON().content ?? []).map((node) => node.type);

describe('pasting Markdown', () => {
  it('arrives as blocks, another tool\'s toggle and callout included', () => {
    open();
    expect(paste('# عنوان\n\n- حاجة\n\n<aside>\n💡 مهم\n</aside>\n\n<details><summary>افتحني</summary>\n\tجوا\n</details>')).toBe(true);
    expect(types().slice(0, 4)).toEqual(['heading', 'bulletList', 'callout', 'toggle']);
  });

  it('reads a Markdown file copied from a code editor, and leaves a program as code', () => {
    open();
    expect(paste('## عنوان', { 'vscode-editor-data': '{"mode":"markdown"}' })).toBe(true);
    expect(types()[0]).toBe('heading');
    open();
    paste('# a comment', { 'vscode-editor-data': '{"mode":"python"}' });
    expect(types()[0]).toBe('codeBlock');
  });

  it('joins the line it is pasted into', () => {
    open('قبل');
    expect(paste('**بعد**')).toBe(true);
    expect(editor.getMarkdown().trim()).toBe('قبل**بعد**');
  });

  it('leaves plain words, its own copies and code blocks to the usual paste', () => {
    open();
    expect(paste('كلام عادي')).toBe(false);
    expect(paste('- حاجة', { 'text/html': '<ul data-pm-slice="1 1 []"></ul>' })).toBe(false);
    open('```\ncode\n```');
    editor.commands.setTextSelection(3);
    expect(paste('- حاجة')).toBe(false);
  });
});
