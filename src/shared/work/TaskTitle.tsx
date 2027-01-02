import React from 'react';
import { useFocusedTaskId } from '@/data/focusedTask';
import type { Task } from '@/domain/work/types';
import { Highlight } from '@/ui/Highlight';
import { Linked } from '@/shared/text/Linked';
import { tr } from '@/lib/i18n';

/**
 * A task's title as every list writes it: highlighted while the focus is on that task (SPEC 6.19), its addresses links.
 * `plain` where the title sits inside a button, which can hold no link.
 */
export const TaskTitle: React.FC<{ task: Task; plain?: boolean }> = ({ task, plain = false }) => {
  const title = task.title || tr('Untitled');
  return <Highlight on={useFocusedTaskId() === task.id}>{plain ? title : <Linked text={title} />}</Highlight>;
};
