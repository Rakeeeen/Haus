/** After a fingerprint, Haus stays open while it is being used: left alone this long, it asks again. */
export const BIOMETRIC_IDLE_MS = 60 * 60 * 1000;

/** The time Haus was last used, from what this device kept (a number of milliseconds), or null if it kept nothing usable. */
export const parseUsedAt = (raw: string | null): number | null => {
  const at = Number(raw);
  return raw !== null && raw.trim() !== '' && Number.isFinite(at) && at > 0 ? at : null;
};

/** Whether a fingerprint still counts for someone who last used Haus at `usedAt`. A time in the future (a clock set back) doesn't. */
export const isBiometricFresh = (usedAt: number | null, now: Date = new Date()): boolean =>
  usedAt !== null && usedAt <= now.getTime() && now.getTime() - usedAt < BIOMETRIC_IDLE_MS;
