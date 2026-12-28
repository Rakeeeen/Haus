import React from 'react';
import type { Verdict as Value } from '@/domain/health/reading';
import { tr } from '@/lib/i18n';

const WORDS: Record<Value, () => string> = { low: () => tr('Low|reading'), ok: () => tr('Good'), high: () => tr('High|reading') };

/** A figure's verdict, in a word: purple when it is as it should be, rust when it isn't. */
export const Verdict: React.FC<{ value: Value }> = ({ value }) => (
  <span className={`inline-block rounded-full border px-3 text-[14px] font-bold whitespace-nowrap ${value === 'ok' ? 'border-sepia-mark/50 text-sepia-mark' : 'border-rust/50 text-rust'}`}>{WORDS[value]()}</span>
);
