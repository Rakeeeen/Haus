import { describe, expect, it } from 'vitest';
import { hasLink, linkParts } from '@/domain/linkParts';

const links = (text: string) => linkParts(text).flatMap((part) => (part.href ? [[part.text, part.href]] : []));

describe('linkParts', () => {
  it('finds addresses written with or without their scheme, and e-mails', () => {
    expect(links('شوف https://figma.com/file/a?x=1 و www.haus.test و github.com/x/y')).toEqual([
      ['https://figma.com/file/a?x=1', 'https://figma.com/file/a?x=1'], ['www.haus.test', 'https://www.haus.test'], ['github.com/x/y', 'https://github.com/x/y'],
    ]);
    expect(links('ابعت على sara@haus.test.')).toEqual([['sara@haus.test', 'mailto:sara@haus.test']]);
  });

  it('leaves the sentence’s punctuation out of the address, and keeps a bracket that belongs to it', () => {
    expect(links('اللينك: https://x.com/a، تمام؟')[0][0]).toBe('https://x.com/a');
    expect(links('(see https://x.com/a).')[0][0]).toBe('https://x.com/a');
    expect(links('https://en.wikipedia.org/wiki/Haus_(x)')[0][0]).toBe('https://en.wikipedia.org/wiki/Haus_(x)');
  });

  it('keeps every character, in order', () => {
    const text = 'قبل https://x.com\nبعد.';
    expect(linkParts(text).map((p) => p.text).join('')).toBe(text);
  });

  it('is not fooled by files, versions or dotted words, and never runs anything', () => {
    for (const text of ['Next.js وnode.js', 'index.ts و v2.4 و 3.5', 'e.g. i.e.', 'ASP.NET', 'javascript:alert(1)', 'src/app/App.tsx', 'مفيش لينك']) {
      expect(hasLink(text)).toBe(false);
    }
  });
});
