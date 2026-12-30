import { describe, expect, it } from 'vitest';
import { lockState, NO_LOCK, passkeysFor, type MoneyKey } from '@/domain/moneyLock';

const key = (id: string, rpId = 'haus.rakeeeen.com', kind: MoneyKey['kind'] = 'passkey'): MoneyKey => ({ id, kind, rpId, publicKey: '', name: id, addedAt: '' });

describe('the money lock (SPEC 3.7)', () => {
  it('is off without keys, open until its time, then locked', () => {
    expect(lockState(NO_LOCK, 100)).toBe('off');
    expect(lockState({ ...NO_LOCK, keys: [key('a')], openUntil: 200 }, 100)).toBe('open');
    expect(lockState({ ...NO_LOCK, keys: [key('a')], openUntil: 100 }, 100)).toBe('locked');
  });

  it('offers this browser’s passkey, else any of this website’s, never the Mac app’s', () => {
    const keys = [key('phone'), key('laptop'), key('dev', 'localhost'), key('app', '', 'mac')];
    expect(passkeysFor(keys, 'haus.rakeeeen.com', 'laptop')).toEqual(['laptop']);
    expect(passkeysFor(keys, 'haus.rakeeeen.com', null)).toEqual(['phone', 'laptop']);
    expect(passkeysFor(keys, 'haus.rakeeeen.com', 'gone')).toEqual(['phone', 'laptop']);
    expect(passkeysFor(keys, 'other.site', null)).toEqual([]);
  });
});
