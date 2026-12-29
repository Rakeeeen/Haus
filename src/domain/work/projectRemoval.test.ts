import { describe, expect, it } from 'vitest';
import { splitTasks } from '@/domain/work/projectRemoval';

const task = (id: string, projectIds: string[]) => ({ id, projectIds });

describe('what goes with a deleted project (SPEC 7.11)', () => {
  it('takes the tasks that are in it and nowhere else; one in another project only leaves it', () => {
    const tasks = [task('only', ['p']), task('both', ['p', 'q']), task('other', ['q']), task('none', [])];
    const { deleted, unlinked } = splitTasks(tasks, 'p');
    expect(deleted.map((t) => t.id)).toEqual(['only']);
    expect(unlinked.map((t) => t.id)).toEqual(['both']);
  });
});
