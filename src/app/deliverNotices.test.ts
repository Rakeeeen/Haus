// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deliver } from '@/app/deliverNotices';
import { playNotice } from '@/lib/sound';
import type { Notice } from '@/domain/notices';

vi.mock('@/data/ringClaim', () => ({ claimRing: vi.fn(() => Promise.resolve(true)) }));
vi.mock('@/lib/sound', () => ({ playNotice: vi.fn() }));
vi.mock('@/lib/noticeStore', () => ({ noticeState: () => ({ muted: false }), tell: (notices: readonly Notice[]) => notices }));
vi.mock('@/lib/systemNotify', () => ({ bannerState: () => 'off', showSystemBanner: vi.fn() }));

const notice: Notice = { key: 'tasks:1', kind: 'tasks', title: 'A task', body: 'for you', to: 'work' };
const onScreen = (visible: boolean) => Object.defineProperty(document, 'hidden', { configurable: true, get: () => !visible });

describe('when a notice sounds (SPEC 11.7)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(document, 'hasFocus').mockReturnValue(false); vi.mocked(playNotice).mockClear(); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('sounds with what it shows when its window is on screen, though another app is being used', async () => {
    onScreen(true);
    deliver([notice]);
    await vi.advanceTimersByTimeAsync(0);
    expect(playNotice).toHaveBeenCalledTimes(1);
  });

  it('leaves four seconds for a device being looked at when its own window is not on screen', async () => {
    onScreen(false);
    deliver([notice]);
    await vi.advanceTimersByTimeAsync(3900);
    expect(playNotice).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(playNotice).toHaveBeenCalledTimes(1);
  });
});
