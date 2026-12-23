// The few Slack calls the Worker makes, as the app Hamed installs in his workspace.

/**
 * `emails` maps a person's Haus e-mail to the one they use on Slack, for those whose two differ. A person Slack doesn't know
 * is skipped with a note in the log, never an error for the rest.
 */
export function slack(token, emails = {}, fetchImpl = fetch) {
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
    if (!ids.has(known)) ids.set(known, call('users.lookupByEmail', { email: known }, false).then((b) => b.user.id).catch((error) => { console.warn(error.message); return null; }));
    return ids.get(known);
  };
  return {
    /** A private message to the person with this e-mail; false (and a note in the log) when it can't be sent. */
    async dm(email, text) {
      const id = await userId(email);
      if (!id) return false;
      return call('chat.postMessage', { channel: id, text, unfurl_links: false }).then(() => true, (error) => (console.warn(error.message), false));
    },
    post: (channel, text) => call('chat.postMessage', { channel, text, unfurl_links: false }),
  };
}
