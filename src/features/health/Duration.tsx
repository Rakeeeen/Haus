import React from 'react';
import { arabicTimeParts, type TimePart } from '@/domain/arabicClock';
import { hoursAndMinutes } from '@/domain/health/body';
import { byLang, tr } from '@/lib/i18n';

const englishParts = (minutes: number): TimePart[] => {
  const { h, m } = hoursAndMinutes(minutes);
  return [...(h ? [{ figure: String(h), word: tr('hours') }] : []), ...(m || !h ? [{ figure: String(m), word: tr('minutes') }] : [])];
};

/** A length of time: the figures large, each with its whole word after it, smaller. The size is the figures' own. */
export const Duration: React.FC<{ minutes: number; word?: string }> = ({ minutes, word = 'text-[0.55em]' }) => (
  <span className="inline-flex items-baseline gap-[0.3em] whitespace-nowrap">
    {byLang(englishParts, arabicTimeParts)(minutes).map((part) => (
      <span key={part.word} className="inline-flex items-baseline gap-[0.15em]">
        {part.figure && <span>{part.figure}</span>}
        <span className={part.figure ? `font-sans-main font-bold ${word}` : ''}>{part.word}</span>
      </span>
    ))}
  </span>
);
