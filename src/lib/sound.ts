import taskDoneUrl from '@/assets/sounds/task-done.wav';
import noticeUrl from '@/assets/sounds/notice.m4a';
import { noticeState } from '@/lib/noticeStore';

/**
 * Haus's two sounds: the small, warm rising chime a finished task makes (scripts/sound/build_task_done.py) and the soft guitar
 * of a notification (scripts/sound/build_guitar.py, `guitar-1`, as .m4a). Both play at a modest volume, so they confirm and never
 * startle. Each is fetched and decoded once, at the first press on the page, and played from memory after that, so it is
 * heard with the press that made it (an <audio> copy per play went back for the file, and was late). A browser allows sound
 * only after a click or a key; failing to play (no audio, a page not yet touched) is silent.
 *
 * The audio is put to sleep once a sound has rung out, and woken for the next one. Left open, it kept the Mac from sleeping,
 * and when WebKit froze the hidden Mac app's page under it, it came back dead: no sound again until Haus was restarted.
 */
const VOLUME = 0.5;
/** How long the audio stays awake after a sound, well past the longer of the two. */
const AWAKE_MS = 10_000;
let audio: AudioContext | null = null;
const decoded = new Map<string, Promise<AudioBuffer>>();
let rest: number | undefined;

function open(): AudioContext {
  audio ??= new AudioContext({ latencyHint: 'interactive' });
  if (audio.state !== 'running') void audio.resume().catch(() => { /* not allowed yet */ });
  window.clearTimeout(rest);
  rest = window.setTimeout(() => void audio?.suspend().catch(() => { /* already closed to us */ }), AWAKE_MS);
  return audio;
}

function load(context: AudioContext, url: string): Promise<AudioBuffer> {
  let sound = decoded.get(url);
  if (!sound) {
    sound = fetch(url).then((file) => file.arrayBuffer()).then((bytes) => context.decodeAudioData(bytes));
    decoded.set(url, sound);
    sound.catch(() => decoded.delete(url)); // asked for again next time
  }
  return sound;
}

function play(url: string): void {
  try {
    if (window.localStorage.getItem('haus_sound') === 'off') return;
  } catch { /* no storage: sound stays on */ }
  // A page not touched yet may not sound: a sound held back would come out at the next press, long after its news.
  if (navigator.userActivation?.hasBeenActive === false) return;
  try {
    const context = open();
    void load(context, url).then((sound) => {
      // A voice of its own, so two in a row ring over each other.
      const voice = context.createBufferSource();
      const level = context.createGain();
      voice.buffer = sound;
      level.gain.value = VOLUME;
      voice.connect(level).connect(context.destination);
      voice.start();
    }).catch(() => { /* unavailable */ });
  } catch { /* no audio */ }
}

/** The first press or key opens the audio and readies both sounds, before either is needed; once is enough. */
const WARMING = ['pointerdown', 'click', 'keydown'] as const;
function warm(): void {
  for (const type of WARMING) window.removeEventListener(type, warm, { capture: true });
  try {
    const context = open();
    for (const url of [taskDoneUrl, noticeUrl]) void load(context, url).catch(() => { /* tried again when played */ });
  } catch { /* no audio */ }
}
// `click` as well as `pointerdown`: a phone lets sound start from the finger lifting, not from it landing.
for (const type of WARMING) window.addEventListener(type, warm, { capture: true, passive: true });

export const playTaskDone = (): void => play(taskDoneUrl);
export const playNotice = (): void => { if (!noticeState().muted) play(noticeUrl); };
