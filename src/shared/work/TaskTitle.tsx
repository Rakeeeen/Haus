import React from 'react';
import { useFocusedTaskId } from '@/data/focusedTask';
import type { Task } from '@/domain/work/types';
import { Highlight } from '@/ui/Highlight';
import { tr } from '@/lib/i18n';

/** A task's title as every list writes it: highlighted while the focus is on that task (SPEC 6.19). */
export const TaskTitle: React.FC<{ task: Task }> = ({ task }) => (
  <Highlight on={useFocusedTaskId() === task.id}>{task.title || tr('Untitled')}</Highlight>
);
