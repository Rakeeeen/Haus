// How Haus's records are shown to Claude — pure rules. The block rules mirror src/domain/work/blocks.ts and the task ones
// src/domain/work/tasks.ts: change both together.

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';

/** The same file the web app reads (src/constants/dayRules.json). */
const RULES = JSON.parse(readFileSync(fileURLToPath(new URL('../../src/constants/dayRules.json', import.meta.url)), 'utf8'));

const HOUR = 3_600_000;
export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** "today", "tomorrow" or "YYYY-MM-DD" as a day key. */
export function resolveDay(value, now = new Date()) {
  if (!value || value === 'today') return dayKey(now);
  if (value === 'tomorrow') return dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  throw new Error('A day is "today", "tomorrow" or YYYY-MM-DD');
}

/** A stored task with the older shapes filled in. */
export function normalTask(task) {
  const projectIds = task.projectIds?.length ? task.projectIds : task.projectId ? [task.projectId] : [];
  const assigneeUids = task.assigneeUids?.length ? task.assigneeUids : [task.assigneeUid || 'owner'];
  return { ...task, projectIds, assigneeUids, date: task.date ?? null, endDate: task.endDate ?? null, status: task.status ?? 'todo' };
}

export const isOpen = (task) => task.status === 'todo' || task.status === 'doing' || task.status === 'hold';
const lastDay = (task) => (task.date === null ? task.endDate : task.endDate && task.endDate > task.date ? task.endDate : task.date);
export const coversDay = (task, day) => (task.date === null ? lastDay(task) === day : task.date <= day && day <= lastDay(task));
export const isOverdue = (task, today) => isOpen(task) && lastDay(task) !== null && lastDay(task) < today;

/** One day's blocks in order; a block's day starts at 04:00. */
export const blocksOn = (blocks, day) => blocks
  .filter((b) => dayKey(new Date(Date.parse(b.start) - RULES.calendarDayStartsAtHour * HOUR)) === day)
  .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

/**
 * The block a task was put in, among the blocks of `dayShown`, or null: its link names one calendar entry of one day. An
 * entry made again has a new id, and is still found when exactly one block of the day has its name.
 */
export function blockOf(task, dayShown, blocks, links) {
  const link = links.tasks?.[task.id];
  if (!link || link.day !== dayShown) return null;
  const named = blocks.filter((b) => sameName(b.title, link.title ?? ''));
  return blocks.find((b) => b.id === link.id) ?? (named.length === 1 ? named[0] : null);
}

const clock = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const shownBlock = (block, now = new Date()) => ({
  name: block.title,
  from: clock(block.start),
  to: clock(block.end),
  now: Date.parse(block.start) <= now.getTime() && now.getTime() < Date.parse(block.end),
});

/** A task as a short record: names instead of ids, and nothing Claude has no use for. */
export function shownTask(task, { projects, guests, block }) {
  const nameOf = (id) => projects.find((p) => p.id === id)?.name ?? null;
  return {
    no: task.no || null,
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority ?? null,
    date: task.date,
    ...(task.endDate ? { endDate: task.endDate } : {}),
    projects: task.projectIds.map(nameOf).filter(Boolean),
    for: task.assigneeUids.map((uid) => (uid === 'owner' ? 'Hamed' : guests.find((g) => g.uid === uid)?.name ?? uid)),
    ...(block === undefined ? {} : { block: block ? `${block.title} (${clock(block.start)})` : null }),
  };
}

/** Tasks in the order of their blocks, those without one after; within one block, the higher priority first. */
export function byBlock(tasks, dayShown, blocks, links) {
  const rank = { high: 0, medium: 1, low: 2 };
  return tasks
    .map((task) => ({ task, block: blockOf(task, dayShown, blocks, links) }))
    .sort((a, b) => (a.block ? Date.parse(a.block.start) : Infinity) - (b.block ? Date.parse(b.block.start) : Infinity)
      || (rank[a.task.priority] ?? 3) - (rank[b.task.priority] ?? 3) || (a.task.no ?? 0) - (b.task.no ?? 0));
}
