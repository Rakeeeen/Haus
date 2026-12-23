// Who gets told, on which devices: each device that asked is one document in `push_subscriptions`, with the kinds it was
// asked to keep quiet about. A device the push service has forgotten is forgotten here too.

export const OWNER_KEY = 'owner';

/** The signed-in account behind a task's key (Hamed's key, or a guest's uid). */
export const uidOf = (deps, key) => (key === OWNER_KEY ? deps.ownerUid : key);

export const subscriptions = async (deps) => (deps.push ? deps.store.list('push_subscriptions') : []);

/**
 * Sends `notice` ({ kind, key, title, body, to }) to every device of `uid` that wants its kind. `devices` is the list when
 * the caller already has it. Returns how many were sent.
 */
export async function pushTo(deps, uid, notice, devices) {
  if (!deps.push) return 0;
  const mine = (devices ?? await subscriptions(deps)).filter((d) => d.uid === uid && !(d.off ?? []).includes(notice.kind));
  const payload = { title: notice.title, body: notice.body, tag: notice.key, url: `${deps.appUrl}#/${notice.to}` };
  let sent = 0;
  for (const device of mine) {
    const result = await deps.push(device, payload).catch((error) => (console.warn(error.message), 'failed'));
    if (result === 'sent') sent += 1;
    if (result === 'gone') await deps.store.remove(`push_subscriptions/${device.id}`);
  }
  return sent;
}
