import React from 'react';
import { useFocusRecord } from '@/data/useFocusRecord';
import { useWorkOptional } from '@/data/useWork';
import { arabicCount, SESSION } from '@/domain/arabicCount';
import { durationLabel } from '@/domain/focus/taskTime';
import { todaysSessions } from '@/domain/focus/today';
import { shownClockTime } from '@/domain/clock';
import { byLang, tr } from '@/lib/i18n';

/** Today's sessions: what they add up to, then each one — its task, when it ended and how long it was. */
export const FocusToday: React.FC = () => {
  const { logs, sessions } = useFocusRecord();
  const work = useWorkOptional();
  const today = todaysSessions(logs, sessions);
  const minutes = today.reduce((sum, s) => sum + s.duration, 0);
  const count = byLang(today.length === 1 ? '1 session' : `${today.length} sessions`, arabicCount(today.length, SESSION));

  return (
    <aside className="card !p-0 min-w-0">
      <header className="flex flex-wrap items-baseline justify-between gap-2 p-4 sm:px-6">
        <h2 className="font-sans-main text-[16px] font-black text-ink">{tr('Today')}</h2>
        {today.length > 0 && <p className="font-mono-main text-[12px] text-ink-mute">{count} · {durationLabel(minutes)}</p>}
      </header>
      {today.length === 0 ? (
        <p className="border-t border-ink/10 px-4 sm:px-6 py-6 font-mono-main text-[14px] text-ink-mute">{tr('No focus yet')}</p>
      ) : (
        <ul className="border-t border-ink/10 divide-y divide-ink/10 lg:max-h-[360px] overflow-y-auto">
          {today.map((s, i) => (
            <li key={`${s.time}-${today.length - i}`} className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3">
              <span className="min-w-0 flex flex-col">
                <span dir="auto" className="truncate title-fit text-start font-sans-main text-[14px] text-ink">
                  {work?.tasks.find((t) => t.id === s.taskId)?.title || tr('No task')}
                </span>
                <span className="font-mono-main text-[12px] text-ink-mute">{shownClockTime(s.time)}</span>
              </span>
              <span className="shrink-0 font-mono-main text-[14px] font-bold text-ink">{durationLabel(s.duration)}</span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
};
