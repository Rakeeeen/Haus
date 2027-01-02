import { describe, expect, it } from 'vitest';
import { canComment, canEditShared, roleOnPage, findShared, shareCode, sharedPageLink, withGuest, withoutGuest, linkCode, sharedSight } from '@/domain/work/pageShare';

describe('inviting someone to a page', () => {
  it('adds and changes by e-mail, whatever its capitals, and keeps the list in step', () => {
    const one = withGuest({}, 'Sara@Example.com', 'read');
    expect(one).toEqual({ guests: { 'sara@example.com': 'read' }, guestEmails: ['sara@example.com'] });
    const two = withGuest(withGuest(one, 'ali@example.com', 'comment'), 'sara@example.com', 'edit');
    expect(two.guestEmails).toEqual(['ali@example.com', 'sara@example.com']);
    expect(roleOnPage(two, 'SARA@example.com')).toBe('edit');
  });

  it('takes someone off, leaving the others', () => {
    const both = withGuest(withGuest({}, 'a@x.com', 'read'), 'b@x.com', 'edit');
    expect(withoutGuest(both, 'A@x.com')).toEqual({ guests: { 'b@x.com': 'edit' }, guestEmails: ['b@x.com'] });
    expect(roleOnPage(withoutGuest(both, 'a@x.com'), 'a@x.com')).toBeNull();
  });

  it('lets a reader only read, a commenter comment, and an editor do both', () => {
    expect([canComment('read'), canComment('comment'), canComment('edit')]).toEqual([false, true, true]);
    expect([canEditShared('read'), canEditShared('comment'), canEditShared('edit'), canEditShared(null)]).toEqual([false, false, true, false]);
  });

  it('makes the address of a shared page', () => {
    expect(sharedPageLink('https://haus.rakeeeen.com/', 'p1')).toBe(`https://haus.rakeeeen.com/s/${shareCode('p1')}`);
    expect(shareCode('p1')).toMatch(/^[0-9a-z]{6}$/);
    expect(findShared([{ id: 'p1' }, { id: 'p2' }], { code: shareCode('p2') })?.id).toBe('p2');
    expect(findShared([{ id: 'p1' }], { id: 'p1' })?.id).toBe('p1');
    expect(findShared([{ id: 'p1' }], {})).toBeUndefined();
  });
});

describe('which page an address asks for', () => {
  it('reads a short link, an older long one, and nothing else', () => {
    expect(linkCode('/s/abc123')).toBe('abc123');
    expect(linkCode('/shared/page-9')).toBe(shareCode('page-9'));
    expect(linkCode('/work/pages')).toBeNull();
  });
});


describe('what someone sees of the pages shared with them', () => {
  const pages = [{ id: 'a' }, { id: 'b' }];

  it('is the page asked for, by its id or its code, even from the device’s own copy', () => {
    expect(sharedSight(pages, pages, { id: 'b' }, false)).toEqual({ kind: 'page', page: { id: 'b' } });
    expect(sharedSight(pages, pages, { code: shareCode('b') }, true)).toEqual({ kind: 'page', page: { id: 'b' } });
  });

  it('never swaps a page that isn’t theirs for another one of theirs', () => {
    expect(sharedSight(pages, pages, { code: shareCode('secret') }, true)).toEqual({ kind: 'notTheirs' });
  });

  it('is the first of theirs when no page was asked for, and nothing when none is shared', () => {
    expect(sharedSight(pages, pages, {}, true)).toEqual({ kind: 'page', page: { id: 'a' } });
    expect(sharedSight([], [], {}, true)).toEqual({ kind: 'nothing' });
  });

  it('says nothing is missing only once the server has answered', () => {
    expect(sharedSight(pages, pages, { id: 'secret' }, false)).toEqual({ kind: 'waiting' });
    expect(sharedSight([], [], {}, false)).toEqual({ kind: 'waiting' });
  });
});
