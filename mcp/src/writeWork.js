// The tools that change the work: tasks and their blocks, projects and who is on them, sprints.
import { DAY, ID, PRIORITY, PROJECT_STATUS, flag, names, object, oneOf, text } from './writeKit.js';

const BLOCK = text('A calendar block of the task’s day, by name (haus_schedule lists them)');
const PEOPLE = names('Who it is for: guests’ names or e-mails, and "حامد" for him. Others then see it, so only as he says');
const DELETE_NOTE = 'Only when he asks to delete it; say what will go first. haus_restore brings it back.';

export const taskTools = (tool) => [
  tool('haus_add_task', 'task_add', 'Adds a task. With no date it is dated today; `block` puts it in a block of that day. Slack tells the people it is given to, and the team’s channel when it is not his alone.', object({ title: text('In his words (Arabic)'), date: DAY, endDate: DAY, priority: PRIORITY, project: text('A project’s name'), sprint: ID('haus_records work_sprints'), people: PEOPLE, block: BLOCK, description: text('More about it') }, ['title'])),
  tool('haus_update_task', 'task_update', 'Changes a task: status (done, dropped…), title, days, priority, description, projects, sprint or who it is for. Slack hears of it as when he changes it himself.', object({ id: ID('haus_tasks'), status: oneOf(['todo', 'doing', 'hold', 'done', 'dropped']), title: text('New title'), date: DAY, endDate: DAY, priority: PRIORITY, description: text('Replaces what is there'), projects: names('Its projects by name (replaces them; empty for none)'), sprint: text('A sprint id, or empty to take it out'), people: PEOPLE }, ['id'])),
  tool('haus_set_block', 'task_block', 'Puts a task in a calendar block of a day (its own day, else today), or takes it out with no block.', object({ id: ID('haus_tasks'), block: BLOCK, day: DAY }, ['id'])),
  tool('haus_comment_task', 'task_comment', 'Writes a comment on a task, as him.', object({ id: ID('haus_tasks'), text: text('The comment') }, ['id', 'text'])),
  tool('haus_delete_task', 'task_delete', `Deletes a task. ${DELETE_NOTE}`, object({ id: ID('haus_tasks') }, ['id']), { destructive: true }),
];

const PROJECT = { status: PROJECT_STATUS, priority: PRIORITY, lead: text('Who leads it'), date: DAY, endDate: DAY, client: text('Who it is for (only he sees this)') };

export const projectTools = (tool) => [
  tool('haus_add_project', 'project_add', 'Makes a project.', object({ name: text('Its name'), ...PROJECT }, ['name'])),
  tool('haus_update_project', 'project_update', 'Changes a project’s name, status, priority, lead, days or client.', object({ name: text('Its name or id'), newName: text('A new name'), ...PROJECT }, ['name'])),
  tool('haus_share_project', 'project_share', 'Sets who is on a project (guests): they can then see it. Only the people he names; it replaces the list.', object({ name: text('Its name or id'), members: names('Guests’ names or e-mails; empty to take everyone off'), admins: names('Those of them who run it'), seeAll: flag('Members see every task of it, not only their own') }, ['name', 'members']), { destructive: true }),
  tool('haus_delete_project', 'project_delete', `Deletes a project with its own tasks, sprints and notes. ${DELETE_NOTE}`, object({ name: text('Its name or id') }, ['name']), { destructive: true }),
];

export const sprintTools = (tool) => [
  tool('haus_add_sprint', 'sprint_add', 'Plans a sprint for a project.', object({ project: text('A project’s name'), start: DAY, end: DAY, name: text('Optional'), goal: text('What it is for') }, ['project', 'start', 'end'])),
  tool('haus_update_sprint', 'sprint_update', 'Changes a sprint’s name, goal or days; `start: true` starts it.', object({ id: ID('haus_records work_sprints'), name: text('Its name'), goal: text('Its goal'), from: DAY, to: DAY, start: flag('Start it now') }, ['id'])),
  tool('haus_close_sprint', 'sprint_close', 'Closes a sprint: what is still open goes to the next one or back to the backlog.', object({ id: ID('haus_records work_sprints'), carry: oneOf(['next', 'backlog']), learned: text('What he learned from it') }, ['id', 'carry'])),
  tool('haus_delete_sprint', 'sprint_delete', `Deletes a sprint; its tasks stay. ${DELETE_NOTE}`, object({ id: ID('haus_records work_sprints') }, ['id']), { destructive: true }),
];
