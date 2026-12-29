/** `saved` with `next` in it, one to a date, oldest first: how weighings, waists and InBody results are kept. */
export const byDate = <T extends { date: string }>(saved: T[], next: T): T[] =>
  [...saved.filter((one) => one.date !== next.date), next].sort((a, b) => a.date.localeCompare(b.date));
