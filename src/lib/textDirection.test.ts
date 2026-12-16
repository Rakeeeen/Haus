import { describe, expect, it } from 'vitest';
import { textDirection } from '@/lib/textDirection';

describe('textDirection', () => {
  it('reads Arabic right to left, Latin left to right, by the first letter', () => {
    expect(textDirection('مرحبا hello')).toBe('rtl');
    expect(textDirection('hello مرحبا')).toBe('ltr');
    expect(textDirection('الـMVP')).toBe('rtl');
  });
  it('passes over digits and marks', () => {
    expect(textDirection('12 — «حولها»')).toBe('rtl');
    expect(textDirection('3. Next.js')).toBe('ltr');
  });
  it('gives no direction to a line with no letter', () => {
    expect(textDirection('')).toBeNull();
    expect(textDirection('  123 !')).toBeNull();
  });
});
