/**
 * One beat drawn as a heart monitor draws it: the small wave (P), the sharp spike with its dips (Q R S), and the round wave
 * after it (T). How high and how deep it goes is that beat's rate among the others, and its width is its length: everything
 * that changes on the trace comes from his readings. The shape itself is an illustration: the band gives no ECG.
 */

/** The box a beat is drawn in, and where its resting line runs. */
export const ECG = { height: 112, base: 66 };

/** The width the beat's shape is written on; it is stretched or pressed to the beat's own, so beats follow without a rest. */
const SHAPE = 150;

/** `strength`: 0 for the slowest of the beats drawn, 1 for the fastest. */
export function ecgPath(width: number, strength: number): string {
  const s = width / SHAPE;
  const at = (x: number, up = 0) => `${+(x * s).toFixed(1)} ${+(ECG.base - up).toFixed(1)}`;
  const p = 6 + 8 * strength;
  const q = 4 + 8 * strength;
  const r = 20 + 42 * strength;
  const dip = 12 + 28 * strength;
  const t = 10 + 18 * strength;
  return [
    `M0 ${ECG.base}`, `L${at(8)}`,
    `C${at(14)} ${at(16, p)} ${at(23, p)}`, `C${at(30, p)} ${at(32)} ${at(38)}`,
    `L${at(46)}`, `L${at(52, -q)}`, `L${at(61, r)}`, `L${at(71, -dip)}`, `L${at(78)}`, `L${at(88)}`,
    `C${at(98)} ${at(100, t)} ${at(112, t)}`, `C${at(122, t)} ${at(126)} ${at(138)}`,
    `L${+width.toFixed(1)} ${ECG.base}`,
  ].join(' ');
}
