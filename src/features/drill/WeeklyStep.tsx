import React, { useState } from 'react';
import { MISS_COPY } from '@/features/drill/copy';
import { Choices, Label, Next, Pct } from '@/features/drill/parts';
import { brier, calibration } from '@/domain/drill/forecast';
import type { Forecast, MissReason } from '@/domain/drill/types';

/** Below this many settled forecasts, the bands are too thin to say much; it says so. */
const ENOUGH = 20;

/**
 * Fridays: how his confidence held up, band by band (when he said 70%, how often did it happen?), his score, and the
 * week's worst miss with the question of what went wrong.
 */
export const WeeklyStep: React.FC<{ forecasts: Forecast[]; worst: Forecast | null; onDone: (miss: MissReason | null) => void }> = ({ forecasts, worst, onDone }) => {
  const [miss, setMiss] = useState<MissReason | null>(null);
  const bins = calibration(forecasts).filter((b) => b.count > 0);
  const settled = bins.reduce((n, b) => n + b.count, 0);
  const score = brier(forecasts);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Label>لما قلت… حصل فعلًا</Label>
        {bins.map((b) => {
          const rate = (b.hits / b.count) * 100;
          return (
            <div key={b.from} className="flex flex-col gap-1">
              <div className="flex justify-between text-[16px] text-ink">
                <span>قلت <Pct value={b.from} />–<Pct value={b.from === 90 ? 100 : b.from + 9} /></span>
                <span><Pct value={rate} /> <span className="text-ink/40">(<bdi>{b.hits}</bdi> من <bdi>{b.count}</bdi>)</span></span>
              </div>
              <div className="relative h-2 rounded-full bg-ink/10 overflow-hidden" aria-hidden>
                <div className="absolute inset-y-0 start-0 bg-ink rounded-full" style={{ width: `${rate}%` }} />
                <div className="absolute inset-y-0 w-0.5 bg-[var(--sepia-mark)]" style={{ insetInlineStart: `${b.from + 5}%` }} />
              </div>
            </div>
          );
        })}
        <p className="text-[16px] text-ink/50">
          الخط البنفسجي هو اللي كان المفروض يحصل لو كنت دقيق. {settled < ENOUGH && <>لسه <bdi>{settled}</bdi> توقع بس، فالصورة هتوضح بعد حوالي <bdi>{ENOUGH}</bdi>.</>}
        </p>
        {score !== null && (
          <p className="text-[16px] text-ink/70">
            نتيجتك: <bdi className="font-mono-main">{score.toFixed(2)}</bdi>. صفر يعني دقيق تمامًا، و<bdi className="font-mono-main">0.25</bdi> زي ما تقول <Pct value={50} /> على كل حاجة.
          </p>
        )}
      </div>
      {worst && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 bg-ink/5 rounded-box px-4 py-4">
            <Label>أسوأ توقع الأسبوع ده</Label>
            <p dir="auto" className="text-[18px] leading-8 text-ink text-start">{worst.text}</p>
            <p className="text-[16px] text-ink/50">قلت <Pct value={worst.p} />، و{worst.outcome ? 'حصل' : 'ماحصلش'}.</p>
          </div>
          <Label>الغلط كان فين؟</Label>
          <Choices label="الغلط كان فين" options={(Object.keys(MISS_COPY) as MissReason[]).map((m) => ({ value: m, label: MISS_COPY[m] }))} value={miss} onChange={setMiss} />
        </div>
      )}
      <Next disabled={Boolean(worst) && miss === null} onClick={() => onDone(miss)}>كمّل</Next>
    </section>
  );
};
