// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { linkedPageIds, PageLink } from '@/features/work/components/pageLinkNode';
import { dropPageLink } from '@/domain/work/pages';

const editorWith = (markdown: string, titles: Record<string, string> = {}) => new Editor({
  extensions: [StarterKit, Markdown, PageLink.configure({ now: () => ({ titleOf: (id: string) => titles[id] ?? null, iconOf: () => '', open: () => {}, create: () => 'new' }) })],
  content: markdown, contentType: 'markdown',
});

describe('a page inside a page', () => {
  it('reads its line as a page block and writes it back', () => {
    const e = editorWith('فوق\n\n[ملخص](haus-page:pg-2)\n\nتحت');
    expect(e.getJSON().content?.map((n) => n.type)).toEqual(['paragraph', 'pageLink', 'paragraph']);
    expect(e.getMarkdown()).toContain('[ملخص](haus-page:pg-2)');
    expect(e.getMarkdown()).toContain('تحت');
  });

  it('writes the page’s current title', () => {
    const e = editorWith('[old](haus-page:pg-2)', { 'pg-2': 'القرارات' });
    expect(e.getMarkdown()).toContain('[القرارات](haus-page:pg-2)');
  });

  it('leaves an ordinary link alone', () => {
    const e = editorWith('[site](https://example.com)');
    expect(e.getJSON().content?.[0].type).toBe('paragraph');
  });

  it('finds the pages a text holds', () => {
    expect([...linkedPageIds('a\n\n[x](haus-page:pg-2)\n\n[y](haus-page:pg-3)')]).toEqual(['pg-2', 'pg-3']);
  });

  it('takes a deleted page’s block out of the text', () => {
    expect(dropPageLink('فوق\n\n[x](haus-page:pg-2)\n\nتحت', 'pg-2')).toBe('فوق\n\nتحت');
    expect(dropPageLink('[x](haus-page:pg-22)', 'pg-2')).toBe('[x](haus-page:pg-22)');
  });
});
