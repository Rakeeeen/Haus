// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFreshVersion } from '@/app/useFreshVersion';

const page = (name: string) => `<script type="module" src="/assets/index-${name}.js"></script>`;
const serve = (html: string) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, text: async () => html })));
const comeBack = async () => {
  window.dispatchEvent(new Event('focus'));
  await new Promise((resolve) => setTimeout(resolve, 0));
};

describe('useFreshVersion', () => {
  beforeEach(() => {
    const script = document.createElement('script');
    script.type = 'module';
    script.setAttribute('src', '/assets/index-old.js');
    document.head.appendChild(script);
  });
  afterEach(() => { document.head.innerHTML = ''; document.body.innerHTML = ''; vi.unstubAllGlobals(); });

  const start = () => {
    const reload = vi.fn();
    renderHook(() => useFreshVersion(reload));
    return reload;
  };

  it('reloads when the site has moved on, and only then', async () => {
    serve(page('old'));
    const same = start();
    await comeBack();
    expect(same).not.toHaveBeenCalled();
    serve(page('new'));
    const moved = start();
    await comeBack();
    expect(moved).toHaveBeenCalledTimes(1);
  });

  it('stays put after a screen added its own stylesheet to the running page', async () => {
    serve(page('old'));
    const reload = start();
    const lazy = document.createElement('link');
    lazy.rel = 'stylesheet';
    lazy.setAttribute('href', '/assets/NoteEditor-abc.css');
    document.head.appendChild(lazy);
    await comeBack();
    expect(reload).not.toHaveBeenCalled();
  });

  it('leaves a page that is not ours alone', async () => {
    serve('<h1>Sign in to the Wi-Fi</h1>');
    const reload = start();
    await comeBack();
    expect(reload).not.toHaveBeenCalled();
  });

  it('waits while a dialog is open', async () => {
    serve(page('new'));
    document.body.innerHTML = '<div role="dialog"></div>';
    const reload = start();
    await comeBack();
    expect(reload).not.toHaveBeenCalled();
  });
});
