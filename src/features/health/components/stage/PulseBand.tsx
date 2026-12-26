import React, { useCallback, useMemo } from 'react';
import { ECG, ecgPath } from '@/domain/health/ecg';
import { heightsOf, runOf, type Rhythm } from '@/domain/health/pulse';
import type { Watch } from '@/domain/health/watch';
import { clock } from '@/features/health/format';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN } from '@/ui/icons';
import { useBeatClock } from '@/ui/useBeatClock';
import { tr } from '@/lib/i18n';

/** How fast the trace runs, px a second: slow enough that the beats stand close, one after another. */
const SPEED = 130;
/** More than the trace is ever wide. */
const COVER = 1400;

/** A fade at one end of the trace: a plain layer over it (a mask would have the moving trace redrawn every frame). */
const Fade: React.FC<{ to: 'left' | 'right' }> = ({ to }) => (
  <span className="absolute inset-y-0 w-1/6" style={{ [to === 'right' ? 'left' : 'right']: 0, background: `linear-gradient(to ${to}, var(--paper-dark), transparent)` }} />
);

/** His rhythm running across the page, a beat as long as his is. One box slides, and starts over where the run repeats. */
const Trace: React.FC<{ rates: number[] }> = ({ rates }) => {
  const run = useMemo(() => runOf(rates), [rates]);
  const heights = useMemo(() => heightsOf(rates), [rates]);
  const slide = useCallback((box: HTMLElement, seconds: number) => {
    (box.firstElementChild as HTMLElement).style.transform = `translate3d(${-((seconds % run.total) * SPEED)}px, 0, 0)`;
  }, [run]);
  const box = useBeatClock<HTMLDivElement>(slide);
  const width = run.total * SPEED;
  const copies = Array.from({ length: Math.ceil(COVER / width) + 1 }, (_, i) => i);
  return (
    <div ref={box} data-trace aria-hidden dir="ltr" className="relative overflow-hidden" style={{ height: ECG.height }}>
      <div className="absolute top-0 will-change-transform" style={{ left: 0 }}>
        <svg width={copies.length * width} height={ECG.height} fill="none">
          {copies.map((copy) => run.periods.map((period, beat) => (
            <path key={`${copy}-${beat}`} d={ecgPath(period * SPEED, heights[beat])} transform={`translate(${copy * width + run.starts[beat] * SPEED} 0)`} stroke="var(--ink)" strokeWidth="2" strokeLinecap={ICON_STROKE_LINECAP} strokeLinejoin={ICON_STROKE_LINEJOIN} />
          )))}
        </svg>
      </div>
      <Fade to="right" />
      <Fade to="left" />
    </div>
  );
};

/** The figure with, under the pointer, when it was read and how far it went in the last hour. */
const detailOf = (heart: NonNullable<Watch['heart']>): string => [
  tr('read at {time}', { time: clock(heart.at) }),
  ...(heart.trend?.length ? [tr('{low} to {high} in the last hour', { low: Math.min(...heart.trend), high: Math.max(...heart.trend) })] : []),
].join('\n');

const Reading: React.FC<{ value: string; label: string }> = ({ value, label }) => (
  <div className="flex flex-col items-start gap-2">
    <span className="font-mono-main text-3xl font-black leading-none numeral-box">{value}</span>
    <span className="text-[14px] leading-none text-ink-mute whitespace-nowrap">{label}</span>
  </div>
);

/** Under the heart, the monitor: the rate (read, or expected when the watch is silent), its rhythm, and the recovery figures. */
export const PulseBand = React.memo<{ watch: Watch | null; rhythm: Rhythm | null }>(({ watch, rhythm }) => {
  if (!watch?.heart || !rhythm) return <p className="text-center text-[16px] text-ink-mute">{tr('No reading from the watch yet')}</p>;
  return (
    <section className="card !p-4 sm:!px-8 grid grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 md:gap-8">
      <div className="flex items-center justify-center gap-4" data-tip={rhythm.expected ? undefined : detailOf(watch.heart)}>
        <span className="font-mono-main text-6xl font-black leading-none numeral-box">{rhythm.expected ? rhythm.rates[0] : watch.heart.bpm}</span>
        <span className="flex flex-col gap-2">
          <span className="text-[16px] font-bold leading-none">{tr('beats a minute')}</span>
          {rhythm.expected && <span className="text-[14px] leading-none text-ink-mute whitespace-nowrap">{tr('expected at this hour')}</span>}
        </span>
      </div>
      <div className="min-w-0"><Trace rates={rhythm.trace} /></div>
      <div className="flex justify-center md:justify-end gap-10">
        {watch.resting && <Reading value={String(watch.resting)} label={tr('at rest')} />}
        {watch.hrv && <Reading value={String(watch.hrv)} label={tr('HRV, recovery')} />}
      </div>
    </section>
  );
});
PulseBand.displayName = 'PulseBand';
