/**
 * Inviting someone to one page: they see that page and what is inside it, and nothing else of Haus. Each page carries who is
 * invited to it (`guests`, by e-mail, and the same e-mails in `guestEmails` for their one query), written by Hamed's app onto
 * the shared page and every page inside it, since the rules look at one page at a time. firestore.rules enforces the roles.
 */
export type PageRole = 'read' | 'comment' | 'edit';

export interface PageShare {
  guests: Record<string, PageRole>;
  guestEmails: string[];
}

export const canComment = (role: PageRole | null): boolean => role === 'comment' || role === 'edit';
export const canEditShared = (role: PageRole | null): boolean => role === 'edit';

/** What this person was invited to do on a page, if at all. */
export const roleOnPage = (page: { guests?: Record<string, PageRole> }, email: string): PageRole | null => page.guests?.[email.toLowerCase()] ?? null;

const shareOf = (guests: Record<string, PageRole>): PageShare => ({ guests, guestEmails: Object.keys(guests).sort() });

/** A page's invitations with `email` in them as `role`. */
export const withGuest = (page: { guests?: Record<string, PageRole> }, email: string, role: PageRole): PageShare =>
  shareOf({ ...page.guests, [email.toLowerCase()]: role });

/** A page's invitations without `email`. */
export function withoutGuest(page: { guests?: Record<string, PageRole> }, email: string): PageShare {
  const { [email.toLowerCase()]: _gone, ...rest } = page.guests ?? {};
  return shareOf(rest);
}

/** Six letters that stand for a page in its short link: worked out from its id (FNV-1a), so there is nothing to store. */
export function shareCode(pageId: string): string {
  let hash = 2166136261;
  for (let i = 0; i < pageId.length; i += 1) hash = Math.imul(hash ^ pageId.charCodeAt(i), 16777619) >>> 0;
  return hash.toString(36).padStart(6, '0').slice(-6);
}

/** The page a link means: by its id (the older, long link) or by its code (the short one). */
export const findShared = <T extends { id: string }>(pages: readonly T[], link: { id?: string; code?: string }): T | undefined =>
  pages.find((page) => page.id === link.id || (!!link.code && shareCode(page.id) === link.code));

/** What someone has in front of them of the pages shared with them. */
export type SharedSight<T> = { kind: 'page'; page: T } | { kind: 'waiting' | 'notTheirs' | 'nothing' };

/**
 * The page a link asks for, or with none asked for the first of theirs. A page asked for and not among them is never
 * swapped for another one: it isn't theirs, which is only said once the server has answered (`confirmed`), since a
 * device's own copy may not have it yet.
 */
export function sharedSight<T extends { id: string }>(
  pages: readonly T[], tops: readonly T[], link: { id?: string; code?: string }, confirmed: boolean,
): SharedSight<T> {
  const asked = !!(link.id || link.code);
  const page = asked ? findShared(pages, link) : tops[0];
  if (page) return { kind: 'page', page };
  if (!confirmed) return { kind: 'waiting' };
  return { kind: asked ? 'notTheirs' : 'nothing' };
}

/** The address of a shared page, for the "copy link" button. */
export const sharedPageLink = (origin: string, pageId: string): string => `${origin.replace(/\/+$/, '')}/s/${shareCode(pageId)}`;

/** The code of the page an address is a link to (`/s/<code>`, or the older `/shared/<page>`), else null. */
export function linkCode(path: string): string | null {
  const [, kind, value] = /^\/(shared|s)\/([^/]+)/.exec(path) ?? [];
  return kind ? (kind === 's' ? value.slice(0, 12) : shareCode(value)) : null;
}

/** A comment on a page. */
export interface PageComment {
  id: string;
  author: string;
  /** Whose it is: the e-mail of a guest, or "owner". */
  authorEmail: string;
  text: string;
  at: string;
  /** The words it is on and what stands before them (domain/work/commentAnchor.ts). */
  quote?: string;
  prefix?: string;
  /** Their Google picture, as it was when they wrote. */
  photoUrl?: string;
}
