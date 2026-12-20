// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNewVersion } from '@/app/useNewVersion';

const page = (name: string) => `<script type="module" src="/assets/index-${name}.js"></script>`;
const serve = (html: string) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => html })));
const comeBack = () => act(async () => {
  window.dispatchEvent(new Event('focus'));
  await new Promise((resolve) => setTimeout(resolve, 0));
});
const putAway = () => act(async () => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
  document.dispatchEvent(new Event('visibilitychange'));
});
const onPhone = (yes: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: yes }));

describe('useNewVersion', () => {
  beforeEach(() => {
    const script = document.createElement('script');
    script.type = 'module';
    script.setAttribute('src', '/assets/index-old.js');
    document.head.appendChild(script);
    onPhone(false);
  });
  afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    vi.unstubAllGlobals();
  });

  const start = () => {
    const reload = vi.fn();
    const hook = renderHook(() => useNewVersion(reload));
    return { reload, waiting: () => hook.result.current };
  };

  it('says the site has moved on, and only then — without reloading', async () => {
    serve(page('old'));
    const same = start();
    await comeBack();
    expect(same.waiting()).toBe(false);
    serve(page('new'));
    const moved = start();
    await comeBack();
    expect(moved.waiting()).toBe(true);
    await putAway(); // a computer keeps waiting to be asked
    expect(moved.reload).not.toHaveBeenCalled();
  });

  it('takes it on a phone once the app is put away', async () => {
    onPhone(true);
    serve(page('new'));
    const phone = start();
    await comeBack();
    expect(phone.reload).not.toHaveBeenCalled();
    await putAway();
    expect(phone.reload).toHaveBeenCalledTimes(1);
  });

  it('leaves a phone with a dialog open alone', async () => {
    onPhone(true);
    serve(page('new'));
    document.body.innerHTML = '<div role="dialog"></div>';
    const phone = start();
    await comeBack();
    await putAway();
    expect(phone.reload).not.toHaveBeenCalled();
  });

  it('is quiet about a stylesheet a screen added, and about a page that is not ours', async () => {
    serve(page('old'));
    const lazy = start();
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.setAttribute('href', '/assets/NoteEditor-abc.css');
    document.head.appendChild(link);
    await comeBack();
    expect(lazy.waiting()).toBe(false);
    serve('<h1>Sign in to the Wi-Fi</h1>');
    const elsewhere = start();
    await comeBack();
    expect(elsewhere.waiting()).toBe(false);
  });
});
