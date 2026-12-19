import React from 'react';
import { useBlocks } from '@/data/useBlocks';
import { blockPickingDay, blocksOn, blockTime, findBlock } from '@/domain/work/blocks';
import { dayKey } from '@/domain/work/tasks';
import { Field } from '@/ui/Form';
import { SelectMenu } from '@/ui/SelectMenu';
import { shortDate } from '@/features/work/components/chips';
import { tr } from '@/lib/i18n';

/**
 * Which block a task is in: one of the blocks of its day — today's, or the day it starts when that is ahead. Each is named
 * with its hours, since a day can hold two blocks of one name. Kept with the owner's settings, never on the task.
 */
export const TaskBlockField: React.FC<{
  /** What was chosen in this dialog ('' for none), or null while untouched (then the saved choice shows). */
  chosen: string | null;
  taskId: string | null;
  /** The task's start, as it stands in the dialog. */
  date: string | null;
  onChange: (blockId: string) => void;
}> = ({ chosen, taskId, date, onChange }) => {
  const { calendar, links, ready } = useBlocks(true);
  const day = blockPickingDay(date);
  const blocks = blocksOn(calendar.blocks, day);
  const saved = taskId ? links.tasks[taskId] : undefined;
  const value = chosen ?? (saved?.day === day ? findBlock(saved, blocks)?.id ?? '' : '');
  return (
    <Field label={day === dayKey(new Date()) ? tr('Block — today\'s') : tr('Block — {day}', { day: shortDate(day) })}>
      {blocks.length === 0 ? (
        <p className="font-mono-main text-[12px] text-ink-mute">{calendar.blocks.length ? tr('The calendar has no blocks that day yet.') : tr('Blocks appear here once the bot has read your calendar.')}</p>
      ) : (
        <SelectMenu
          ariaLabel={tr('Block')}
          value={value}
          disabled={!ready}
          onChange={onChange}
          options={[{ value: '', label: tr('No block') }, ...blocks.map((b) => ({ value: b.id, label: `${blockTime(b.start)} – ${blockTime(b.end)} · ${b.title}` }))]}
        />
      )}
    </Field>
  );
};
