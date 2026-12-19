import { describe, expect, it } from 'vitest';
import { OWNER_KEY } from '@/domain/work/sharing';
import { finishedTaskDraft, taskDraftOf, taskDraftProblem } from '@/domain/work/taskDraft';
import type { Sprint } from '@/domain/work/types';

const blank = taskDraftOf({ kind: 'new', defaults: {} });
const sprint = { id: 's1', projectId: 'p1' } as Sprint;

describe('a task draft', () => {
  it('starts as a to-do of Hamed\'s, taking an older task\'s single project', () => {
    expect(blank).toMatchObject({ status: 'todo', assigneeUids: [OWNER_KEY], projectIds: [], sprintId: null });
    expect(taskDraftOf({ kind: 'new', defaults: { projectId: 'p1' } }).projectIds).toEqual(['p1']);
  });

  it('needs a title and an end that is not before its start', () => {
    expect(taskDraftProblem({ ...blank, title: '  ' })).toBe('no-title');
    expect(taskDraftProblem({ ...blank, title: 'a', date: '2026-02-02', endDate: '2026-02-01' })).toBe('ends-before-start');
    expect(taskDraftProblem({ ...blank, title: 'a', date: '2026-02-02', endDate: '2026-02-02' })).toBeNull();
  });

  it('is saved trimmed, for someone, and out of a sprint whose project it left', () => {
    const draft = { ...blank, title: ' a ', assigneeUids: [], sprintId: 's1', projectIds: ['p2'] };
    expect(finishedTaskDraft(draft, [sprint])).toMatchObject({ title: 'a', assigneeUids: [OWNER_KEY], sprintId: null });
    expect(finishedTaskDraft({ ...draft, projectIds: ['p1'] }, [sprint]).sprintId).toBe('s1');
  });
});
