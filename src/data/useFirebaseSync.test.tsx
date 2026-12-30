// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Firestore, replaced: `scopedDoc` hands back a fake document, `onSnapshot` lets a test play the server's side.
let scope: 'owner' | 'none' = 'owner';
let pushSnapshot: (snap: { exists: () => boolean; data: () => unknown }) => void = () => {};
let listens = 0;
const setDoc = vi.fn(async () => {});
vi.mock('firebase/firestore', () => ({
  onSnapshot: (_doc: unknown, _options: unknown, next: (snap: { exists: () => boolean; data: () => unknown }) => void) => { listens += 1; pushSnapshot = next; return () => {}; },
  setDoc: (...args: unknown[]) => setDoc(...(args as [])),
}));
vi.mock('@/data/dataScope', async () => {
  const actual = await vi.importActual<typeof import('@/data/dataScope')>('@/data/dataScope');
  return { ...actual, scopedDoc: () => (scope === 'owner' ? ({ path: 'dashboard/x' } as never) : null) };
});
vi.mock('@/data/firebase', () => ({ db: {} }));

import { useFirebaseSync } from '@/data/useFirebaseSync';
import { stopAllSharedDocs } from '@/data/sharedDoc';
import { noticeSleep, noticeVisibility, resumeHeld } from '@/data/syncedValue';

const server = (value: unknown, updatedAt?: string) => ({ exists: () => true, data: () => ({ value, updatedAt }) });

beforeEach(() => {
  stopAllSharedDocs();
  listens = 0;
  localStorage.clear();
  setDoc.mockClear();
  scope = 'owner';
});

