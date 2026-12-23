import { drawFrom, validBag as validPile, type Bag } from '@/domain/shuffleBag';
import { isFor } from '@/domain/work/sharing';
import { dayKey } from '@/domain/work/tasks';
import type { Task } from '@/domain/work/types';

/** What the Tasks card says when there is nothing left to do — nothing today and nothing left behind. Light and a little silly on purpose. */
export const CHEERS: readonly string[] = [
  "Inbox zero's cousin: task list zero.",
  "All done. The list is now just a list.",
  "You, one. Tasks, zero.",
  "Even procrastination has nothing to say.",
  "Task list cleared. Please do not look for more.",
  "Plot twist: you finished everything.",
  "The to-do list has left the chat.",
  "Nothing left. Suspicious, but we'll take it.",
  "You absolute finisher.",
  "Done. Go stare out of a window like a champion.",
  "All ticked. The ticks are getting emotional.",
  "Your list called in sick. Permanently.",
  "Zero tasks. Zero worries. Some snacks, maybe.",
  "You've run out of things to do. Terrible problem to have.",
  "Everything's done. Act casual.",
  "Look at you, being all finished.",
  "Cleared the board. Nobody saw it coming. Except you.",
  "The tasks surrendered.",
  "Nothing due. The calendar is shook.",
  "Done and dusted. Mostly done. Fully done, actually.",
  "Your future self just sent a thank-you note.",
  "That's it. The list ran out of ideas.",
  "All finished. Time to be insufferably relaxed.",
  "No tasks found. Enjoy the 404.",
  "Congratulations, you have outworked your own list.",
  "Tasks: defeated. Couch: undefeated.",
  "The list is empty, like a good dessert plate.",
  "Not a single task. You did that.",
  "Cancel the alarms, the list is clear.",
  "You vs. the list: a decisive victory.",
  "Finished everything and still look this good.",
  "Productivity level: suspiciously high.",
  "The only thing left to do is nothing. Do it well.",
  "Nobody's chasing you. Sprint optional, walking encouraged.",
  "All done. Your chair deserves a medal too.",
  "Cleared it all. Humble about it, obviously.",
  "Task list: empty. Vibes: full.",
  "You just did a thing, then the next thing, then all the things.",
  "And the crowd goes quiet. Because there's nothing left.",
  "Tick, tick, done. Like a tiny victory lap.",
  "Everything's done. Tell no one, enjoy everything.",
  "Your list is now a blank page. Stay out of trouble.",
  "Nothing left. Go pet something.",
  "The to-do list is out of work.",
  "You did the hard thing and then all the other things.",
  "A flawless finish. The judges are crying.",
  "Empty list. Open day. Questionable choices available.",
  "No more ticks to tick. Tragic, really.",
  "Done. Tea, nap, or both. We don't judge.",
  "Everything's finished. The universe nods quietly.",
];

/** The pile the sentences are drawn from (`domain/shuffleBag`), so each shows once before any shows again. */
export interface CheerBag extends Bag {
  /** The finish the current sentence was drawn for (see `cheerMoment`); missing on a pile saved before it was kept. */
  moment?: string;
}

/** The next sentence: pulls from the pile, reshuffling it first when it has run out. */
export const drawCheer = (bag: CheerBag | null, random: () => number = Math.random, count: number = CHEERS.length): CheerBag =>
  drawFrom(bag, count, random);

/** A pile read back from storage, or null if it isn't one this list can use. */
export const validBag = (value: unknown, count: number = CHEERS.length): CheerBag | null => validPile(value, count);

/**
 * Names one "all done": the day, and the last thing finished (of this person's tasks, or of everyone's without `forMe`).
 * It changes with a new day and with every new finish — wherever the task was ticked, and whether or not Home was open.
 */
export function cheerMoment(tasks: readonly Task[], forMe: string | undefined, now: Date = new Date()): string {
  const finished = tasks.filter((t) => t.status === 'done' && (!forMe || isFor(t, forMe))).map((t) => t.doneAt ?? '');
  return `${dayKey(now)}|${finished.reduce((latest, at) => (at > latest ? at : latest), '')}`;
}

/** The sentence for `moment`: the one already drawn for it, or the next from the pile. */
export const cheerFor = (bag: CheerBag, moment: string, random: () => number = Math.random): CheerBag =>
  (bag.moment === moment ? bag : { ...drawCheer(bag, random), moment });
