import { shownName } from '@/lib/i18n';
import React from 'react';

const ARABIC_LETTER = /[؀-ۿ]/;

/**
 * How big the letter is drawn in a round of `size`. A Latin capital at half the round stands about 0.35 of it tall; an
 * Arabic letter has no capital and its body is about half its size, so it is drawn larger to stand as tall (and never under
 * Thmanyah's floor of 14 px once the round is big enough to hold it).
 */
export function initialSize(letter: string, size: number): number {
  if (!ARABIC_LETTER.test(letter)) return Math.round(size * 0.5);
  return Math.round(Math.max(size * 0.64, Math.min(14, size * 0.7)));
}

/** A person's round photo, or their first letter when there is no photo. */
export const Avatar: React.FC<{ name: string; photoUrl?: string | null; size?: number; className?: string }> = ({ name, photoUrl, size = 20, className = '' }) => {
  const letter = shownName(name).trim().charAt(0) || '?';
  const style = { width: size, height: size, fontSize: initialSize(letter, size) };
  return photoUrl ? (
    <img src={photoUrl} alt="" referrerPolicy="no-referrer" style={style} className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span style={style} className={`shrink-0 rounded-full bg-ink/10 text-ink-mute flex items-center justify-center font-sans-main font-bold uppercase ${className}`} aria-hidden>
      {letter}
    </span>
  );
};
