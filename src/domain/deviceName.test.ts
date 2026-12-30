import { describe, expect, it } from 'vitest';
import { deviceName } from '@/domain/deviceName';

describe('a device’s name', () => {
  it('names a device by its system and browser', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Version/26.0 Safari/604.1', false)).toBe('iPhone · Safari');
    expect(deviceName('Mozilla/5.0 (Macintosh) Chrome/140 Safari/537', false)).toBe('Mac · Chrome');
    expect(deviceName('anything', true)).toBe('Mac · Haus');
  });
});
