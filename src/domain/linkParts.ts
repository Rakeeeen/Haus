import { webLink } from '@/domain/work/webLink';

/** A stretch of written text: plain, or a link with the address it opens. */
export interface TextPart { text: string; href?: string }

/** The endings a bare "name.ending" is taken as a site under: few and known, so a file or a version is never a link. */
const ENDINGS = 'com|net|org|io|app|dev|co|me|ai|eg|sa|ae|info|xyz|site|so|design|shop|store|tech|gov|edu';
const CANDIDATE = new RegExp(
  `[Hh][Tt][Tt][Pp][Ss]?://[^\\s<>"«»]+|www\\.[^\\s<>"«»]+|[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+`
  + `|(?:[A-Za-z0-9-]+\\.)+(?:${ENDINGS})(?![\\w-])(?:[/?#][^\\s<>"«»]*)?`,
  'g',
);
/** What ends a sentence, not an address. */
const TRAILING = /[.,;:!?'’"»\]}…،؛؟]$/;

/** The address without the punctuation written after it; a closing bracket stays when it has its opening one inside. */
function trimmed(found: string): string {
  let address = found;
  const unopened = () => address.endsWith(')') && address.split(')').length > address.split('(').length;
  while (TRAILING.test(address) || unopened()) address = address.slice(0, -1);
  return address;
}

/** `text` cut into its plain stretches and its links, in order. */
export function linkParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let read = 0;
  for (const match of text.matchAll(CANDIDATE)) {
    const start = match.index;
    // A name glued to what is before it ("v2.example.com" inside a path, a dotted file) is not the start of an address.
    if (start < read || /[\w@./-]/.test(text[start - 1] ?? '')) continue;
    const address = trimmed(match[0]);
    const href = webLink(address);
    if (!href) continue;
    if (start > read) parts.push({ text: text.slice(read, start) });
    parts.push({ text: address, href });
    read = start + address.length;
  }
  if (read < text.length) parts.push({ text: text.slice(read) });
  return parts;
}

export const hasLink = (text: string): boolean => linkParts(text).some((part) => part.href);
