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

/** The address of a shared page, for the invitation and the "copy link" button. */
export const sharedPageLink = (origin: string, pageId: string): string => `${origin.replace(/\/+$/, '')}/#/shared/${pageId}`;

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
