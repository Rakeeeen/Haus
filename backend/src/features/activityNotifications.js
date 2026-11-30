import { getDocument, setDocument, watchCollectionAfter } from '../lib/firestore.js';

// Tells Discord what a guest does in Haus. The web app writes a line to `activity_log` for each action (signing in, adding,
// moving or deleting a task, a comment — see src/data/activityLog.ts); this watches for them and posts each one to a channel.
//
// The bot is not always on, so how far it has told is kept in Firestore (`mail_state/activity.since`, the time of the last line
// told): when it wakes it tells what it missed, each with the time it happened. The very first run only starts from now.

/** The most it tells in one go after being off (a long absence is a few lines and a count, not a flood). */
const MAX_AT_ONCE = 20;
const RETRY_MS = 60 * 1000;

/** The lines to tell now: newer than `since`, oldest first. `entries` are `{ id, at: Date, ... }`. */
export function linesToTell(entries, since) {
  return entries
    .filter((e) => e.at && (!since || e.at.getTime() > Date.parse(since)))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}

const ESC = '\u001b';
const dim = (text) => `${ESC}[30m${text}${ESC}[0m`;
const bold = (text) => `${ESC}[1;37m${text}${ESC}[0m`;
// What people typed must not close the code block early or break its rows.
const clean = (text) => String(text ?? '').replace(/`/g, "'").replace(/\s+/g, ' ').trim();

/**
 * One line as a Discord message: who and what as plain words (so the notification shows them), then the same in a
 * code block. Nothing in it pings anyone.
 */
export function lineMessage(entry) {
  const who = clean(entry.name) || 'A guest';
  const did = clean(entry.text);
  const when = new Date(entry.at).toLocaleString('en-GB', {
    timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
  });
  const rows = [['who', who], ['did', did], ['time', when]].map(([label, value]) => `${dim(label.padEnd(6))}${value}`);
  return {
    content: [`${who}: ${did}`, '```ansi', bold('ACTIVITY'), ...rows, '```'].join('\n'),
    allowedMentions: { parse: [] },
  };
}

const toEntry = (doc) => {
  const data = doc.data();
  return { id: doc.id, ...data, at: data.at?.toDate ? data.at.toDate() : null };
};

/**
 * Starts watching. `client` is the Discord client (the bot's own login); `channelId` the channel to tell.
 * Returns a function that stops it.
 */
export function watchActivity(client, channelId) {
  let busy = false;
  let again = false;
  let latest = [];
  let timer = null;
  let stop = () => {};
  let since = null; // how far it has told, kept here so a quiet watcher does not read the state again and again

  const run = async () => {
    if (busy) { again = true; return; }
    busy = true;
    try {
      const due = linesToTell(latest, since);
      if (due.length === 0) return;
      const channel = await client.channels.fetch(channelId);
      const skipped = Math.max(0, due.length - MAX_AT_ONCE);
      const toSend = due.slice(skipped);
      if (skipped) await channel.send(`${skipped} earlier ${skipped === 1 ? 'action' : 'actions'} happened while I was off.`);
      for (const entry of toSend) {
        await channel.send(lineMessage(entry));
        since = entry.at.toISOString();
        await setDocument('mail_state', 'activity', { since });
      }
      if (skipped) { since = due[due.length - 1].at.toISOString(); await setDocument('mail_state', 'activity', { since }); }
    } catch (error) {
      console.error('❌ Could not tell Discord about a guest:', error.message);
      // Not marked as told, so it is tried again.
      timer = setTimeout(run, RETRY_MS);
    } finally {
      busy = false;
      if (again) { again = false; run(); }
    }
  };

  // The listener asks only for lines after `since`, so a restart reads the few that were missed — not the whole log.
  (async () => {
    try {
      const state = await getDocument('mail_state', 'activity');
      // The first time: only what happens from now on is told, not the log's whole past.
      since = state?.since ?? new Date().toISOString();
      if (!state?.since) await setDocument('mail_state', 'activity', { since });
      stop = watchCollectionAfter('activity_log', 'at', new Date(since), (snap) => {
        latest = snap.docs.map(toEntry);
        run();
      });
    } catch (error) {
      console.error('❌ Could not start watching guest activity:', error.message);
      timer = setTimeout(() => watchActivity(client, channelId), RETRY_MS);
    }
  })();
  return () => { stop(); if (timer) clearTimeout(timer); };
}
