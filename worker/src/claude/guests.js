// Claude's writes to who may come in: inviting a guest, switching one off, and pausing Haus for all of them.
import { isValidEmail, normalizeEmail } from '@/domain/access';
import { bad, byId, line, ok } from './common.js';

/** As the app files a guest; a `/` would reach into another path. */
const email = (value) => {
  const text = line(value, 120);
  return text && isValidEmail(text) && !text.includes('/') ? normalizeEmail(text) : null;
};

/** Invites by e-mail, or with `active: false` switches a guest off (cut off at once) and `true` back on. */
export async function guest(store, input, now) {
  const id = email(input.email);
  if (!id) return bad('Give the guest’s e-mail');
  const known = await store.get(`members/${id}`);
  const name = line(input.name, 80) ?? known?.name;
  const active = input.active !== false;
  if (!known && !active) return bad('There is no guest with that e-mail');
  await store.set(`members/${id}`, { email: id, active, addedAt: known?.addedAt ?? now.toISOString(), ...(name ? { name } : {}) });
  return ok({ email: id, active });
}

export async function pause(store, input, now) {
  if (typeof input.paused !== 'boolean') return bad('paused is true or false');
  const before = await byId(store, 'system', 'status');
  await store.set('system/status', { paused: input.paused, message: line(input.message, 300) ?? before?.message ?? '', updatedAt: now.toISOString() });
  return ok({ paused: input.paused });
}
