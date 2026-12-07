import { describe, expect, it } from 'vitest';
import { isolateMath } from '@/domain/drill/bidi';

describe('isolateMath', () => {
  it('wraps each arithmetic run, and leaves plain words and lone numbers alone', () => {
    expect(isolateMath('الحساب: 24 × 60 × 60.')).toBe('الحساب: ⁦24 × 60 × 60.⁩');
    expect(isolateMath('كل رقم 11×10÷2 وخلاص')).toBe('كل رقم ⁦11×10÷2⁩ وخلاص');
    expect(isolateMath('حوالي 5 لتر')).toBe('حوالي 5 لتر');
  });
});
