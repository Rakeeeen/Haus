import { describe, expect, it } from 'vitest';
import { keyboardFrame } from '@/ui/keyboardFrame';

describe('keyboardFrame', () => {
  it('says where the screen still shows while the keyboard is up', () => {
    expect(keyboardFrame(844, { height: 508, offsetTop: 0, scale: 1 })).toEqual({ top: 0, height: 508, covered: 336 });
    // The browser has slid the view down to the field.
    expect(keyboardFrame(844, { height: 508, offsetTop: 200, scale: 1 })).toEqual({ top: 200, height: 508, covered: 136 });
  });

  it('is nothing for a toolbar, or a pinched page', () => {
    expect(keyboardFrame(844, { height: 790, offsetTop: 0, scale: 1 })).toBeNull();
    expect(keyboardFrame(844, { height: 422, offsetTop: 0, scale: 2 })).toBeNull();
  });
});
