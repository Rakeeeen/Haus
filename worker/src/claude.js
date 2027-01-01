// What else Claude may write for Hamed (his food and fasting are food.js): everything he writes himself except money. Each
// is written the way the app writes it, by the app's own rules, and stamped so every device sees it; what is deleted or
// overwritten is kept to be brought back (claude/trash).
import { cairoDay, cairoWall } from './taskRules.js';
import { bad } from './claude/common.js';
import { setBlock } from './claude/blocks.js';
import { body, device, water } from './claude/daily.js';
import { guest, pause } from './claude/guests.js';
import { forgetFood, goals, inbody, removeEaten, removeFigure } from './claude/health.js';
import { noteAdd, noteAppend, noteDelete, noteUpdate } from './claude/notes.js';
import { projectAdd, projectDelete, projectShare, projectUpdate } from './claude/projects.js';
import { sprintAdd, sprintClose, sprintDelete, sprintUpdate } from './claude/sprints.js';
import { taskAdd, taskComment, taskDelete, taskUpdate } from './claude/tasks.js';
import { restore } from './claude/trash.js';

export async function claudeRequest(deps, input, now = new Date()) {
  const { store } = deps;
  const today = cairoDay(now);
  const on = (act) => () => act(store, input, now);
  const actions = {
    task_add: () => taskAdd(deps, input, now, today),
    task_update: () => taskUpdate(deps, input, now),
    task_delete: on(taskDelete), task_comment: on(taskComment), task_block: on(setBlock),
    project_add: on(projectAdd), project_update: on(projectUpdate), project_share: on(projectShare), project_delete: on(projectDelete),
    sprint_add: on(sprintAdd), sprint_update: on(sprintUpdate), sprint_close: on(sprintClose), sprint_delete: on(sprintDelete),
    note_add: on(noteAdd), note_append: on(noteAppend), note_update: on(noteUpdate), note_delete: on(noteDelete),
    restore: on(restore),
    goals: on(goals), eaten_remove: () => removeEaten(store, input, now, deps.fetch), food_remove: on(forgetFood), figure_remove: on(removeFigure), inbody: on(inbody),
    guest: on(guest), pause: on(pause), device: on(device),
    water: () => water(deps, input, now, cairoWall(now)),
    weight: () => body(store, 'health_weights', 'kg', input, now, today),
    waist: () => body(store, 'health_waist', 'cm', input, now, today),
  };
  return Object.hasOwn(actions, input?.action) ? actions[input.action]() : bad('Unknown action');
}
