// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** An audio that wakes only when told to, as a slow output device does. */
function fakeAudio() {
  const voices: { onended: (() => void) | null }[] = [];
  const context = {
    state: 'suspended', destination: {},
    resume: vi.fn(() => Promise.resolve()), suspend: vi.fn(() => Promise.resolve()),
    decodeAudioData: vi.fn(() => Promise.resolve({})),
    createGain: () => ({ gain: { value: 1 }, connect: vi.fn() }),
    createBufferSource: () => {
      const voice = { buffer: null, onended: null as (() => void) | null, connect: (node: unknown) => node, start: vi.fn() };
      voices.push(voice);
      return voice;
    },
  };
  return { context, voices };
}

describe('Haus’s sounds', () => {
  let audio: ReturnType<typeof fakeAudio>;
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', function AudioContext() { return audio.context; });
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) })));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('keeps the audio awake until the sound has rung out, however late it started', async () => {
    const { playTaskDone } = await import('@/lib/sound');
    await vi.advanceTimersByTimeAsync(3000); // the audio made ahead, asleep
    audio.context.suspend.mockClear();
    playTaskDone();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(audio.voices).toHaveLength(1);
    expect(audio.context.suspend).not.toHaveBeenCalled(); // still ringing
    audio.voices[0].onended?.();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(audio.context.suspend).toHaveBeenCalledTimes(1);
  });

  it('sounds in an app nobody has pressed yet, where audio is allowed without it', async () => {
    Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { hasBeenActive: false } });
    const { playNotice } = await import('@/lib/sound');
    playNotice();
    await vi.advanceTimersByTimeAsync(100);
    expect(audio.voices).toHaveLength(1);
  });

  it('drops a sound a browser will not let out, instead of playing it at the next press', async () => {
    let allow = () => {};
    audio.context.resume.mockImplementation(() => new Promise<void>((done) => { allow = done; }));
    const { playNotice } = await import('@/lib/sound');
    playNotice();
    await vi.advanceTimersByTimeAsync(5000);
    allow();
    await vi.advanceTimersByTimeAsync(100);
    expect(audio.voices).toHaveLength(0);
  });
});
