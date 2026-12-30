// What broke in Haus, one record per kind of failure in `crash_reports` (only Hamed reads them), and a word to him on
// Slack the first time a kind shows, and again if it is still happening a day later (SPEC 15.10).
const AGAIN_AFTER_MS = 24 * 3600_000;

const text = (value, most) => String(value ?? '').slice(0, most);

/** The same failure from any device is one record: its words and the first place it names. */
export async function crashId(message, stack) {
  const where = String(stack).split('\n').find((line) => /\.js:\d+/.test(line)) ?? '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${message}|${where.replace(/-[\w-]{8}\.js/, '.js').replace(/:\d+:\d+/, '').trim()}`));
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function recordCrash({ store, slack, ownerEmail, appUrl }, input, now = new Date()) {
  const message = text(input?.message, 300);
  if (!message) return { status: 400, body: { error: 'empty' } };
  const stack = text(input.stack, 900);
  const path = `crash_reports/${await crashId(message, stack)}`;
  const known = await store.get(path);
  const tell = !known?.toldAt || now.getTime() - Date.parse(known.toldAt) >= AGAIN_AFTER_MS;
  const report = {
    message, stack, page: text(input.page, 80), device: text(input.device, 60), build: text(input.build, 80),
    count: (known?.count ?? 0) + 1, first: known?.first ?? now.toISOString(), last: now.toISOString(),
    toldAt: tell ? now.toISOString() : known.toldAt,
  };
  await store.set(path, report);
  if (tell && slack && ownerEmail) {
    await slack.dm(ownerEmail, () => `⚠️ حاجة وقعت في هاوس (${report.device || 'السيرفر'}${report.page ? `، صفحة ${report.page}` : ''}):\n${message}\nالتفاصيل: ${appUrl}#/ ← الإعدادات ← هذا التطبيق`, { now })
      .catch((error) => console.warn('Crash not told:', error.message));
  }
  return { status: 200, body: { count: report.count } };
}