describe('useFirebaseSync', () => {
  it('starts from what localStorage holds, else from the initial value', () => {
    localStorage.setItem('glasses', '4');
    expect(renderHook(() => useFirebaseSync('glasses', 0)).result.current[0]).toBe(4);
    expect(renderHook(() => useFirebaseSync('other', 'none')).result.current[0]).toBe('none');
  });

  it('is ready once Firestore has answered, and takes its value', () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    expect(result.current[2]).toBe(false);
    act(() => pushSnapshot(server(9, '2026-11-09T10:00:00.000Z')));
    expect(result.current).toMatchObject([9, expect.any(Function), true]);
    expect(localStorage.getItem('glasses')).toBe('9');
  });

  it('is ready with nothing stored in Firestore yet', () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot({ exists: () => false, data: () => undefined }));
    expect(result.current[2]).toBe(true);
    expect(result.current[0]).toBe(0);
  });

  it('writes a new value to state, localStorage and Firestore at once', async () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(server(1, '2026-11-09T10:00:00.000Z')));
    await act(async () => { await result.current[1](5); });
    expect(result.current[0]).toBe(5);
    expect(localStorage.getItem('glasses')).toBe('5');
    expect(setDoc).toHaveBeenCalledTimes(1);
    expect((setDoc.mock.calls[0] as unknown[])[1]).toMatchObject({ value: 5, updatedAt: expect.any(String) });
  });

  it('applies a prev => next update to the latest value, even twice in a row', async () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    await act(async () => {
      await result.current[1]((v) => v + 1);
      await result.current[1]((v) => v + 1);
    });
    expect(result.current[0]).toBe(2);
  });

  const cached = (value: unknown, updatedAt?: string) => ({ ...server(value, updatedAt), metadata: { fromCache: true } });

  it('writes nothing before the server answers, then applies the change to what the server holds', async () => {
    localStorage.setItem('glasses', '1'); // an old copy: a phone not opened since this morning
    const { result } = renderHook(() => useFirebaseSync<number>('glasses', 0));
    await act(async () => { await result.current[1]((v) => v + 1); });
    expect(result.current[0]).toBe(2);
    expect(setDoc).not.toHaveBeenCalled();
    act(() => pushSnapshot(server(6, '2026-11-09T10:00:00.000Z')));
    expect(result.current[0]).toBe(7);
    expect((setDoc.mock.calls[0] as unknown[])[1]).toMatchObject({ value: 7 });
  });

  it('keeps a change made with no answer after the app is closed, and sends it next time (SPEC 15.2)', () => {
    const first = renderHook(() => useFirebaseSync('glasses', 3));
    act(() => { void first.result.current[1]((n: number) => n + 1); });
    expect(setDoc).not.toHaveBeenCalled();
    stopAllSharedDocs(); // the app is closed

    act(() => resumeHeld()); // opened again, on any screen
    act(() => pushSnapshot(server(6, '2026-11-09T10:00:00.000Z')));
    expect(setDoc).toHaveBeenCalledTimes(1);
    expect((setDoc.mock.calls[0] as unknown as [unknown, { value: number }])[1].value).toBe(7);
    expect(localStorage.getItem('glasses_held')).toBeNull();
  });

  it('keeps what others saved when an old copy writes a whole value before the server answers', async () => {
    const { result } = renderHook(() => useFirebaseSync<Record<string, number>>('history', {}));
    await act(async () => { await result.current[1]({ today: 3 }); });
    act(() => pushSnapshot(server({ monday: 8 }, '2026-11-09T10:00:00.000Z')));
    expect(result.current[0]).toEqual({ monday: 8, today: 3 });
  });

  it('is not ready on the copy kept on this device, only on the server\'s answer', () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(cached(4)));
    expect(result.current).toMatchObject([4, expect.any(Function), false]);
    act(() => pushSnapshot(server(4)));
    expect(result.current[2]).toBe(true);
  });

  it('holds writes again once the server stops answering, then applies them to what it holds', async () => {
    const { result } = renderHook(() => useFirebaseSync<number>('glasses', 0));
    act(() => pushSnapshot(server(2, '2026-11-09T10:00:00.000Z')));
    act(() => pushSnapshot(cached(2, '2026-11-09T10:00:00.000Z')));
    await act(async () => { await result.current[1]((v) => v + 1); });
    expect(setDoc).not.toHaveBeenCalled();
    act(() => pushSnapshot(server(6, '2026-11-09T11:00:00.000Z')));
    expect(result.current[0]).toBe(7);
    expect((setDoc.mock.calls[0] as unknown[])[1]).toMatchObject({ value: 7 });
  });

  it('asks the server again before writing once the page has slept', async () => {
    const { result } = renderHook(() => useFirebaseSync<number>('glasses', 0));
    act(() => pushSnapshot(server(2, '2026-11-09T10:00:00.000Z')));
    act(() => noticeSleep(Date.now() + 10 * 60_000));
    await act(async () => { await result.current[1]((v) => v + 1); });
    expect(setDoc).not.toHaveBeenCalled();
    act(() => pushSnapshot(server(9, '2026-11-09T11:00:00.000Z')));
    expect(result.current[0]).toBe(10);
  });

  it('on a phone, asks the server again after even a short spell off the screen', () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(server(3, '2026-11-09T10:00:00.000Z')));
    const now = Date.now();
    act(() => { noticeVisibility(true, true, now); noticeVisibility(false, true, now + 10_000); });
    expect(result.current[2]).toBe(false);
    expect(listens).toBe(2);
  });

  it('on a computer, a short spell in another tab costs nothing', () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(server(3, '2026-11-09T10:00:00.000Z')));
    const now = Date.now();
    act(() => { noticeVisibility(true, false, now); noticeVisibility(false, false, now + 10_000); });
    expect(result.current[2]).toBe(true);
    expect(listens).toBe(1);
  });

  it('takes the server\'s value even when this device\'s clock is ahead', async () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(server(1, '2026-11-09T10:00:00.000Z')));
    await act(async () => { await result.current[1](5); });
    act(() => pushSnapshot(server(8, '2000-01-01T00:00:00.000Z')));
    expect(result.current[0]).toBe(8);
  });

  it('keeps one setValue identity across renders (a changing one made consumers\' effects re-run constantly)', async () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    const first = result.current[1];
    await act(async () => { await result.current[1](1); });
    expect(result.current[1]).toBe(first);
  });

  it('signed out: works on the local copy only, and is ready at once', async () => {
    scope = 'none';
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    expect(result.current[2]).toBe(true);
    await act(async () => { await result.current[1](3); });
    expect(result.current[0]).toBe(3);
    expect(setDoc).not.toHaveBeenCalled();
  });

  it('opens one Firestore listener for a document however many hooks use it, and tells every one of them', () => {
    const a = renderHook(() => useFirebaseSync('glasses', 0));
    const b = renderHook(() => useFirebaseSync('glasses', 0));
    expect(listens).toBe(1);
    act(() => pushSnapshot(server(7, '2026-11-09T10:00:00.000Z')));
    expect(a.result.current[0]).toBe(7);
    expect(b.result.current[0]).toBe(7);
  });

  it('hands a hook that comes later the answer already received, without a new listener', () => {
    renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(server(7, '2026-11-09T10:00:00.000Z')));
    const late = renderHook(() => useFirebaseSync('glasses', 0));
    expect(listens).toBe(1);
    expect(late.result.current).toMatchObject([7, expect.any(Function), true]);
  });

  it('keeps the listener for a moment after its last user leaves, so coming back does not open it again', () => {
    vi.useFakeTimers();
    try {
      renderHook(() => useFirebaseSync('glasses', 0)).unmount();
      vi.advanceTimersByTime(5_000);
      renderHook(() => useFirebaseSync('glasses', 0));
      expect(listens).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not write what the document already holds, and writes anything different', async () => {
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot(server(7, '2026-11-09T10:00:00.000Z')));
    await act(async () => { await result.current[1](7); });
    await act(async () => { await result.current[1]((v) => v); });
    expect(setDoc).not.toHaveBeenCalled();
    await act(async () => { await result.current[1](8); });
    expect(setDoc).toHaveBeenCalledTimes(1);
    await act(async () => { await result.current[1](8); });
    expect(setDoc).toHaveBeenCalledTimes(1);
  });

  it('writes to a document that was never saved, even if the value matches the local copy', async () => {
    localStorage.setItem('glasses', '4');
    const { result } = renderHook(() => useFirebaseSync('glasses', 0));
    act(() => pushSnapshot({ exists: () => false, data: () => undefined }));
    await act(async () => { await result.current[1](4); });
    expect(setDoc).toHaveBeenCalledTimes(1);
  });

  it('neither shows nor writes over a saved value of another kind (QUALITY 7)', async () => {
    const { result } = renderHook(() => useFirebaseSync<number[]>('debts', []));
    act(() => pushSnapshot(server({ precious: true }, '2026-11-09T10:00:00.000Z')));
    expect(result.current[0]).toEqual([]);
    await act(async () => { await result.current[1]((list) => [...list, 1]); });
    await act(async () => { await result.current[1]([2]); });
    expect(setDoc).not.toHaveBeenCalled();
  });

  it('keeps a waiting change back when the server holds another kind', async () => {
    const { result } = renderHook(() => useFirebaseSync<number>('glasses', 0));
    await act(async () => { await result.current[1]((v) => v + 1); });
    act(() => pushSnapshot(server(['not', 'a', 'figure'], '2026-11-09T10:00:00.000Z')));
    expect(setDoc).not.toHaveBeenCalled();
    expect(result.current[0]).toBe(0);
  });
});
