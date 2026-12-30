/**
 * What was saved is checked before it is used (docs/QUALITY.md, 7): a value that isn't the kind of thing the app keeps under
 * that name (a list where a figure belongs, say) is not shown, and **never written over** — it may still hold what was there.
 */
const kindOf = (value: unknown): string => (value === null ? 'nothing' : Array.isArray(value) ? 'list' : typeof value);

/** Whether `value` is the kind of thing `like` is. With nothing to compare with (a value that starts empty), anything goes. */
export const sameKind = (value: unknown, like: unknown): boolean =>
  like === null || like === undefined || value === undefined || kindOf(value) === kindOf(like);

/** What to say about one that isn't: the kinds only, never what is in it. */
export const wrongKind = (key: string, value: unknown, like: unknown): string =>
  `Stored ${key} is a ${kindOf(value)}, not a ${kindOf(like)}: left as it is`;
