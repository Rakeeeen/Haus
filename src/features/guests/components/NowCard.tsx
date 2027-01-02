import React from 'react';
import type { LiveFocus } from '@/domain/focus/live';
import { isOnline, presenceLine, type Presence } from '@/domain/presence';
import { LiveTimer } from '@/features/guests/components/LiveTimer';
import { Avatar } from '@/ui/Avatar';
import { tr } from '@/lib/i18n';

/**
 * What they are doing this second, ahead of everything else: here or not, and their timer counting. A running timer that is
 * still being confirmed means they are here, whatever their last "where I am" says.
 */
export const NowCard: React.FC<{
  name: string; photoUrl?: string | null; presence: Presence | undefined; live: LiveFocus | null; loading: boolean; unreadable: boolean; now: number;
  task: string | null; onOpenTask?: () => void;
}> = ({ name, photoUrl, presence, live, loading, unreadable, now, task, onOpenTask }) => {
  const fresh = !!presence && isOnline(presence.at, new Date(now));
  const here = fresh || !!live?.running;
  return (
    // One height, said or not: nothing under it moves when the figures arrive.
    <section aria-live="polite" className="card !p-6 sm:!px-8 h-80 sm:h-64 flex flex-col gap-6 overflow-hidden">
      <div className="flex items-center gap-4">
        <span className="relative shrink-0">
          <Avatar name={name} photoUrl={photoUrl} size={56} />
          <span aria-hidden className={`absolute -bottom-0.5 -end-0.5 w-4 h-4 rounded-full border-2 border-[var(--paper-dark)] ${here ? 'bg-forest' : 'bg-ink/25'}`} />
        </span>
        <span className="min-w-0 truncate text-[20px] font-black text-ink">{here && !fresh ? tr('Online') : presenceLine(presence, new Date(now))}</span>
      </div>
      {live ? <div className="flex-1 flex flex-col justify-center"><LiveTimer live={live} task={task} onOpenTask={onOpenTask} /></div> : !loading && (
        <p role={unreadable ? 'alert' : undefined} className={`flex-1 grid place-items-center text-center text-[16px] ${unreadable ? 'font-bold text-rust' : 'text-ink-mute'}`}>
          {unreadable ? tr('Their figures can’t be read right now.') : tr('Not focusing right now')}
        </p>
      )}
    </section>
  );
};
