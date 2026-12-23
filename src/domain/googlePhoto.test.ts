import { describe, expect, it } from 'vitest';
import { sharpPhoto } from '@/domain/googlePhoto';

describe('the Google account photo', () => {
  it('is asked for at a size that stays sharp', () => {
    expect(sharpPhoto('https://lh3.googleusercontent.com/a/abc=s96-c')).toBe('https://lh3.googleusercontent.com/a/abc=s192-c');
  });

  it('keeps any other address as it is', () => {
    expect(sharpPhoto('https://example.com/me.jpg')).toBe('https://example.com/me.jpg');
  });
});
