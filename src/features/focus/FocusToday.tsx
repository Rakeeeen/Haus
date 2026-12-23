import React from 'react';
import { useFocusRecord } from '@/data/useFocusRecord';
import { useWorkOptional } from '@/data/useWork';
import { arabicCount, SESSION } from '@/domain/arabicCount';
import { durationLabel } from '@/domain/focus/taskTime';
import { byTask, todaysSessions } from '@/domain/focus/today';
import { shownClockTime } from '@/domain/clock';
import { byLang, tr } from '@/lib/i18n';

/** Today's focus: what it adds up to, then each task worked on — its sessions together, and when the latest ended. */
export const FocusToday: React.FC = () => {
  const { logs, sessions } = useFocusRecord();
  const work = useWorkOptional();
  const today = todaysSessions(logs, sessions);
  const minutes = today.reduce((sum, s) => sum + s.duration, 0);
  const said = (n: number) => byLang(n === 1 ? '1 session' : `${n} sessions`, arabicCount(n, SESSION));

  return (
    <aside className="card !p-0 min-w-0 flex flex-col">
      <header className="p-6 text-start">
        <h2 className="font-sans-main text-[20px] leading-8 font-black text-ink">{tr('Today')}</h2>
        <p className="text-[14px] leading-6 text-ink-mute">{today.length > 0 ? `${durationLabel(minutes)} · ${said(today.length)}` : tr('No focus yet')}</p>
      </header>
      {today.length === 0 ? (
        <p className="flex-1 grid place-items-center border-t border-ink/10 px-6 py-8 text-center text-[14px] leading-6 text-ink-faint max-w-full">{tr('Your sessions show here as you finish them.')}</p>
      ) : (
        <ul className="flex-1 min-h-0 border-t border-ink/10 divide-y divide-ink/10 lg:max-h-[440px] overflow-y-auto">
          {byTask(today).map((row) => (
            <li key={row.taskId ?? ''} className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3">
              <span className="min-w-0 flex flex-col">
                <span dir="auto" className="truncate title-fit text-start font-sans-main text-[14px] text-ink">
                  {work?.tasks.find((t) => t.id === row.taskId)?.title || tr('No task')}
                </span>
                <span className="font-mono-main text-[12px] text-ink-mute">
                  {row.sessions > 1 && `${said(row.sessions)} · `}{shownClockTime(row.lastTime)}
                </span>
              </span>
              <span className="shrink-0 font-mono-main text-[14px] font-bold text-ink">{durationLabel(row.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
};
