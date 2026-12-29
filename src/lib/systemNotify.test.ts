// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bannerState, declineBanners, setBanners, shouldAskForBanners, showSystemBanner } from '@/lib/systemNotify';

const shown = vi.fn();
const invoke = vi.fn((_command: string, _args?: unknown) => Promise.resolve(null));
let permission: NotificationPermission;
const browser = () => {
  class Fake { static get permission() { return permission; } static requestPermission = vi.fn(async () => (permission = 'granted')); constructor(title: string) { shown(title); } }
  vi.stubGlobal('Notification', Fake);
};
const macApp = () => { (window as unknown as { __TAURI__: unknown }).__TAURI__ = { core: { invoke } }; };

beforeEach(() => { permission = 'default'; vi.spyOn(document, 'hasFocus').mockReturnValue(false); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear(); shown.mockClear(); invoke.mockClear(); delete (window as unknown as { __TAURI__?: unknown }).__TAURI__; });

describe("the computer's own banners", () => {
  it('are off in the Mac app until turned on', async () => {
    macApp();
    showSystemBanner('A', 'b');
    expect(invoke).not.toHaveBeenCalled();
    expect(await setBanners(true)).toBe('on');
    showSystemBanner('A', 'b');
    expect(invoke).toHaveBeenCalledWith('notify', { title: 'A', body: 'b' });
  });

  it('are asked about once in a browser, and only there', () => {
    browser();
    expect(shouldAskForBanners()).toBe(true);
    declineBanners();
    expect(shouldAskForBanners()).toBe(false);
    localStorage.clear();
    macApp();
    expect(shouldAskForBanners()).toBe(false);
  });

  it('follow the browser’s yes and the switch', async () => {
    browser();
    expect(bannerState()).toBe('off');
    expect(await setBanners(true)).toBe('on');
    showSystemBanner('A', 'b');
    expect(shown).toHaveBeenCalledTimes(1);
    expect(await setBanners(false)).toBe('off');
    showSystemBanner('A', 'b');
    expect(shown).toHaveBeenCalledTimes(1);
  });

  it('stay on for someone who had already allowed them', () => {
    browser();
    permission = 'granted';
    expect(bannerState()).toBe('on');
  });

  it('say so when the browser refuses, and are nothing where there are none', () => {
    browser();
    permission = 'denied';
    expect(bannerState()).toBe('blocked');
    expect(shouldAskForBanners()).toBe(false);
    vi.stubGlobal('Notification', undefined);
    expect(bannerState()).toBe('unsupported');
  });
});
