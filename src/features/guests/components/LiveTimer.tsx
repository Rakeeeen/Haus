import React from 'react';
import type { LiveFocus } from '@/domain/focus/live';
import { durationLabel } from '@/domain/focus/taskTime';
import { clock12 } from '@/domain/clock';
import { PixelDigits } from '@/ui/PixelDigits';
import { ProgressBar } from '@/ui/ProgressBar';
import { ListRow } from '@/ui/ListRow';
import { tr } from '@/lib/i18n';

const two = (n: number) => String(n).padStart(2, '0');

const stateOf = (live: LiveFocus): string => {
  if (live.lastSeen) return tr('Left running, last seen {when}', { when: clock12(new Date(live.lastSeen)) });
  if (live.mode === 'break') return live.running ? tr('On a break') : tr('Break paused');
  return live.running ? tr('Focusing now') : tr('Paused');
};

/** Their timer as it counts, second by second: what it is doing, on which task, what is left, and how far along. */
export const LiveTimer: React.FC<{ live: LiveFocus; task: string | null; onOpenTask?: () => void }> = ({ live, task, onOpenTask }) => {
  const seconds = live.overSeconds || live.leftSeconds;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="min-w-0 flex flex-col gap-1">
          <span className="text-[14px] font-bold text-[var(--sepia-mark)]">{stateOf(live)}</span>
          {task && (
            <ListRow disabled={!onOpenTask} onClick={onOpenTask} className="!p-0 !rounded-none max-w-full hover:!bg-transparent enabled:hover:underline disabled:!cursor-default">
              <span dir="auto" className="truncate text-[24px] font-black leading-relaxed text-ink text-start">{task}</span>
            </ListRow>
          )}
        </div>
        <div className="shrink-0 flex items-center gap-2" dir="ltr">
          {!!live.overSeconds && <span className="font-mono-main text-[32px] font-black text-ink">+</span>}
          <PixelDigits mm={two(Math.floor(seconds / 60))} ss={two(seconds % 60)} height="clamp(48px, 7vw, 72px)" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="flex-1 min-w-0"><ProgressBar value={live.done / live.length} /></span>
        <span className="shrink-0 font-mono-main text-[12px] text-ink-mute tabular-nums">
          {tr('{done} of {length}', { done: durationLabel(live.done), length: durationLabel(live.length) })}
        </span>
      </div>
    </div>
  );
};
