import { describe, expect, it } from 'vitest';
import { ancestorsOf, blankPage, childrenOf, descendantsOf, findPages, isPage, normalizePage, openedSaid, pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';

const page = (id: string, parentId: string | null, createdAt = `2026-12-0${id.length}T00:00:00.000Z`): Page =>
  ({ id, title: id, icon: '', markdown: '', parentId, projectId: null, createdAt, updatedAt: createdAt });

// حولها › ملخص › سياق, and القرارات beside ملخص.
const tree = [
  page('hawlaha', null, '2026-12-01T00:00:00.000Z'),
  page('decisions', 'hawlaha', '2026-12-03T00:00:00.000Z'),
  page('summary', 'hawlaha', '2026-12-02T00:00:00.000Z'),
  page('context', 'summary', '2026-12-04T00:00:00.000Z'),
  page('other', null, '2026-12-05T00:00:00.000Z'),
];

describe('pages', () => {
  it('tells a page from a note', () => {
    expect(isPage({ kind: 'page' })).toBe(true);
    expect(isPage({})).toBe(false);
  });

  it('lists the pages inside one, oldest first, and the top ones', () => {
    expect(childrenOf(tree, 'hawlaha').map((p) => p.id)).toEqual(['summary', 'decisions']);
    expect(childrenOf(tree, null).map((p) => p.id)).toEqual(['hawlaha', 'other']);
  });

  it('puts a page whose parent is gone at the top', () => {
    expect(childrenOf([page('lost', 'gone')], null).map((p) => p.id)).toEqual(['lost']);
  });

  it('walks up to the top page', () => {
    expect(ancestorsOf(tree, 'context').map((p) => p.id)).toEqual(['hawlaha', 'summary']);
    expect(ancestorsOf(tree, 'hawlaha')).toEqual([]);
  });

  it('survives a loop', () => {
    const loop = [page('a', 'b'), page('b', 'a')];
    expect(ancestorsOf(loop, 'a').map((p) => p.id)).toEqual(['b']);
    expect(descendantsOf(loop, 'a').map((p) => p.id)).toEqual(['b']);
  });

  it('finds everything inside a page, however deep', () => {
    expect(descendantsOf(tree, 'hawlaha').map((p) => p.id).sort()).toEqual(['context', 'decisions', 'summary']);
    expect(descendantsOf(tree, 'other')).toEqual([]);
  });

  it('makes a new page with the notes fields empty', () => {
    const at = new Date('2026-12-16T10:00:00.000Z');
    expect(blankPage('hawlaha', 'p1', at)).toEqual({
      kind: 'page', title: '', icon: '', markdown: '', parentId: 'hawlaha', projectId: 'p1', viewerUids: [], editorUids: [],
      createdAt: at.toISOString(), updatedAt: at.toISOString(),
    });
  });

  it('fills what an old page lacks, and names an untitled one', () => {
    expect(normalizePage({ id: 'x' })).toEqual({ id: 'x', title: '', icon: '', markdown: '', parentId: null, projectId: null, createdAt: '', updatedAt: '' });
    expect(pageTitle({ title: '  ' })).not.toBe('');
  });

  it('finds pages by words and project, the latest change first', () => {
    const p = (id: string, title: string, projectId: string | null, updatedAt: string) => normalizePage({ id, title, projectId, updatedAt });
    const all = [p('a', 'حولها', 'x', '2026-01-01'), p('b', 'القرارات', 'x', '2026-02-01'), p('c', 'Reading', null, '2026-03-01')];
    expect(findPages(all, '', '').map((q) => q.id)).toEqual(['c', 'b', 'a']);
    expect(findPages(all, '', 'x').map((q) => q.id)).toEqual(['b', 'a']);
    expect(findPages(all, 'read', '').map((q) => q.id)).toEqual(['c']);
  });
});

describe('when a page was last opened', () => {
  it('is said as today, yesterday, or the date', () => {
    const now = new Date(2026, 11, 28, 9);
    expect(openedSaid(new Date(2026, 11, 28, 1).toISOString(), now)).toBe('Today');
    expect(openedSaid(new Date(2026, 11, 27, 23).toISOString(), now)).toBe('Yesterday');
    expect(openedSaid(new Date(2026, 11, 20).toISOString(), now)).toBe('20 December');
  });
});
