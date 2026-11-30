import type { TaskStatus } from '@/domain/work/types';
import type { ChipTone } from '@/ui/Chip';

/** The colour each task status wears. On hold is outlined: started, but not being worked on right now. */
export const TASK_TONE: Record<TaskStatus, ChipTone> = { todo: 'neutral', doing: 'sepia', hold: 'ink', done: 'neutral', dropped: 'neutral' };
