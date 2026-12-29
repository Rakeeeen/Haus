// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { followScroll } from '@/features/home/followScroll';
import type { Glide } from '@/features/home/stripMotion';

vi.mock('@/lib/performanceMode', () => ({ stillMotion: () => false }));
// The strips' own clock: framer's. What it was asked for, and a hand to move it.
const slide = vi.hoisted(() => ({ from: 0, to: 0, options: {} as { onUpdate: (y: number) => void; onComplete: () => void; delay: number; duration: number }, stop: vi.fn() }));
vi.mock('framer-motion', () => ({
  animate: (from: number, to: number, options: typeof slide.options) => { Object.assign(slide, { from, to, options }); return { stop: slide.stop }; },
}));

const GLIDE: Glide = { duration: 0.45, ease: [0.32, 0.72, 0, 1] };
const scrollTo = vi.fn();
let inside: HTMLElement;
const page = () => document.querySelector('.page-frame') as HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '<div class="page-frame"><div id="stack"></div></div>';
  inside = document.getElementById('stack') as HTMLElement;
  vi.stubGlobal('scrollTo', scrollTo);
  vi.stubGlobal('scrollY', 100);
});
afterEach(() => { vi.unstubAllGlobals(); scrollTo.mockClear(); slide.stop.mockClear(); });

describe('followScroll', () => {
  it("slides the page on the strips' own clock and scrolls it once, when it has arrived", () => {
    followScroll(inside, 400, { ...GLIDE, delay: 0.09 });
    expect([slide.from, slide.to]).toEqual([0, -300]);
    expect(slide.options).toMatchObject({ duration: 0.45, delay: 0.09 });
    slide.options.onUpdate(-120);
    expect(page().style.translate).toBe('0 -120px');
    expect(scrollTo).not.toHaveBeenCalled();
    slide.options.onComplete();
    expect(page().style.translate).toBe('');
    expect(scrollTo).toHaveBeenCalledWith({ top: 400, behavior: 'instant' });
  });

  it('stopped on the way, leaves the page where it is seen to be', () => {
    const stop = followScroll(inside, 400, GLIDE);
    slide.options.onUpdate(-150);
    stop();
    expect(slide.stop).toHaveBeenCalled();
    expect(page().style.translate).toBe('');
    expect(scrollTo).toHaveBeenCalledWith({ top: 250, behavior: 'instant' });
    stop();
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it('a scroll of his own takes the page back', () => {
    followScroll(inside, 400, GLIDE);
    slide.options.onUpdate(-150);
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 20 }));
    expect(slide.stop).toHaveBeenCalled();
    expect(scrollTo).toHaveBeenCalledWith({ top: 250, behavior: 'instant' });
  });

  it('simply goes there where there is no page to slide, or nothing is to move', () => {
    followScroll(null, 400, GLIDE);
    followScroll(inside, 100, GLIDE);
    expect(scrollTo.mock.calls.map((call) => call[0].top)).toEqual([400, 100]);
  });
});
