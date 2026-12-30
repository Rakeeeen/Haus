// Putting a task in one of its day's calendar blocks, as the task's own window does (domain/work/blocks).
import { blockPickingDay, blocksOn, toCalendar, withTaskBlock } from '@/domain/work/blocks';
import { bad, byId, dayString, ok, same } from './common.js';
import { cairoWall } from '../taskRules.js';

/** A block's time as Cairo's clock reads it, so the app's local-time rules give its day here too. */
const inCairo = (block) => ({ ...block, start: cairoWall(new Date(block.start)).toISOString() });
const clock = (iso) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** The one block of `blocks` meant by `wanted` (its id, its name, or part of it), or why there isn't one. */
function pick(blocks, wanted) {
  const exact = blocks.filter((b) => b.id === wanted || same(b.title, wanted));
  const found = exact.length ? exact : blocks.filter((b) => b.title.toLowerCase().includes(String(wanted).trim().toLowerCase()));
  if (found.length === 1) return { block: found[0] };
  const listed = (found.length ? found : blocks).map((b) => `${b.title} (${clock(b.realStart)}, id ${b.id})`).join(', ');
  return { error: found.length ? `More than one block matches, give its id: ${listed}` : `No such block that day. The day's blocks: ${listed || 'none'}` };
}

/** `block` a name or id, or empty to take the task out of its block. `day` defaults to the task's own, else today. */
export async function setBlock(store, { id, block: wanted, day }, now) {
  const task = await byId(store, 'work_tasks', id);
  if (!task) return bad('Give the id of a task that exists');
  const wall = cairoWall(now);
  const on = dayString(day) ?? blockPickingDay(task.date ?? null, wall);
  const calendar = await store.get('dashboard/calendar_blocks');
  const blocks = blocksOn(toCalendar(calendar?.value).blocks.map((b) => ({ ...inCairo(b), realStart: b.start })), on);
  const chosen = wanted ? pick(blocks, wanted) : { block: null };
  if (chosen.error) return bad(chosen.error);
  // Only this task's own entry is written: links asked for at the same moment must not write over each other.
  const link = withTaskBlock({ tasks: {} }, task.id, chosen.block, wall).tasks[task.id];
  await store.setKey('dashboard/block_links', ['value', 'tasks', task.id], link, { updatedAt: now.toISOString() });
  return ok({ id: task.id, block: chosen.block?.title ?? null, day: on });
}
