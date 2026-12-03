import { describe, expect, it } from 'vitest';
import { fittedImage } from './cloudinary';

const ORIGINAL = 'https://res.cloudinary.com/dnwi7kl3f/image/upload/v1780839820/image_1_zl2n8t.svg';

describe('fittedImage', () => {
  it('asks Cloudinary for a small square PNG', () => {
    expect(fittedImage(ORIGINAL, 168)).toBe('https://res.cloudinary.com/dnwi7kl3f/image/upload/c_fill,w_168,h_168,f_png/v1780839820/image_1_zl2n8t.svg');
  });
  it('works without a version too', () => {
    expect(fittedImage('https://res.cloudinary.com/x/image/upload/a.jpg', 50)).toBe('https://res.cloudinary.com/x/image/upload/c_fill,w_50,h_50,f_png/a.jpg');
  });
  it('leaves an address that is already transformed, or not Cloudinary, as it is', () => {
    const sized = fittedImage(ORIGINAL, 168);
    expect(fittedImage(sized, 168)).toBe(sized);
    expect(fittedImage('https://lh3.googleusercontent.com/a/photo=s96-c', 168)).toBe('https://lh3.googleusercontent.com/a/photo=s96-c');
    expect(fittedImage('not a url', 168)).toBe('not a url');
  });
});
