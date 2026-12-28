import React from 'react';
import type { Pattern } from '@/domain/health/coach/patterns';
import type { Recovery } from '@/domain/health/recovery';
import { patternWords, recoveryWords } from '@/features/health/components/coach/words';
import { tr } from '@/lib/i18n';

/** What his own days show, beyond a single week. */
export const Insights: React.FC<{ patterns: Pattern[]; recovery: Recovery | null }> = ({ patterns, recovery }) => (patterns.length === 0 && !recovery ? null : (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-4">
    <h3 className="text-[14px] font-bold text-ink-mute">{tr('Noticed in your days')}</h3>
    {recovery && <p className="text-[18px] font-bold">{recoveryWords[recovery.level]()}</p>}
    {patterns.map((pattern) => <p key={pattern.measure} className="text-[16px] leading-relaxed">{patternWords(pattern)}</p>)}
  </section>
));
