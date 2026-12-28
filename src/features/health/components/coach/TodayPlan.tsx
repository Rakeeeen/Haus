import React from 'react';
import type { Action } from '@/domain/health/coach/plan';
import { count } from '@/domain/health/words';
import { actionTitle, actionWhy } from '@/features/health/components/coach/words';
import { ShareBar } from '@/features/health/components/panels/ShareBar';
import { daysSaid } from '@/features/health/format';
import { tr } from '@/lib/i18n';

type Item = { action: Action; kept: boolean | null };

/** How far today has come, under an action that can be counted during the day. */
const Progress: React.FC<Item> = ({ action: { kind, done, target }, kept }) => {
  if (done === null) return null;
  // Staying under a number is not a thing to fill: only what is left of it is said.
  if (kind === 'budget') return <p className="text-[14px] text-ink-mute">{tr('{n} so far today', { n: count(done) })}</p>;
  return (
    <div className="flex items-center gap-4">
      <div className="flex-1"><ShareBar share={done / target} /></div>
      <span className={`text-[14px] font-bold whitespace-nowrap ${kept ? 'text-sepia-mark' : 'text-ink-mute'}`}>
        {kept ? tr('Done') : tr('{n} of {m}', { n: count(done), m: count(target) })}
      </span>
    </div>
  );
};

const examWhen = (days: number): string => (days === 0 ? tr('Today') : days === 1 ? tr('Tomorrow') : tr('in {days}', { days: daysSaid(days) }));

/** What to do today, the most needed first: the one thing this page is opened for. */
export const TodayPlan: React.FC<{ plan: Item[]; exam?: { name: string; days: number } }> = ({ plan, exam }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-2">
    {exam && <p className="self-start rounded-full bg-ink/[0.07] px-4 py-1 text-[14px] font-bold">{tr('Exam days: {name}, {when}.', { name: exam.name, when: examWhen(exam.days) })}</p>}
    <h3 className="text-[14px] font-bold text-ink-mute">{tr('Do these today')}</h3>
    {plan.length === 0 && <p className="text-[20px] font-bold">{tr('Nothing is behind. Keep today like the week you had.')}</p>}
    <ol className="flex flex-col divide-y divide-ink/10">
      {plan.map((item, index) => (
        <li key={item.action.kind} className="flex gap-4 py-4">
          <span aria-hidden className="shrink-0 grid place-items-center w-9 h-9 rounded-full bg-sepia text-white font-black">{index + 1}</span>
          <div className="min-w-0 flex-1 flex flex-col gap-2">
            <p className="text-[20px] sm:text-[24px] font-black leading-snug">{actionTitle(item.action)}</p>
            <p className="text-[14px] leading-relaxed text-ink-mute">{actionWhy(item.action)}</p>
            <Progress {...item} />
          </div>
        </li>
      ))}
    </ol>
  </section>
);
