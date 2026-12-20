import { describe, expect, it } from 'vitest';
import { anchorOf, findAnchor, threadKey, threadsOf } from '@/domain/work/commentAnchor';

const text = 'التاجر بيقول بعت\nوالعميل بيقول بعت برضه';

describe('a comment on a stretch of words', () => {
  it('finds the same words again, and of two the one that follows the same words', () => {
    const second = anchorOf(text, text.lastIndexOf('بعت'), text.lastIndexOf('بعت') + 3);
    expect(findAnchor(text, second)).toBe(text.lastIndexOf('بعت'));
    expect(findAnchor(`سطر جديد\n${text}`, second)).toBe(`سطر جديد\n${text}`.lastIndexOf('بعت'));
  });

  it('says so when the words are gone', () => {
    expect(findAnchor(text, { quote: 'تحويلة', prefix: '' })).toBe(-1);
    expect(findAnchor(text, { quote: '', prefix: '' })).toBe(-1);
  });

  it('keeps replies on the same words together, oldest first', () => {
    const on = (id: string, quote: string, at: string) => ({ id, quote, prefix: 'p', author: 'A', authorEmail: 'a@x.co', text: id, at });
    const threads = threadsOf([on('c', 'x', '3'), on('a', 'x', '1'), on('b', 'y', '2')]);
    expect(threads.map((t) => t.comments.map((c) => c.id))).toEqual([['a', 'c'], ['b']]);
    expect(threads[0].key).toBe(threadKey({ quote: 'x', prefix: 'p' }));
  });
});
