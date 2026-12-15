/** How a task's block is shown as one small clock (shared/work/BlockMark): a twelve-hour face with the block marked on it. */
import { arabicDuration } from '@/domain/arabicCount';
import { tr, byLang } from '@/lib/i18n';
import { blockTime, type BlockPlace } from '@/domain/work/blocks';

export interface BlockMarkLook {
  tone: 'now' | 'upcoming' | 'missed' | 'quiet';
  /** The block is on now: its line is alive and the part gone by fills in. */
  running: boolean;
  /** Where the block starts on the face, in degrees from twelve. */
  startDeg: number;
  /** How much of the face the block covers, and how much of that has gone by, in degrees. */
  spanDeg: number;
  goneDeg: number;
  /** Where the hand points, as an hour hand would: the time now while the block runs, its end once passed, else its start. */
  handDeg: number;
  /** For the tooltip and screen readers. */
  words: string;
}

/** One hour of a twelve-hour face. */
const DEG_PER_HOUR = 30;
const HOUR_MS = 3_600_000;

/** "2 h 5 min", "40 min". */
const duration = (minutes: number) => byLang(
  [minutes >= 60 ? `${Math.floor(minutes / 60)} h` : '', minutes % 60 ? `${minutes % 60} min` : ''].filter(Boolean).join(' ') || '0 min',
  arabicDuration(minutes),
);

export function blockMarkLook(place: BlockPlace, open: boolean): BlockMarkLook {
  const { block, name, state, progress = 0 } = place;
  const still = { running: false, goneDeg: 0 };
  if (!block) return { tone: 'quiet', ...still, startDeg: 0, spanDeg: 0, handDeg: 0, words: tr('{name} is no longer in the calendar', { name }) };
  const start = new Date(block.start);
  const length = Date.parse(block.end) - start.getTime();
  const startDeg = (start.getHours() % 12) * DEG_PER_HOUR + start.getMinutes() / 2;
  // A block of twelve hours or more is the whole face.
  const spanDeg = Math.min((length / HOUR_MS) * DEG_PER_HOUR, 360);
  const face = { startDeg, spanDeg };
  const hours = `${blockTime(block.start)} – ${blockTime(block.end)}`;
  if (state === 'now' && open) {
    const goneDeg = progress * spanDeg;
    const left = Math.ceil(((1 - progress) * length) / 60_000);
    return { tone: 'now', running: true, ...face, goneDeg, handDeg: startDeg + goneDeg, words: tr('Running now · {name}, {hours} · {left} left', { name, hours, left: duration(left) }) };
  }
  if (state === 'past') return { tone: open ? 'missed' : 'quiet', ...still, ...face, handDeg: startDeg + spanDeg, words: tr(open ? 'Its time has passed · {name}, {hours}' : 'Done · {name}, {hours}', { name, hours }) };
  return { tone: 'upcoming', ...still, ...face, handDeg: startDeg, words: tr(state === 'now' ? 'Done · {name}, {hours}' : 'Not yet · {name}, {hours}', { name, hours }) };
}

/** A part of the clock's face as an SVG path: `sweep` degrees clockwise from `from` (degrees from twelve), round `(500, 500)`. */
export function faceSlice(from: number, sweep: number, radius: number): string {
  const turn = Math.min(Math.max(sweep, 0), 359.9);
  if (!turn) return '';
  const point = (deg: number) => {
    const angle = (deg * Math.PI) / 180;
    return `${Math.round(500 + radius * Math.sin(angle))} ${Math.round(500 - radius * Math.cos(angle))}`;
  };
  return `M500 500 L${point(from)} A${radius} ${radius} 0 ${turn > 180 ? 1 : 0} 1 ${point(from + turn)} Z`;
}
