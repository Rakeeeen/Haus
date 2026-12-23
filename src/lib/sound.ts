import taskDoneUrl from '@/assets/sounds/task-done.wav';
import noticeUrl from '@/assets/sounds/notice.m4a';
import { noticeState } from '@/lib/noticeStore';

/**
 * Haus's two sounds: the small, warm rising chime a finished task makes (scripts/sound/build_task_done.py) and the soft guitar
 * of a notification (scripts/sound/build_guitar.py, `guitar-1`, as .m4a). Both play at a modest volume, so they confirm and never
 * startle. A browser allows sound only after a click or a key; failing to play (no audio, a page not yet touched) is silent.
 */
const VOLUME = 0.5;
const loaded = new Map<string, HTMLAudioElement>();

function play(url: string): void {
  try {
    if (window.localStorage.getItem('haus_sound') === 'off') return;
  } catch { /* no storage: sound stays on */ }
  try {
    let source = loaded.get(url);
    if (!source) loaded.set(url, (source = Object.assign(new Audio(url), { preload: 'auto' })));
    // A copy, so two in a row ring over each other instead of the second cutting the first off.
    const voice = source.cloneNode(true) as HTMLAudioElement;
    voice.volume = VOLUME;
    void voice.play().catch(() => { /* blocked or unavailable */ });
  } catch { /* no audio */ }
}

export const playTaskDone = (): void => play(taskDoneUrl);
export const playNotice = (): void => { if (!noticeState().muted) play(noticeUrl); };
