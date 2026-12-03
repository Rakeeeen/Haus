/**
 * The screens' remembered choices (a list's filters, its view, whose tasks to show): kept with the account, one record
 * for all of them (`data/usePreference.ts`), so every device that signs in opens the way it was left.
 *
 * Before, each was kept in one browser only (localStorage, under the same name). What a device still holds that way is
 * carried over once, if the account has no word on that choice yet.
 */
export type Preferences = Record<string, unknown>;

const has = (preferences: Preferences, key: string) => Object.prototype.hasOwnProperty.call(preferences, key);

/** What to show for `key`: the account's choice, else this device's old one, else `initial` — whichever is still valid. */
export function choosePreference<T>(
  preferences: Preferences,
  key: string,
  deviceValue: unknown,
  valid: (value: unknown) => value is T,
  initial: T,
): T {
  if (has(preferences, key) && valid(preferences[key])) return preferences[key];
  if (valid(deviceValue)) return deviceValue;
  return initial;
}

/** Whether this device's old choice should be carried over to the account: the account has none yet, and it is valid. */
export function shouldCarryOver(preferences: Preferences, key: string, deviceValue: unknown, valid: (value: unknown) => boolean): boolean {
  return !has(preferences, key) && deviceValue !== undefined && valid(deviceValue);
}

/** The record with `key` set to `value` (a new object, so the write is seen). */
export const withPreference = (preferences: Preferences, key: string, value: unknown): Preferences => ({ ...preferences, [key]: value });

/** Whether the account has a word on `key`. */
export const hasPreference = has;
