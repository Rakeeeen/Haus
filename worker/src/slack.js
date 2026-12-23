// The few Slack calls the Worker makes, as the app Hamed installs in his workspace.
import { dayLabel } from './messages.js';
import { cairoDay } from './taskRules.js';

/**
 * `emails` maps a person's Haus e-mail to the one they use on Slack, for those whose two differ. A person Slack doesn't know
 * is skipped with a note in the log, never an error for the rest. The log says of every private message whether it went: a
 * message that never arrives is otherwise a silence with nothing to read. `store` remembers each chat's date message.
 */
export function slack(token, emails, store, fetchImpl = fetch) {
  const ids = new Map();
  const call = async (method, params, json = true) => {
    const response = await fetchImpl(`https://slack.com/api/${method}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': json ? 'application/json; charset=utf-8' : 'application/x-www-form-urlencoded' },
      body: json ? JSON.stringify(params) : new URLSearchParams(params),
    });
    const body = await response.json();
    if (!body.ok) throw new Error(`Slack ${method}: ${body.error}`);
    return body;
  };
  const userId = async (email) => {
    const known = emails[email] ?? email;
    if (!ids.has(known)) ids.set(known, call('users.lookupByEmail', { email: known }, false).then((b) => b.user.id).catch((error) => { console.warn(`${error.message} (${known})`); return null; }));
    return ids.get(known);
  };
  const post = (channel, text, thread) => call('chat.postMessage', { channel, text, unfurl_links: false, ...(thread ? { thread_ts: thread } : {}) });
  /** The team's way of writing: the day's date once, and what happens that day in its thread. */
  const threadOfDay = async (id, now) => {
    const day = cairoDay(now);
    const saved = await store.get(`slack_state/day_${id}`);
    if (saved?.day === day) return saved;
    const dated = await post(id, dayLabel(now));
    const thread = { day, channel: dated.channel, ts: dated.ts };
    await store.set(`slack_state/day_${id}`, thread);
    return thread;
  };
  return {
    /**
     * A private message to the person with this e-mail, under today's date; false (and a note in the log) when it can't be
     * sent. `textFor` is handed their mention: being named is what makes Slack tell them of a reply in a thread.
     */
    async dm(email, textFor, now = new Date()) {
      const id = await userId(email);
      if (!id) return false;
      try {
        const { channel, ts } = await threadOfDay(id, now);
        await post(channel, textFor(`<@${id}>`), ts);
      } catch (error) {
        console.warn(error.message);
        return false;
      }
      console.info(`Slack DM sent to ${id}`);
      return true;
    },
    /** A line in a channel, under today's date as well. */
    async post(channel, text, now = new Date()) {
      const thread = await threadOfDay(channel, now);
      return post(thread.channel, text, thread.ts);
    },
  };
}
