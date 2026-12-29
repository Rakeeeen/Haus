// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { followScroll } from '@/features/home/followScroll';
import type { Glide } from '@/features/home/stripMotion';

vi.mock('@/lib/performanceMode', () => ({ stillMotion: () => false }));

const GLIDE: Glide = { duration: 0.45, ease: [0.32, 0.72, 0, 1] };
let slide: { playState: string; onfinish: null | (() => void); cancel: ReturnType<typeof vi.fn>; effect: { getComputedTiming: () => { progress: number } } };
const scrollTo = vi.fn();
let inside: HTMLElement;
let frames: Keyframe[];

beforeEach(() => {
  document.body.innerHTML = '<div class="page-frame"><div id="stack"></div></div>';
  inside = document.getElementById('stack') as HTMLElement;
  slide = { playState: 'running', onfinish: null, cancel: vi.fn(), effect: { getComputedTiming: () => ({ progress: 0.5 }) } };
  (document.querySelector('.page-frame') as HTMLElement).animate = vi.fn((keyframes) => { frames = keyframes as Keyframe[]; return slide as unknown as Animation; });
  vi.stubGlobal('scrollTo', scrollTo);
  vi.stubGlobal('scrollY', 100);
});
afterEach(() => { vi.unstubAllGlobals(); scrollTo.mockClear(); });

describe('followScroll', () => {
  it('slides the page as one layer and scrolls it once, when it has arrived', () => {
    followScroll(inside, 400, GLIDE);
    expect(frames).toEqual([{ translate: '0 0' }, { translate: '0 -300px' }]);
    expect(scrollTo).not.toHaveBeenCalled();
    slide.onfinish?.();
    expect(slide.cancel).toHaveBeenCalled();
    expect(scrollTo).toHaveBeenCalledWith({ top: 400, behavior: 'instant' });
  });

  it('stopped on the way, leaves the page where it is seen to be', () => {
    followScroll(inside, 400, GLIDE)();
    expect(scrollTo).toHaveBeenCalledWith({ top: 250, behavior: 'instant' });
    slide.onfinish?.();
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it('a scroll of his own takes the page back', () => {
    followScroll(inside, 400, GLIDE);
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 20 }));
    expect(slide.cancel).toHaveBeenCalled();
    expect(scrollTo).toHaveBeenCalledWith({ top: 250, behavior: 'instant' });
  });

  it('simply goes there where nothing can slide, or nothing is to move', () => {
    followScroll(null, 400, GLIDE);
    followScroll(inside, 100, GLIDE);
    expect(scrollTo.mock.calls.map((call) => call[0].top)).toEqual([400, 100]);
  });
});
