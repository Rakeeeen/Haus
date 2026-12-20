import { tr } from '@/lib/i18n';

/** Notion's colours for a highlight or for the words themselves, but yellow; Haus's purple first. */
export const NOTE_COLORS = [
  { value: 'purple', label: tr('Purple'), rgb: '148,97,240' },
  { value: 'gray', label: tr('Gray'), rgb: '138,138,138' },
  { value: 'brown', label: tr('Brown'), rgb: '166,117,86' },
  { value: 'orange', label: tr('Orange'), rgb: '222,128,44' },
  { value: 'green', label: tr('Green'), rgb: '58,168,108' },
  { value: 'blue', label: tr('Blue'), rgb: '62,130,214' },
  { value: 'pink', label: tr('Pink'), rgb: '214,82,150' },
  { value: 'red', label: tr('Red'), rgb: '221,82,70' },
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number]['value'];

export const isNoteColor = (value: unknown): value is NoteColor => NOTE_COLORS.some((c) => c.value === value);
export const colorRgb = (value: string): string => (NOTE_COLORS.find((c) => c.value === value) ?? NOTE_COLORS[0]).rgb;

/**
 * A stroke of a highlighter pen, stretched behind the words: its edges wander, its ends are cut on the slant, and a second
 * pass leaves it darker down the middle, as ink does when the hand goes over it.
 */
export function markerStroke(color: string): string {
  const ink = `rgb(${colorRgb(color)})`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'>`
    + `<path fill='${ink}' fill-opacity='.36' d='M7 11C30 6 52 13 86 9S150 5 176 8S199 9 197 13C195 19 191 22 194 28S196 36 186 36C160 33 140 39 108 36S52 33 30 37S3 39 4 33C5 27 10 24 7 19S3 12 7 11Z'/>`
    + `<path fill='${ink}' fill-opacity='.24' d='M2 21C40 15 68 22 104 18S170 14 199 18C200 23 195 25 197 29C164 34 132 27 98 31S36 33 3 31C1 27 4 25 2 21Z'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
