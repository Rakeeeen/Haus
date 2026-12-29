import React, { useState } from 'react';
import { nightOf, onTime, sleepDays } from '@/domain/health/reading';
import { shiftDay } from '@/domain/health/log';
import { daysBetween } from '@/domain/health/days';
import { spoken } from '@/domain/health/words';
import type { Watch } from '@/domain/health/watch';
import type { CalendarBlock } from '@/domain/work/blocks';
import { DayBars } from '@/features/health/components/panels/DayBars';
import { daysSaid } from '@/features/health/format';
import { IconButton } from '@/ui/Button';
import { Collapse } from '@/ui/Collapse';
import { DatePicker } from '@/ui/DatePicker';
import { IconChevronRight } from '@/ui/icons';
import { Segmented } from '@/ui/Segmented';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

type Span = '7' | '14' | 'range';
/** More columns than this can't be told apart. */
const MOST = 31;

/**
 * The nights before: seven or fourteen at a time, turned page by page, or those between two days he picks. A column pressed
 * shows that night above.
 */
export const SleepHistory: React.FC<{
  watch: Watch; today: string; goal: number; blocks: readonly CalendarBlock[]; fajr?: string; picked: string; onPick: (day: string) => void;
}> = ({ watch, today, goal, blocks, fajr, picked, onPick }) => {
  const [span, setSpan] = useState<Span>('7');
  const [back, setBack] = useState(0);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const size = span === 'range' ? 0 : Number(span);
  const last = span === 'range' ? to ?? today : shiftDay(today, -back * size);
  const first = span === 'range' ? from ?? shiftDay(last, -6) : shiftDay(last, -(size - 1));
  const length = Math.max(1, Math.min(MOST, daysBetween(first, last) + 1));
  const days = sleepDays(watch, last, length).reverse()
    .map((day) => ({ day: day.day, value: day.asleep, good: onTime(day, nightOf(watch, blocks, day.day, fajr)) }));
  const turn = (by: number) => setBack((pages) => Math.max(0, pages + by));
  // Beside the filter where there is room; a phone has none, so there they open under it.
  const phone = useMediaQuery('(max-width: 639px)');
  const dates = (
    <div className={phone ? 'flex flex-wrap justify-end gap-2 pt-4' : 'flex gap-2 ps-3 w-max whitespace-nowrap'}>
      <DatePicker ariaLabel={tr('From day')} label={tr('From day')} allowClear={false} value={first} onChange={setFrom} />
      <DatePicker ariaLabel={tr('To day')} label={tr('To day')} allowClear={false} value={last} onChange={setTo} />
    </div>
  );

  return (
    <section className="card !p-4 sm:!p-8 flex flex-col gap-4">
      {/* No gap of the card's between the two: the row under the filter brings its own space as it opens. */}
      <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-[20px] font-bold">{tr('The nights before')}</h3>
        {/* Beside the filter, the arrows give their place to the two days and take it back: each by its own width. */}
        <div className="flex items-center">
          <div className="w-72"><Segmented options={[{ value: '7' as Span, label: daysSaid(7) }, { value: '14' as Span, label: daysSaid(14) }, { value: 'range' as Span, label: tr('From, to') }]} value={span} onChange={(next) => { setSpan(next); setBack(0); }} /></div>
          <Collapse side open={span !== 'range'}>
            <div className="flex gap-2 ps-3 w-max">
              <IconButton aria-label={tr('Earlier')} onClick={() => turn(1)}><IconChevronRight size={14} className="ltr:rotate-180" /></IconButton>
              <IconButton aria-label={tr('Later')} disabled={back === 0} onClick={() => turn(-1)}><IconChevronRight size={14} className="rtl:rotate-180" /></IconButton>
            </div>
          </Collapse>
          {!phone && <Collapse side open={span === 'range'}>{dates}</Collapse>}
        </div>
      </div>
      {phone && <Collapse open={span === 'range'}>{dates}</Collapse>}
      </div>
      <DayBars days={days} goal={goal} goalName={tr('Goal')} today={today} format={spoken} picked={picked} onPick={onPick} todayName={tr('Last night')} wordy />
      <p className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-ink-mute">
        <span className="flex items-center gap-2"><span aria-hidden className="w-4 h-3 rounded-full bg-sepia-mark" />{tr('You slept in your night')}</span>
        <span className="flex items-center gap-2"><span aria-hidden className="w-4 h-3 rounded-full bg-ink" />{tr('Mostly outside it')}</span>
      </p>
    </section>
  );
};
