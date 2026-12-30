import taskDoneUrl from '@/assets/sounds/task-done.wav';
import noticeUrl from '@/assets/sounds/notice.m4a';
import moneyUrl from '@/assets/sounds/money.m4a';
import clockUrl from '@/assets/sounds/clock.m4a';
import type { RingSound } from '@/domain/rings';
import { noticeState } from '@/lib/noticeStore';

/**
 * Haus's four sounds: the small, warm rising chime a finished task makes (scripts/sound/build_task_done.py), the soft guitar
 * of a notification (scripts/sound/build_guitar.py, `guitar-1`, as .m4a), for money and subscriptions two soft keys of a
 * grand piano in a large hall (scripts/sound/build_piano.py), and for the focus timer a clock's ding-dong on a vibraphone
 * (scripts/sound/build_clock.py). All play at a modest volume, so they confirm and never
 * startle. Each is fetched and decoded once, at the first press on the page, and played from memory after that, so it is
 * heard with the press that made it (an <audio> copy per play went back for the file, and was late). A browser allows sound
 * only after a click or a key, the Mac app from the start, so it is the audio itself that is asked: one not running within
 * `LET_OUT_MS` is not allowed yet, and the sound is dropped. Failing to play is silent.
 *
 * The audio is put to sleep a while after the last sound has ended (counted from its end, not from the asking: a slow
 * output, or a page held back, starts it late and would be cut), and woken for the next one. Left open, it kept the Mac
 * from sleeping, and when WebKit froze the hidden Mac app's page under it, it came back dead: no sound again until Haus
 * was restarted.
 */
const VOLUME = 0.5;
/** How long the audio may take to start before a sound is given up: later than this, it is no longer the news' sound. */
const LET_OUT_MS = 2_000;
/** How long the audio stays awake with nothing sounding. */
const AWAKE_MS = 10_000;
let audio: AudioContext | null = null;
const decoded = new Map<string, Promise<AudioBuffer>>();
let rest: number | undefined;
/** Sounds asked for and not yet ended. */
let ringing = 0;

/** Counts down to sleep, unless something is still to be heard. */
function restLater(): void {
  window.clearTimeout(rest);
  if (ringing) return;
  rest = window.setTimeout(() => void audio?.suspend().catch(() => { /* already closed to us */ }), AWAKE_MS);
}

const make = (): AudioContext => (audio ??= new AudioContext({ latencyHint: 'interactive' }));

function open(): AudioContext {
  const context = make();
  if (context.state !== 'running') void context.resume().catch(() => { /* not allowed yet */ });
  restLater();
  return context;
}

/** Whether the audio runs, waiting a moment for it to wake. */
function awake(context: AudioContext): Promise<boolean> {
  if (context.state === 'running') return Promise.resolve(true);
  return Promise.race([
    context.resume().then(() => true, () => false),
    new Promise<boolean>((done) => window.setTimeout(() => done(false), LET_OUT_MS)),
  ]);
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
  try {
    const context = open();
    ringing += 1;
    window.clearTimeout(rest);
    const done = () => { ringing -= 1; restLater(); };
    void Promise.all([load(context, url), awake(context)]).then(([sound, allowed]) => {
      if (!allowed) { done(); return; }
      // A voice of its own, so two in a row ring over each other.
      const voice = context.createBufferSource();
      const level = context.createGain();
      voice.buffer = sound;
      level.gain.value = VOLUME;
      voice.connect(level).connect(context.destination);
      voice.onended = done;
      voice.start();
    }).catch(done); // unavailable
  } catch { /* no audio */ }
}

/**
 * Making the audio takes some machines a fifth of a second, which the first press on the page paid for with a stutter. So
 * it is made ahead, asleep, while the page is idle; a press then only wakes it.
 */
function makeAhead(): void {
  try {
    void make().suspend().catch(() => { /* already asleep */ });
  } catch { /* no audio */ }
}
if (window.requestIdleCallback) window.requestIdleCallback(makeAhead, { timeout: 5000 });
else window.setTimeout(makeAhead, 2000);

/** The first press or key opens the audio and readies the sounds, before either is needed; once is enough. */
const WARMING = ['pointerdown', 'click', 'keydown'] as const;
function warm(): void {
  for (const type of WARMING) window.removeEventListener(type, warm, { capture: true });
  try {
    const context = open();
    for (const url of [taskDoneUrl, noticeUrl, moneyUrl, clockUrl]) void load(context, url).catch(() => { /* tried again when played */ });
  } catch { /* no audio */ }
}
// `click` as well as `pointerdown`: a phone lets sound start from the finger lifting, not from it landing.
for (const type of WARMING) window.addEventListener(type, warm, { capture: true, passive: true });

export const playTaskDone = (): void => play(taskDoneUrl);
const NOTICE: Record<RingSound, string> = { plain: noticeUrl, money: moneyUrl, focus: clockUrl };
export const playNotice = (sound: RingSound = 'plain'): void => { if (!noticeState().muted) play(NOTICE[sound]); };
