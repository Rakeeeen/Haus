// Egypt's Hijri date is the one Dar al-Ifta announces. No browser may read their date service and it refuses Cloudflare too,
// but their own site answers, and says today's date at the top of every page: "… 2026 – 19 رجب 1448 هـ".
const SOURCE = 'https://www.dar-alifta.org/ar/services/details/12';
const SAID = /class="[^"]*\bdate\b[^"]*"[^>]*>[^<]*?(?:–|&ndash;)[^\d<]*(\d{1,2})\s[^<]*?1[45]\d\d/;

/** Today's day of the Hijri month in Egypt (1–30), or null where the page doesn't say. */
export async function egyptHijriDay(ask = fetch) {
  const response = await ask(SOURCE, { cf: { cacheTtl: 600, cacheEverything: true } });
  const day = response.ok ? Number(SAID.exec(await response.text())?.[1]) : NaN;
  if (day >= 1 && day <= 30) return day;
  console.warn(`Dar al-Ifta: no date read (${response.status})`);
  return null;
}
