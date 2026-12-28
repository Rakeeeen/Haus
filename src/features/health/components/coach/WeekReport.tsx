import React from 'react';
import type { PillarReport, Report } from '@/domain/health/coach/report';
import { findingOf, PILLAR_NAME } from '@/features/health/components/coach/words';
import { ShareBar } from '@/features/health/components/panels/ShareBar';
import { tr } from '@/lib/i18n';

/** Better or worse than the week before; said in words so it needs no arrow to be read. */
const Change: React.FC<{ by: number | null }> = ({ by }) => {
  if (by === null || by === 0) return null;
  return <span className={`text-[14px] font-bold whitespace-nowrap ${by > 0 ? 'text-sepia-mark' : 'text-rust'}`}>{tr(by > 0 ? 'up {n}' : 'down {n}', { n: Math.abs(by) })}</span>;
};

const Row: React.FC<{ pillar: PillarReport; weakest: boolean }> = ({ pillar, weakest }) => (
  <li className="flex flex-col gap-2 py-4">
    <div className="flex items-baseline gap-3">
      <span className={`text-[16px] ${weakest ? 'font-black' : 'font-bold'}`}>{PILLAR_NAME[pillar.id]()}</span>
      <Change by={pillar.change} />
      <span className="font-mono-main text-2xl font-black leading-none ms-auto">{pillar.score ?? '—'}</span>
    </div>
    <ShareBar share={(pillar.score ?? 0) / 100} />
    <p className="text-[14px] text-ink-mute">{findingOf(pillar)}</p>
  </li>
);

/** The seven days before today: one score, and the four it is made of. */
export const WeekReport: React.FC<{ report: Report }> = ({ report }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-2">
    <h3 className="text-[14px] font-bold text-ink-mute">{tr('Your week')}</h3>
    <div className="flex flex-wrap items-baseline gap-3">
      <span className="font-mono-main text-6xl font-black leading-none">{report.score ?? '—'}</span>
      <span className="text-[16px] text-ink-mute">{tr('out of 100')}</span>
      <Change by={report.change} />
    </div>
    {report.weakest && <p className="text-[16px] font-bold">{tr('What is holding you back most: {what}.', { what: PILLAR_NAME[report.weakest]() })}</p>}
    <ul className="flex flex-col divide-y divide-ink/10">
      {report.pillars.map((pillar) => <Row key={pillar.id} pillar={pillar} weakest={pillar.id === report.weakest} />)}
    </ul>
  </section>
);
