// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stopAllSharedDocs } from '@/data/sharedDoc';
import { resetPrayerStoreForTests, usePrayer } from '@/data/usePrayer';

vi.mock('@/data/firebase', () => ({ db: {} }));

/** How the kept times are stamped for today in Cairo, the place until one is picked. */
const todayInCairo = () => `${new Date().toDateString()}@30.04,31.24`;

const timings = { Fajr: '04:30', Sunrise: '06:00', Dhuhr: '11:55', Asr: '14:50', Maghrib: '17:20', Isha: '18:45' };
const reply = { code: 200, data: { timings, date: { hijri: { day: '9', year: '1448', month: { ar: 'جمادى الأولى', number: 5 } } } } };

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  localStorage.clear();
  fetchMock = vi.fn().mockResolvedValue({ json: async () => reply });
  vi.stubGlobal('fetch', fetchMock);
  stopAllSharedDocs();
  resetPrayerStoreForTests();
});
afterEach(() => vi.unstubAllGlobals());

describe('usePrayer', () => {
  it('fetches once however many components ask, and gives them all the same times', async () => {
    const a = renderHook(() => usePrayer());
    const b = renderHook(() => usePrayer());
    const c = renderHook(() => usePrayer());
    await waitFor(() => expect(a.result.current.loading).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(b.result.current.times).toEqual(timings);
    expect(c.result.current.times).toBe(a.result.current.times);
  });

  it('shows what was saved at once, and does not fetch again the same day', async () => {
    localStorage.setItem('prayer_times', JSON.stringify(timings));
    localStorage.setItem('prayer_fetched_on', todayInCairo());
    resetPrayerStoreForTests();
    const { result } = renderHook(() => usePrayer());
    expect(result.current.times).toEqual(timings);
    expect(result.current.loading).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches again when what was saved is from another day, showing the old times meanwhile', async () => {
    localStorage.setItem('prayer_times', JSON.stringify({ Fajr: '04:00' }));
    localStorage.setItem('prayer_fetched_on', 'Sun Nov 08 2026');
    resetPrayerStoreForTests();
    const { result } = renderHook(() => usePrayer());
    expect(result.current.times).toEqual({ Fajr: '04:00' });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.times).toEqual(timings));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the saved times when the fetch fails', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    localStorage.setItem('prayer_times', JSON.stringify({ Fajr: '04:00' }));
    resetPrayerStoreForTests();
    const { result } = renderHook(() => usePrayer());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.times).toEqual({ Fajr: '04:00' });
  });

  it('asks for the picked city', async () => {
    localStorage.setItem('prayer_place', JSON.stringify({ id: 'luxor' }));
    resetPrayerStoreForTests();
    renderHook(() => usePrayer());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toContain('latitude=25.69&longitude=32.64');
  });
});
