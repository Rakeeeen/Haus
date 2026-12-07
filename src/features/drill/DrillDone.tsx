import React from 'react';
import { DrillFrame } from '@/features/drill/DrillFrame';
import { Pct } from '@/features/drill/parts';
import type { MorningDrill } from '@/features/drill/useMorningDrill';
import { Button } from '@/ui/Button';

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <li className="flex justify-between gap-4 text-[16px]">
    <span className="text-ink/60">{label}</span>
    <span className="text-ink">{children}</span>
  </li>
);

/** The day's session is in: where he stands, a word when new tools are running out, and the door into Haus. */
export const DrillDone: React.FC<{ summary: MorningDrill['summary']; onEnter: () => void }> = ({ summary, onEnter }) => (
  <DrillFrame>
    <header className="flex flex-col gap-2">
      <h1 className="text-[32px] font-bold text-ink leading-[48px]">خلصت جلسة النهارده</h1>
      <p className="text-[16px] text-ink/50">
        {summary.streak > 1 ? <><bdi className="font-mono-main">{summary.streak}</bdi> يوم ورا بعض.</> : 'شوية كل يوم، والأدوات بتتراكم.'}
      </p>
    </header>
    <ul className="flex flex-col gap-2">
      <Row label="أدوات اتعلمتها"><bdi className="font-mono-main">{summary.learned}</bdi> من <bdi className="font-mono-main">{summary.total}</bdi></Row>
      {summary.reviewRate !== null && <Row label="المراجعات اللي جت صح"><Pct value={summary.reviewRate * 100} /></Row>}
      {summary.settled > 0 && <Row label="توقعات اتحسمت"><bdi className="font-mono-main">{summary.settled}</bdi></Row>}
    </ul>
    {summary.refill && (
      <p role="status" className="text-[16px] text-[var(--sepia-mark)] bg-[color-mix(in_srgb,var(--sepia-mark)_12%,transparent)] rounded-box px-4 py-2">
        {summary.left > 0
          ? <>فاضل <bdi className="font-mono-main">{summary.left}</bdi> أدوات جديدة بس. اطلب من Claude يكتب 60 كمان.</>
          : 'الأدوات الجديدة خلصت، والجلسة بترجّعلك القديمة. اطلب من Claude يكتب 60 كمان.'}
      </p>
    )}
    <Button onClick={onEnter} autoFocus className="self-start">ادخل هاوس</Button>
  </DrillFrame>
);
