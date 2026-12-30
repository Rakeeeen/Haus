import { describe, expect, it } from 'vitest';
import { deviceName, hasFaceId } from '@/domain/deviceName';

describe('a device’s name', () => {
  it('names a device by its system and browser', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Version/26.0 Safari/604.1', false)).toBe('iPhone · Safari');
    expect(deviceName('Mozilla/5.0 (Macintosh) Chrome/140 Safari/537', false)).toBe('Mac · Chrome');
    expect(deviceName('anything', true)).toBe('Mac · Haus');
  });
});

describe('how a phone knows its owner', () => {
  it('is by the face on a long iPhone, and by the finger on one with a button or any other device', () => {
    expect(hasFaceId('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)', 844)).toBe(true);
    expect(hasFaceId('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 667)).toBe(false);
    expect(hasFaceId('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 1440)).toBe(false);
  });
});
