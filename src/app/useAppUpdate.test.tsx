// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAppUpdate } from '@/app/useAppUpdate';

const invoke = vi.fn();
const inApp = (answer: unknown) => {
  invoke.mockImplementation((command: string) => (command === 'pending_update' ? Promise.resolve(answer) : Promise.resolve(null)));
  (window as unknown as { __TAURI__: unknown }).__TAURI__ = { core: { invoke } };
};
afterEach(() => { delete (window as unknown as { __TAURI__?: unknown }).__TAURI__; invoke.mockReset(); });

describe("the Mac app's own update", () => {
  it('is nothing in a browser', () => {
    expect(renderHook(() => useAppUpdate()).result.current.version).toBeNull();
  });
  it('is asked for, for a window opened after the app found it', async () => {
    inApp({ version: '2.1.0' });
    const { result } = renderHook(() => useAppUpdate());
    await waitFor(() => expect(result.current.version).toBe('2.1.0'));
  });
  it('is heard when the app finds it, and installed when pressed', async () => {
    inApp(null);
    const { result } = renderHook(() => useAppUpdate());
    act(() => { window.dispatchEvent(new CustomEvent('haus:update', { detail: { version: '2.2.0' } })); });
    expect(result.current.version).toBe('2.2.0');
    act(() => result.current.install());
    expect(invoke).toHaveBeenCalledWith('install_update', undefined);
  });
  it('says so when it could not be put in place', async () => {
    inApp(null);
    invoke.mockImplementation((command: string) => (command === 'install_update' ? Promise.reject('no network') : Promise.resolve(null)));
    const { result } = renderHook(() => useAppUpdate());
    act(() => { window.dispatchEvent(new CustomEvent('haus:update', { detail: { version: '2.2.0' } })); });
    await act(async () => result.current.install());
    expect(result.current.failed).toBe(true);
  });
});
