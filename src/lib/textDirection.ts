/**
 * Which way a piece of text reads, from its first letter that has a side: Arabic (and Hebrew, Syriac, Thaana…) right to left,
 * Latin and the other scripts left to right. Digits, spaces and punctuation have no side and are passed over; text with no
 * letter at all has no direction (null), so it takes its surroundings'. This is what `dir="auto"` does, except that an empty
 * line comes back null instead of falling to the left.
 */
const RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
const LTR = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;

export function textDirection(text: string): 'rtl' | 'ltr' | null {
  for (const ch of text) {
    if (RTL.test(ch)) return 'rtl';
    if (LTR.test(ch)) return 'ltr';
  }
  return null;
}
