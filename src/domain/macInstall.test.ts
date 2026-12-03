import { describe, expect, it } from 'vitest';
import { offersMacInstall } from './macInstall';

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const base = { maxTouchPoints: 0, inApp: false, appKnown: false };

describe('offersMacInstall', () => {
  it('offers it in a browser on a Mac', () => {
    expect(offersMacInstall({ ...base, userAgent: MAC })).toBe(true);
  });
  it('not on Windows, an iPhone or an iPad', () => {
    expect(offersMacInstall({ ...base, userAgent: WINDOWS })).toBe(false);
    expect(offersMacInstall({ ...base, userAgent: IPHONE, maxTouchPoints: 5 })).toBe(false);
    expect(offersMacInstall({ ...base, userAgent: MAC, maxTouchPoints: 5 })).toBe(false);
  });
  it('not inside the app, nor once this browser has signed the app in', () => {
    expect(offersMacInstall({ ...base, userAgent: MAC, inApp: true })).toBe(false);
    expect(offersMacInstall({ ...base, userAgent: MAC, appKnown: true })).toBe(false);
  });
});
