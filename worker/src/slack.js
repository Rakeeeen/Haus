// The few Slack calls the Worker makes: as the app Hamed installs in his workspace and, for the private messages that are
// his, as Hamed himself.
import { dayLabel } from './messages.js';
import { cairoDay } from './taskRules.js';

const caller = (fetchImpl) => async (token, method, params, json = true) => {
  const response = await fetchImpl(`https://slack.com/api/${method}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': json ? 'application/json; charset=utf-8' : 'application/x-www-form-urlencoded' },
    body: json ? JSON.stringify(params) : new URLSearchParams(params),
  });
  const body = await response.json();
  if (!body.ok) throw new Error(`Slack ${method}: ${body.error}`);
  return body;
};

/** Notes why something didn't go, and answers false in its place. */
const noted = (error) => (console.warn(error.message), false);

const post = ({ call }, as, channel, text, thread) => call(as, 'chat.postMessage', { channel, text, unfurl_links: false, ...(thread ? { thread_ts: thread } : {}) });

/**
 * The team's way of writing: the day's date once, and what happens that day in its thread. Answers where to reply. Messages
 * asked at the same moment may each write the date: the first to save it wins, and the others take theirs back.
 */
async function threadOfDay(to, as, chat, memo, now) {
  const day = cairoDay(now);
  const path = `slack_state/${memo}`;
  const { fields: saved, updateTime } = await to.store.getAt(path);
  if (saved?.day === day) return saved;
  const dated = await post(to, as, chat, dayLabel(now));
  const thread = { day, channel: dated.channel, ts: dated.ts };
  if (await to.store.setIf(path, thread, updateTime)) return thread;
  await to.call(as, 'chat.delete', { channel: thread.channel, ts: thread.ts }).catch(noted);
  return to.store.get(path);
}

async function inThread(to, as, chat, memo, text, now) {
  const thread = await threadOfDay(to, as, chat, memo, now);
  await post(to, as, thread.channel, text, thread.ts);
  return true;
}

/** In Hamed's own chat with them, written as him. False for a message to himself, which only the app can make him hear. */
async function asOwner(to, id, text, now) {
  const { user_id: owner } = await to.call(to.userToken, 'auth.test', {});
  if (owner === id) return false;
  const { channel } = await to.call(to.userToken, 'conversations.open', { users: id });
  return inThread(to, to.userToken, channel.id, `mine_${id}`, text, now);
}

/**
 * `emails` maps a person's Haus e-mail to the one they use on Slack, for those whose two differ. A person Slack doesn't know
 * is skipped with a note in the log, never an error for the rest. The log says of every private message whether it went, and
 * from whom: a message that never arrives is otherwise a silence with nothing to read. `store` remembers each chat's date
 * message. Without `userToken` everything comes from the app.
 */
export function slack({ token, userToken, emails = {}, store, fetchImpl = fetch }) {
  const call = caller(fetchImpl);
  const ids = new Map();
  const userId = async (email) => {
    const known = emails[email] ?? email;
    if (!ids.has(known)) ids.set(known, call(token, 'users.lookupByEmail', { email: known }, false).then((b) => b.user.id).catch((error) => { console.warn(`${error.message} (${known})`); return null; }));
    return ids.get(known);
  };
  const to = { call, store, userToken };
  return {
    /**
     * A private message to the person with this e-mail, under today's date; false (and a note in the log) when it can't be
     * sent. `textFor` is handed their mention: being named is what makes Slack tell them of a reply in a thread.
     * `fromOwner` sends it from Hamed's account, and from the app should that fail.
     */
    async dm(email, textFor, { now = new Date(), fromOwner = false } = {}) {
      const id = await userId(email);
      if (!id) return false;
      const text = textFor(`<@${id}>`);
      const mine = Boolean(fromOwner && userToken) && await asOwner(to, id, text, now).catch(noted);
      if (!mine && !await inThread(to, token, id, `day_${id}`, text, now).catch(noted)) return false;
      console.info(`Slack DM sent to ${id} from ${mine ? 'the owner' : 'the app'}`);
      return true;
    },
    /** A line in a channel, under today's date as well, always from the app. */
    async post(channel, text, now = new Date()) {
      const thread = await threadOfDay(to, token, channel, `day_${channel}`, now);
      return post(to, token, thread.channel, text, thread.ts);
    },
  };
}
