import React from 'react';
import { stageShares, USUAL } from '@/domain/health/reading';
import type { Night, Stage } from '@/domain/health/watch';
import { Duration } from '@/features/health/Duration';
import { Verdict } from '@/features/health/components/panels/Verdict';
import { tr } from '@/lib/i18n';

const ABOUT: Record<string, { name: () => string; means: () => string }> = {
  DEEP: { name: () => tr('Deep'), means: () => tr('The body rests and repairs') },
  REM: { name: () => tr('Dreaming'), means: () => tr('Memory and mood') },
  LIGHT: { name: () => tr('Light|sleep'), means: () => tr('Most of any night') },
  AWAKE: { name: () => tr('Awake'), means: () => tr('Time lost from the night') },
};

const Line: React.FC<{ type: Stage['type']; minutes: number; percent: number; children: React.ReactNode }> = ({ type, minutes, percent, children }) => (
  <li className="grid grid-cols-2 sm:col-span-4 sm:grid-cols-subgrid items-center gap-x-6 gap-y-2 py-4">
    <div>
      <p className="text-[16px] font-bold">{ABOUT[type].name()}</p>
      <p className="text-[14px] text-ink-mute">{ABOUT[type].means()}</p>
    </div>
    <div aria-hidden className="relative h-3 rounded-full bg-ink/10 order-3 col-span-2 sm:order-none sm:col-span-1">
      {USUAL[type] && <span className="absolute inset-y-0 bg-sepia-mark/25" style={{ insetInlineStart: `${USUAL[type]![0]}%`, width: `${USUAL[type]![1] - USUAL[type]![0]}%` }} />}
      <span className="absolute inset-y-0 start-0 rounded-full bg-ink" style={{ width: `${percent}%` }} />
    </div>
    <p className="text-start font-mono-main text-[20px] font-black whitespace-nowrap"><Duration minutes={minutes} word="text-[14px]" /><span className="block text-[14px] font-medium text-ink-mute">{tr('{n}% of it', { n: percent })}</span></p>
    <div className="order-4 col-span-2 sm:order-none sm:col-span-1">{children}</div>
  </li>
);

/** Last night from the inside: each stage's share, the share a night usually holds shaded behind it, and a verdict. */
export const StagesCard: React.FC<{ night: Night }> = ({ night }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-2">
    <h3 className="text-[20px] font-bold">{tr('The night from inside')}</h3>
    {/* One set of columns for every line, each as wide as its longest words: the same margin at both ends of the card. */}
    <ul className="grid sm:grid-cols-[max-content_minmax(0,1fr)_max-content_max-content] sm:gap-x-6 divide-y divide-ink/10">
      {stageShares(night).map((stage) => (
        <Line key={stage.type} type={stage.type} minutes={stage.minutes} percent={stage.percent}>{stage.verdict && <Verdict value={stage.verdict} />}</Line>
      ))}
    </ul>
    <p className="text-[14px] text-ink-mute">{tr('The shaded part of each line is what a night usually holds.')}</p>
  </section>
);
