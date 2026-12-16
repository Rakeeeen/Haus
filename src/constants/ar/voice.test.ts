import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AR } from '@/constants/ar';

/**
 * Haus speaks polished Egyptian, one word per idea (docs/DESIGN-SPEC.md §5–6). These are the words and marks that slipped in
 * before and must not come back: formal Arabic, the old name for a task, nouns on buttons, «ج.م» (Thmanyah draws its dot as a
 * square), and Latin punctuation inside Arabic.
 */
const NOT_SAID = [
  'مهمة', 'مهام', // a task is «تاسك»
  'إلغاء', 'تأكيد', // buttons are imperatives: «ألغي»، «أكّد»
  'هذه', 'التي', 'الذي', 'سوف', 'يجب', 'بدون', // formal Arabic
  'المعازيم', // guests are «الضيوف»
  'ج.م', // money is «جنيه»
];
const LATIN_MARKS = ['?', ';', '"'];

const arabic = Object.entries(AR).filter(([, said]) => /[؀-ۿ]/.test(said));

describe('the Arabic voice', () => {
  it('never uses a word the glossary retired', () => {
    const slips = arabic.flatMap(([line, said]) => NOT_SAID.filter((word) => said.includes(word)).map((word) => `${line} → ${word}`));
    expect(slips).toEqual([]);
  });

  it('uses Arabic punctuation in Arabic: ؟ ؛ «»', () => {
    const slips = arabic.flatMap(([line, said]) => LATIN_MARKS.filter((mark) => said.includes(mark)).map((mark) => `${line} → ${mark}`));
    expect(slips).toEqual([]);
  });

  it('holds the emails to the same words', () => {
    const mail = readFileSync(new URL('../../../backend/src/lib/emailTemplate.js', import.meta.url), 'utf8');
    const sentences = (mail.match(/['`][^'`]*[؀-ۿ][^'`]*['`]/g) ?? []).join('\n');
    expect(sentences).toContain('تاسك'); // the file was read and its Arabic found
    expect(NOT_SAID.filter((word) => sentences.includes(word))).toEqual([]);
  });
});
