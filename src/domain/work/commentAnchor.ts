import type { PageComment } from '@/domain/work/pageShare';

/**
 * A comment is on a stretch of the page's words. The page's text is never marked (a commenter may not change it): the comment
 * keeps the words themselves (`quote`) and a little of what stands before them (`prefix`), and they are found again each time.
 */
export interface CommentAnchor { quote: string; prefix: string }

/** As many characters as firestore.rules takes. */
const QUOTE_MAX = 500;
const PREFIX_MAX = 40;

/** The anchor of the words from `from` to `to` in `text`. */
export const anchorOf = (text: string, from: number, to: number): CommentAnchor => ({
  quote: text.slice(from, Math.min(to, from + QUOTE_MAX)),
  prefix: text.slice(Math.max(0, from - PREFIX_MAX), from),
});

/** How many characters `before` and `prefix` end with in common. */
function sharedEnd(before: string, prefix: string): number {
  let n = 0;
  while (n < prefix.length && n < before.length && before[before.length - 1 - n] === prefix[prefix.length - 1 - n]) n++;
  return n;
}

/** Where the anchor's words stand in `text`: of several places, the one that follows the same words as before. -1 if gone. */
export function findAnchor(text: string, { quote, prefix }: CommentAnchor): number {
  let best = -1;
  let score = -1;
  for (let at = quote ? text.indexOf(quote) : -1; at >= 0; at = text.indexOf(quote, at + 1)) {
    const s = sharedEnd(text.slice(Math.max(0, at - prefix.length), at), prefix);
    if (s > score) { best = at; score = s; }
  }
  return best;
}

/** The comments on one stretch of words. */
export interface CommentThread extends CommentAnchor { key: string; comments: PageComment[] }

export const threadKey = ({ quote, prefix }: CommentAnchor): string => `${prefix}\u0001${quote}`;

/** The comments grouped by the words they are on, each thread and the threads themselves oldest first. */
export function threadsOf(comments: readonly PageComment[]): CommentThread[] {
  const threads = new Map<string, CommentThread>();
  for (const comment of [...comments].sort((a, b) => a.at.localeCompare(b.at))) {
    const anchor = { quote: comment.quote ?? '', prefix: comment.prefix ?? '' };
    const key = threadKey(anchor);
    const thread = threads.get(key) ?? { ...anchor, key, comments: [] };
    thread.comments.push(comment);
    threads.set(key, thread);
  }
  return [...threads.values()];
}
