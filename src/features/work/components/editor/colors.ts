import { tr } from '@/lib/i18n';
import { ORANGE_INK, PURPLE_INK, strokeOf } from '@/ui/markerStroke';

/** Notion's colours for a highlight or for the words themselves, but yellow; Haus's purple first. */
export const NOTE_COLORS = [
  { value: 'purple', label: tr('Purple'), rgb: PURPLE_INK },
  { value: 'gray', label: tr('Gray'), rgb: '138,138,138' },
  { value: 'brown', label: tr('Brown'), rgb: '166,117,86' },
  { value: 'orange', label: tr('Orange'), rgb: ORANGE_INK },
  { value: 'green', label: tr('Green'), rgb: '58,168,108' },
  { value: 'blue', label: tr('Blue'), rgb: '62,130,214' },
  { value: 'pink', label: tr('Pink'), rgb: '214,82,150' },
  { value: 'red', label: tr('Red'), rgb: '221,82,70' },
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number]['value'];

export const isNoteColor = (value: unknown): value is NoteColor => NOTE_COLORS.some((c) => c.value === value);
export const colorRgb = (value: string): string => (NOTE_COLORS.find((c) => c.value === value) ?? NOTE_COLORS[0]).rgb;

/** The highlighter's stroke (ui/markerStroke) in one of these colours. */
export const markerStroke = (color: string): string => strokeOf(colorRgb(color));
