import { describe, expect, it } from 'vitest';
import { deviceName, lockState, NO_LOCK, passkeysFor, type MoneyKey } from '@/domain/moneyLock';

const key = (id: string, rpId = 'haus.rakeeeen.com', kind: MoneyKey['kind'] = 'passkey'): MoneyKey => ({ id, kind, rpId, name: id, addedAt: '' });

describe('the money lock (SPEC 3.7)', () => {
  it('is off without keys, open until its time, then locked', () => {
    expect(lockState(NO_LOCK, 100)).toBe('off');
    expect(lockState({ keys: [key('a')], pending: [], openUntil: 200 }, 100)).toBe('open');
    expect(lockState({ keys: [key('a')], pending: [], openUntil: 100 }, 100)).toBe('locked');
  });

  it('offers this browser’s passkey, else any of this website’s, never the Mac app’s', () => {
    const keys = [key('phone'), key('laptop'), key('dev', 'localhost'), key('app', '', 'mac')];
    expect(passkeysFor(keys, 'haus.rakeeeen.com', 'laptop')).toEqual(['laptop']);
    expect(passkeysFor(keys, 'haus.rakeeeen.com', null)).toEqual(['phone', 'laptop']);
    expect(passkeysFor(keys, 'haus.rakeeeen.com', 'gone')).toEqual(['phone', 'laptop']);
    expect(passkeysFor(keys, 'other.site', null)).toEqual([]);
  });

  it('names a device by its system and browser', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Version/26.0 Safari/604.1', false)).toBe('iPhone · Safari');
    expect(deviceName('Mozilla/5.0 (Macintosh) Chrome/140 Safari/537', false)).toBe('Mac · Chrome');
    expect(deviceName('anything', true)).toBe('Mac · Haus');
  });
});
