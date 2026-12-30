// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const told = vi.hoisted(() => vi.fn());
vi.mock('@/data/reportCrash', () => ({ reportCrash: told }));
vi.mock('@/data/moneyLock', () => ({ openMoney: vi.fn() }));
vi.mock('@/data/deviceKey', () => ({ AppTooOld: class extends Error {}, Cancelled: class extends Error {} }));

import { Cancelled } from '@/data/deviceKey';
import { crashOf } from '@/domain/crash';
import { useLockAction } from '@/shared/moneyLock/useLockAction';

describe('a failed step on the money lock', () => {
  it('is told in the device’s own words, and is not thrown away as noise', async () => {
    const { result } = renderHook(() => useLockAction());
    await act(() => result.current.run(() => Promise.reject(new Cancelled('The request is not allowed by the user agent.'))));
    expect(result.current.error).not.toBe('');
    const [error, note] = told.mock.calls[0];
    expect(crashOf(error, '#/finance', note)?.message).toContain('the device refused: The request is not allowed');
  });
});
