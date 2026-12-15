/** After a fingerprint, the app opens without asking again for this long. */
export const BIOMETRIC_WINDOW_MS = 3 * 60 * 60 * 1000;

/** The time a fingerprint was last confirmed, from what this device kept (a number of milliseconds), or null if it kept nothing usable. */
export const parseClearedAt = (raw: string | null): number | null => {
  const at = Number(raw);
  return raw !== null && raw.trim() !== '' && Number.isFinite(at) && at > 0 ? at : null;
};

/** Whether a fingerprint confirmed at `clearedAt` still counts. A time in the future (a clock set back) doesn't. */
export const isBiometricFresh = (clearedAt: number | null, now: Date = new Date()): boolean =>
  clearedAt !== null && clearedAt <= now.getTime() && now.getTime() - clearedAt < BIOMETRIC_WINDOW_MS;
